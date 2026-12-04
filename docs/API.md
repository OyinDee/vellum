# API reference

Base URL: `http://localhost:4000/api`

All responses are JSON. Authenticated routes expect `Authorization: Bearer <jwt>`. Errors use a consistent envelope with an HTTP status that means what it says: `400` malformed input, `401` missing or invalid token, `403` wrong party, `404` missing record, `409` illegal state transition.

```json
{ "statusCode": 409, "message": "Order is not awaiting payment", "error": "Conflict" }
```

## Contents

- [Health](#health)
- [Auth](#auth)
- [Listings](#listings)
- [Creators](#creators)
- [Orders and escrow](#orders-and-escrow)
- [Wallet](#wallet)
- [Analytics](#analytics)
- [Notifications](#notifications)
- [Realtime service](#realtime-service)
- [Enums](#enums)

## Health

### `GET /api/health`

No auth. Reports liveness and whether the database answered.

```json
{
  "status": "ok",
  "service": "vellum-api",
  "database": "up",
  "uptimeSeconds": 273,
  "timestamp": "2026-12-04T15:52:19.451Z"
}
```

If the database is unreachable the service reports `database: "down"` and the process is unhealthy by design: it will not serve requests it cannot fulfil.

## Auth

### `POST /api/auth/register`

| Field | Type | Rules |
| --- | --- | --- |
| `name` | string | 2 to 60 characters |
| `email` | string | valid email, unique |
| `password` | string | 8 characters minimum |
| `handle` | string | optional, derived from name if omitted |

Creates the user with `$5,000` of sandbox credit (`500000` cents) recorded as a `TOPUP` ledger entry, and returns a token so the client can go straight into the app.

```json
{
  "token": "eyJhbGciOi...",
  "user": {
    "id": "clx...",
    "name": "Ada Nwosu",
    "handle": "ada",
    "email": "ada@vellum.market",
    "avatarColor": "#2438E8",
    "balanceCents": 500000
  }
}
```

### `POST /api/auth/login`

`{ "email": "...", "password": "..." }` returns the same shape as register.

`401` for both wrong password and unknown email, with the same message, so the endpoint cannot be used to enumerate accounts.

### `GET /api/auth/me`

Requires auth. Returns the current user.

### `PATCH /api/auth/me`

Requires auth. Accepts `name`, `bio`, `avatarColor`. Handles are immutable.

### `GET /api/auth/me/stats`

Requires auth. Aggregates for the dashboard:

```json
{
  "balanceCents": 482800,
  "inEscrowCents": 24800,
  "earnedCents": 96400,
  "spentCents": 41200,
  "salesCount": 23,
  "purchasesCount": 9,
  "listingsCount": 4
}
```

## Listings

### `GET /api/listings`

Public. Query parameters, all optional:

| Param | Type | Notes |
| --- | --- | --- |
| `q` | string | Matches title, summary, tags and seller name |
| `kind` | enum | One of `TEMPLATE`, `CODE`, `ART`, `AUDIO`, `EBOOK`, `FONT`, `ASSET_PACK` |
| `sort` | enum | `trending` (default), `new`, `price-asc`, `price-desc`, `rating` |
| `seller` | string | Seller handle |
| `page` | int | 1 based, default 1 |
| `pageSize` | int | Default 12, maximum 48 |

```json
{
  "items": [
    {
      "id": "clx...",
      "slug": "marlow-editorial-typeface-1000",
      "title": "Marlow Editorial Typeface",
      "summary": "A high-contrast serif for covers, long reads...",
      "kind": "FONT",
      "priceCents": 8900,
      "coverUrl": "/covers/1.svg",
      "tags": ["serif", "editorial"],
      "license": "COMMERCIAL",
      "fileLabel": "marlow-typeface.zip",
      "featured": true,
      "salesCount": 488,
      "ratingAvg": 4.9,
      "ratingCount": 216,
      "createdAt": "2026-11-02T10:14:00.000Z",
      "seller": { "id": "clx...", "name": "Mara Voss", "handle": "maravoss", "avatarColor": "#6D3BFF" }
    }
  ],
  "total": 14,
  "page": 1,
  "pages": 2
}
```

`tags` is stored as a JSON string and returned as a real array. The client never parses it.

### `GET /api/listings/featured`

Public. Up to six featured listings, newest first.

### `GET /api/listings/mine`

Requires auth. Every listing owned by the caller, including those without sales.

### `GET /api/listings/:slug`

Public. Full listing plus seller profile and the five most recent reviews.

### `GET /api/listings/:slug/reviews`

Public. Paginated reviews for one listing.

### `POST /api/listings`

Requires auth.

| Field | Type | Rules |
| --- | --- | --- |
| `title` | string | 4 to 90 characters |
| `summary` | string | 10 to 160 characters |
| `description` | string | 40 to 6000 characters |
| `kind` | enum | One of the seven categories |
| `priceCents` | int | 100 to 5,000,000 |
| `coverUrl` | string | Optional, defaults to a generated cover |
| `tags` | string[] | Optional, maximum eight |
| `license` | enum | `PERSONAL`, `COMMERCIAL` (default), `EXTENDED` |
| `fileLabel` | string | Optional, what the buyer receives |
| `featured` | boolean | Optional, admin-ish flag used by the seed |

Returns `201` with the created listing. Slugs are derived from the title and made unique with a numeric suffix.

### `PATCH /api/listings/:id`

Requires auth, owner only. Accepts `title`, `summary`, `description`, `priceCents`, `tags`. `403` if you do not own it.

### `DELETE /api/listings/:id`

Requires auth, owner only. `409` if the listing has any orders, because removing it would orphan order history.

### `POST /api/listings/reviews`

Requires auth. Body: `{ orderId, rating, body }`.

Rules, all enforced server side:
- The order must belong to the caller as buyer.
- The order must be `DELIVERED` or `RELEASED`.
- One review per order, enforced by a unique constraint on `orderId`.
- `rating` 1 to 5, `body` 4 to 1200 characters.

Creating a review recomputes the listing's `ratingAvg` and `ratingCount` in the same transaction.

## Creators

### `GET /api/creators`

Public. Every seller with at least one listing, ordered by sales, with `works`, `sales` and `rating`.

### `GET /api/creators/:handle`

Public. Profile plus their listings. `404` for an unknown handle.

## Orders and escrow

Every transition returns the full order object, so a client never needs a follow-up read.

### Order shape

```json
{
  "id": "clx...",
  "code": "VLM-8H2KD",
  "status": "FUNDS_HELD",
  "amountCents": 8900,
  "feeCents": 445,
  "sellerPayoutCents": 8455,
  "license": "COMMERCIAL",
  "releaseDueAt": null,
  "createdAt": "2026-12-04T10:00:00.000Z",
  "updatedAt": "2026-12-04T10:02:11.000Z",
  "listing": { "id": "clx...", "title": "Marlow Editorial Typeface", "slug": "...", "coverUrl": "/covers/1.svg", "fileLabel": "marlow-typeface.zip" },
  "buyer": { "id": "clx...", "name": "Ada Nwosu", "handle": "ada" },
  "seller": { "id": "clx...", "name": "Mara Voss", "handle": "maravoss" },
  "events": [
    { "id": "clx...", "kind": "CREATED", "note": null, "actorName": "Ada Nwosu", "createdAt": "2026-12-04T10:00:00.000Z" },
    { "id": "clx...", "kind": "FUNDED", "note": "Funds held in escrow", "actorName": "Ada Nwosu", "createdAt": "2026-12-04T10:02:11.000Z" }
  ],
  "review": null
}
```

### `POST /api/orders`

Requires auth.

```json
{ "listingId": "clx...", "license": "COMMERCIAL" }
```

Creates the order in `PENDING_PAYMENT`, computes `feeCents` as 5% of the price, and stores `sellerPayoutCents`. Rejects buying your own listing with `400`.

### `GET /api/orders?role=buyer|seller`

Requires auth. `role` defaults to `buyer`; an unknown value is treated as `buyer`. Returns orders newest first, each with listing and counterparty.

### `GET /api/orders/:id`

Requires auth, either party. `403` for anyone else, including a logged-in third party who guesses the id.

### `POST /api/orders/:id/pay`

Buyer only, from `PENDING_PAYMENT`. Checks the wallet balance, writes an `ESCROW_HOLD` debit, sets `FUNDS_HELD`, appends a `FUNDED` event, notifies the seller. `400` with a clear message when the balance is short.

### `POST /api/orders/:id/deliver`

Seller only, from `FUNDS_HELD`. Sets `DELIVERED`, sets `releaseDueAt` three days out (configurable via `ESCROW_HOLD_DAYS`), appends a `DELIVERED` event, notifies the buyer. Delivery unlocks the certificate download.

### `POST /api/orders/:id/release`

Buyer only, from `DELIVERED`. Credits `sellerPayoutCents` to the seller's wallet, records the platform fee, sets `RELEASED`, appends a `RELEASED` event, increments the listing `salesCount`, notifies the seller.

### `POST /api/orders/:id/refund`

Buyer only, from `FUNDS_HELD`. Returns the full amount to the buyer, sets `REFUNDED`, notifies the seller.

### `POST /api/orders/:id/dispute`

Buyer only, from `DELIVERED` (or `FUNDS_HELD`). Freezes the funds, sets `DISPUTED`, stores the optional `note` on the event, notifies the seller. No money moves while disputed.

### `POST /api/orders/:id/resolve`

Either party may trigger, but the resolution is an operator decision recorded as an event.

```json
{ "resolution": "REFUND", "note": "Files did not match the listing" }
```

`REFUND` returns the money to the buyer; `RELEASE` pays the seller. Only valid from `DISPUTED`.

### `POST /api/orders/:id/cancel`

Buyer only, from `PENDING_PAYMENT`. Sets `CANCELLED`. No funds moved, so no ledger entry.

### `GET /api/orders/:id/download`

Requires auth, buyer only, and only after `DELIVERED`. Returns a plain-text license certificate containing the order code, listing title, license tier, parties and dates. Before delivery this is `403`, which is what makes it a real gate rather than a decorative link.

## Wallet

### `GET /api/wallet`

Requires auth.

```json
{
  "balanceCents": 482800,
  "entries": [
    { "id": "clx...", "kind": "ESCROW_HOLD", "amountCents": -8900, "memo": "Marlow Editorial Typeface", "orderId": "clx...", "createdAt": "2026-12-04T10:02:11.000Z" }
  ]
}
```

Amounts are signed: negative leaves the wallet, positive arrives. Kinds are `TOPUP`, `ESCROW_HOLD`, `ESCROW_RELEASE`, `REFUND`, `FEE`.

### `POST /api/wallet/topup`

Requires auth. Sandbox credit for testing.

```json
{ "amountCents": 25000 }
```

`amountCents` is an integer between `100` and `1,000,000`. Returns the new balance. This endpoint exists only because payments are sandboxed; a live provider would replace it with a processor webhook.

## Analytics

### `GET /api/analytics/seller`

Requires auth. One aggregate read for the seller dashboard.

```json
{
  "totals": {
    "grossCents": 96400,
    "netCents": 91580,
    "feeCents": 4820,
    "inEscrowCents": 24800,
    "refundedCents": 0,
    "unitsSold": 23,
    "avgOrderCents": 4191,
    "rating": 4.8,
    "reviewCount": 41,
    "returnRate": 0
  },
  "monthly": [
    { "key": "2026-07", "label": "Jul", "grossCents": 8200, "netCents": 7790, "units": 2 }
  ],
  "byKind": [
    { "kind": "FONT", "label": "Fonts", "units": 7, "grossCents": 41200 }
  ],
  "topListings": [
    { "id": "clx...", "title": "Marlow Editorial Typeface", "slug": "marlow-editorial-typeface-1000", "coverUrl": "/covers/1.svg", "units": 7, "grossCents": 27600 }
  ],
  "statusMix": [
    { "status": "RELEASED", "count": 9, "amountCents": 61200 }
  ],
  "recent": [
    { "id": "clx...", "code": "VLM-8H2KD", "status": "DELIVERED", "amountCents": 8900, "sellerPayoutCents": 8455, "createdAt": "2026-12-04T10:00:00.000Z", "buyer": { "id": "clx...", "name": "Ada Nwosu", "handle": "ada", "avatarColor": "#2438E8" }, "listing": { "id": "clx...", "title": "Marlow Editorial Typeface", "coverUrl": "/covers/1.svg" } }
  ]
}
```

Field notes:

- `grossCents` counts orders in `DELIVERED` or `RELEASED`, recorded against the `RELEASED` event timestamp when one exists. Order rows mutate; events do not.
- `netCents` is gross minus the platform fee; `feeCents` is the difference, never recomputed from a percentage.
- `inEscrowCents` covers `FUNDS_HELD`, `DELIVERED` and `DISPUTED` orders that have not settled.
- `returnRate` is refunded over booked plus refunded, a guard against dividing by zero.
- `monthly` always contains six buckets, oldest first, including empty months, so the chart has a stable axis.
- `byKind` and `topListings` are pre-sorted by gross, and `topListings` is capped at five.

## Notifications

### `GET /api/notifications`

Requires auth. Newest fifty, with an `unreadCount`.

### `POST /api/notifications/read`

Requires auth. Body `{ "ids": ["clx..."] }` or `{ "all": true }`. Returns the updated unread count.

## Realtime service

Runs on `:4100`, separate from the API.

### `GET http://localhost:4100/health`

```json
{ "status": "ok", "service": "vellum-realtime", "connections": 2, "messagesPublished": 13, "uptimeSeconds": 1066 }
```

### `POST http://localhost:4100/publish`

Internal. Requires `X-Publish-Secret`, which defaults to `JWT_SECRET`.

```json
{ "userId": "clx...", "notification": { "title": "Order delivered", "body": "..." } }
```

Returns `{ "ok": true, "delivered": 1 }`. `delivered: 0` means the user has no open socket, which is normal and not an error.

### `WS ws://localhost:4100/ws?token=<jwt>`

Verified during the HTTP upgrade. On success the server sends `{ "type": "ready" }`, then pushes `{ "type": "notification", "notification": { ... } }` as things happen. Clients may send `{ "type": "ping" }` and receive `{ "type": "pong" }`; the server sends protocol-level pings every 30 seconds and terminates sockets that do not answer.

## Enums

**Listing kind**: `TEMPLATE`, `CODE`, `ART`, `AUDIO`, `EBOOK`, `FONT`, `ASSET_PACK`

**License**: `PERSONAL`, `COMMERCIAL`, `EXTENDED`

**Order status**: `PENDING_PAYMENT`, `FUNDS_HELD`, `DELIVERED`, `RELEASED`, `REFUNDED`, `DISPUTED`, `CANCELLED`

**Escrow event kind**: `CREATED`, `FUNDED`, `DELIVERED`, `RELEASED`, `REFUNDED`, `DISPUTED`, `RESOLVED`, `CANCELLED`

**Wallet entry kind**: `TOPUP`, `ESCROW_HOLD`, `ESCROW_RELEASE`, `REFUND`, `FEE`
