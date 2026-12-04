# The escrow ledger

Escrow is the reason this marketplace exists as software rather than as a payment link. This document covers the state machine, the guarantees it makes, the exact ledger writes for every transition, and how the edge cases are handled.

## Why this shape

A digital file has no shipping. The buyer's risk is not "will it arrive" but "is it what the page promised", and the seller's risk is "will I be paid after handing it over". Escrow answers both by splitting payment from settlement:

- The buyer's money leaves their wallet at purchase, so the seller knows it is real.
- It does not reach the seller until the buyer confirms, so the buyer keeps leverage.
- If nobody acts, the window expires and the seller is paid, so the seller is never held hostage by silence.

The three day window is `ESCROW_HOLD_DAYS` in the environment, defaulting to 3.

## State machine

```mermaid
stateDiagram-v2
  [*] --> PENDING_PAYMENT: create

  PENDING_PAYMENT --> FUNDS_HELD: pay (buyer, sufficient balance)
  PENDING_PAYMENT --> CANCELLED: cancel (buyer)

  FUNDS_HELD --> DELIVERED: deliver (seller)
  FUNDS_HELD --> REFUNDED: refund (buyer)
  FUNDS_HELD --> DISPUTED: dispute (buyer)

  DELIVERED --> RELEASED: release (buyer)
  DELIVERED --> RELEASED: auto-release (window expiry)
  DELIVERED --> DISPUTED: dispute (buyer)

  DISPUTED --> RELEASED: resolve RELEASE
  DISPUTED --> REFUNDED: resolve REFUND

  RELEASED --> [*]
  REFUNDED --> [*]
  CANCELLED --> [*]
```

Seven states, four terminal. Every arrow is guarded by both an actor check and a state check. There is no path from a terminal state, and no path that skips delivery except a refund before it.

### Who may do what

| Transition | Actor | Precondition | Effect |
| --- | --- | --- | --- |
| pay | buyer | `PENDING_PAYMENT`, balance >= amount | Holds the money |
| deliver | seller | `FUNDS_HELD` | Starts the inspection window |
| release | buyer | `DELIVERED` | Pays the seller |
| refund | buyer | `FUNDS_HELD` | Returns the money |
| dispute | buyer | `FUNDS_HELD`, `DELIVERED` | Freezes the funds |
| resolve | either party | `DISPUTED` | Settles one way |
| cancel | buyer | `PENDING_PAYMENT` | Closes with no money moved |
| auto-release | system | `DELIVERED`, `releaseDueAt <= now` | Pays the seller |

The seller can never take money. The buyer can never mark delivery. Nobody can do anything to an order they are not party to: `loadForParty` returns `403` for a stranger before any transition logic runs.

## Ledger writes per transition

Amount in cents. `fee = floor(amount * 5 / 100)`, `payout = amount - fee`.

### Create

```
Order   status=PENDING_PAYMENT, amount, fee, payout, license
Event   CREATED
Wallet  none
```

Nothing has moved. The order is a reservation, and it is fine for one to sit here forever; that is a browse-level artefact, not a deadlock.

### Pay

```
Wallet  buyer  ESCROW_HOLD  -amount   "Order VLM-8H2KD: <listing title>"
Order   status=FUNDS_HELD
Event   FUNDED
Notify  seller: "New order funded"
```

Guarded by a balance check inside the transaction. A buyer with $40 cannot fund an $89 order; the API returns `400` with how much more is needed and the client links to the wallet.

### Deliver

```
Order   status=DELIVERED, releaseDueAt = now + 3 days
Event   DELIVERED
Notify  buyer: "Files delivered, 3 days to review"
```

Delivery unlocks the certificate download. Before it, `GET /orders/:id/download` is `403`, which is what makes the inspection window real rather than decorative.

### Release

```
Wallet  seller  ESCROW_RELEASE  +payout
Listing salesCount += 1
Order   status=RELEASED, releaseDueAt=null
Event   RELEASED
Notify  seller: "Funds released"
```

The platform fee is recorded on the order and reported as the gap between gross and net in analytics; it is not written as a separate wallet row, because there is no platform account in this build. A production system would add one and a `FEE` entry.

### Refund

```
Wallet  buyer  REFUND  +amount
Order   status=REFUNDED, releaseDueAt=null
Event   REFUNDED
Notify  seller: "Order refunded"
```

Full refund only. There is no partial refund, because a partially delivered digital file has no meaningful fraction.

### Dispute and resolve

```
dispute: Order status=DISPUTED, Event DISPUTED with the buyer's note, notify seller
resolve RELEASE: same writes as a release, plus Event RESOLVED "released to seller"
resolve REFUND:  same writes as a refund, plus Event RESOLVED "refunded to buyer"
```

Resolution is an operator action in this build: either party may call the endpoint, and the choice is recorded with the note and actor on the event. A real deployment moves this behind an admin role and an adjudication console.

### Cancel

```
Order   status=CANCELLED
Event   CANCELLED
Wallet  none
```

Only reachable before payment, so there is nothing to reverse.

## Invariants

**1. Money is conserved.**
For any order, the sum of wallet entries attributable to it is zero while it is in flight, and either `-amount` (buyer) and `+payout` (seller) after release, or `-amount` then `+amount` (buyer) after refund. No transition creates or destroys value.

**2. State never moves backwards.**
Each transition names its permitted source state. `RELEASED` has no outgoing edges, so a later refund attempt fails on the guard rather than on a silent overwrite.

**3. Every transition leaves a trace.**
An order can be reconstructed by reading its `EscrowEvent` rows in order. Nothing mutates an existing event.

**4. The seller cannot self-deal.**
`create` rejects buying your own listing. Otherwise a seller could fund and release to inflate `salesCount` and rating.

**5. One review per order.**
Enforced by a unique constraint, not by application logic, so a race cannot produce two.

## Edge cases and how they resolve

| Case | Behaviour |
| --- | --- |
| Buyer pays twice | Second `pay` fails the state guard: the order is already `FUNDS_HELD` |
| Buyer has insufficient balance | `400`, nothing written, client offers a top-up |
| Seller never delivers | Order stays `FUNDS_HELD`; the buyer can refund, which is the correct remedy |
| Buyer never releases | Auto-release pays the seller after the window |
| Auto-release fires while disputed | Impossible: the sweep only matches `DELIVERED` |
| API restarts mid-window | `releaseDueAt` is persisted, so the next sweep catches it; nothing is held in memory |
| Both parties act at once | Last write wins on the status guard; the losing call gets `409`. A serialisable transaction on Postgres closes this properly |
| Buyer disputes after release | `409`, terminal state |
| Seller deletes a listing with orders | `409`; order history is preserved |
| Wallet ledger and cached balance diverge | Possible in principle; there is no reconciliation job yet, listed as a limitation |

## The sweep

```ts
async autoRelease() {
  const due = await this.prisma.order.findMany({
    where: { status: 'DELIVERED', releaseDueAt: { lte: new Date() } },
  });
  for (const order of due) await this.settle(order, 'RELEASE', 'Window expired');
}
```

It runs on an interval in the API process and calls the same private `settle` path as a human release, so the writes are identical by construction. In a multi-instance deploy this becomes a queued scheduled job with a lock, otherwise two instances would race the same order. That race is currently caught by the status guard, at the cost of a `409` in the logs.

## Testing an escrow flow by hand

```bash
# sign in
TOKEN=$(curl -s -X POST localhost:4000/api/auth/login \
  -H 'content-type: application/json' \
  -d '{"email":"ada@vellum.market","password":"password123"}' | jq -r .token)

# buy, fund, then check the wallet
ORDER=$(curl -s -X POST localhost:4000/api/orders -H "authorization: Bearer $TOKEN" \
  -H 'content-type: application/json' -d '{"listingId":"<id>"}' | jq -r .id)
curl -s -X POST localhost:4000/api/orders/$ORDER/pay -H "authorization: Bearer $TOKEN"
curl -s localhost:4000/api/wallet -H "authorization: Bearer $TOKEN"
```

The seller side needs a second token, which is exactly why the seed ships orders already in every state: the fastest way to see the machine work is to sign in as `ada@vellum.market` and open an order that is already delivered, then release it.

## What is simulated

The escrow logic is real: guards, state, ledger, events, notifications, settlement. What is simulated is the funding source. `SandboxEscrowProvider` credits and debits rows in a local table instead of calling a processor, so no card is charged and no external money exists.

That boundary is deliberate and narrow. Implement `EscrowProvider` against a real processor, bind it in `orders.module.ts`, and everything documented above keeps working unchanged. The provider interface is documented in the [architecture notes](ARCHITECTURE.md#payments-swapping-the-provider).
