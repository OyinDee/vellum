# Data model

Prisma schema on SQLite, seven models. The shape is deliberately small: users own listings, orders connect a buyer and a seller to one listing, and every movement of money is an append-only row.

Schema lives at [`apps/api/prisma/schema.prisma`](../apps/api/prisma/schema.prisma).

## Entity relationship

```mermaid
erDiagram
  User ||--o{ Listing : sells
  User ||--o{ Order : buys
  User ||--o{ Order : sells
  User ||--o{ Review : writes
  User ||--o{ WalletEntry : owns
  User ||--o{ Notification : receives
  Listing ||--o{ Order : "ordered as"
  Listing ||--o{ Review : "reviewed on"
  Order ||--o{ EscrowEvent : "history of"
  Order ||--o| Review : "reviewed by"

  User {
    string id PK
    string name
    string handle UK
    string email UK
    string passwordHash
    string avatarColor
    string bio
    string role
    int balanceCents
    datetime createdAt
  }

  Listing {
    string id PK
    string title
    string slug UK
    string summary
    string description
    string kind
    int priceCents
    string coverUrl
    string tags
    string license
    string fileLabel
    boolean featured
    int salesCount
    float ratingAvg
    int ratingCount
    datetime createdAt
    string sellerId FK
  }

  Order {
    string id PK
    string code UK
    string status
    int amountCents
    int feeCents
    int sellerPayoutCents
    string license
    datetime releaseDueAt
    datetime createdAt
    datetime updatedAt
    string listingId FK
    string buyerId FK
    string sellerId FK
  }

  EscrowEvent {
    string id PK
    string kind
    string note
    string actorName
    datetime createdAt
    string orderId FK
  }

  WalletEntry {
    string id PK
    string kind
    int amountCents
    string memo
    string orderId
    datetime createdAt
    string userId FK
  }

  Review {
    string id PK
    int rating
    string body
    datetime createdAt
    string orderId FK
    string listingId FK
    string authorId FK
  }

  Notification {
    string id PK
    string kind
    string title
    string body
    string orderId
    boolean read
    datetime createdAt
    string userId FK
  }
```

## Model notes

### User

One identity for both sides of the market. `role` is stored (`BUYER`, `SELLER`, `BOTH`) but not used as a gate: whether you can sell depends on whether you own the listing, not on a role flag. `balanceCents` is a denormalised cache of the wallet ledger, kept for cheap balance reads on every request.

`handle` and `email` are unique. Handles are immutable after registration because they appear in URLs and listing cards.

`passwordHash` is bcrypt with a per-password salt. Plain passwords never reach the database and are never logged.

### Listing

`slug` is unique and derived from the title, with a numeric suffix on collision, so `/work/marlow-editorial-typeface` is a stable, shareable URL.

`tags` is a JSON string rather than a join table. SQLite has no native array type, listing filtering is done with `contains` on that string, and the serialiser turns it back into an array at the edge. A real search implementation would normalise this.

`salesCount`, `ratingAvg` and `ratingCount` are denormalised aggregates updated inside the same transaction as the event that changes them. Reading a catalogue page would otherwise run an aggregate per card.

`licenses` are a single string per listing (`PERSONAL`, `COMMERCIAL`, `EXTENDED`) rather than a price ladder. The order copies the license at purchase time so a later listing edit cannot rewrite the terms of a completed sale.

Deleting a listing is blocked while any order references it. Order history outranks catalogue tidiness.

### Order

The centre of the domain. `status` is a string rather than a Prisma enum because SQLite does not support enums in Prisma, and the state machine is enforced in the service layer where the act of transitioning is written anyway.

Money is stored as three integers: `amountCents` (what the buyer pays), `feeCents` (the platform's 5%) and `sellerPayoutCents` (the remainder). Storing the split means historical orders keep their economics even if the fee changes later.

`releaseDueAt` is set when the seller delivers and cleared when the order settles. The auto-release sweep looks for `status = DELIVERED AND releaseDueAt <= now`.

`code` is a short human reference (`VLM-8H2KD`) that appears on the certificate and in notifications, so support can talk about an order without reading a cuid.

### EscrowEvent

Append-only. Never updated, never deleted except with the order itself. Each row records what happened, who did it (`actorName`, denormalised so the timeline survives a rename) and an optional note.

This table is the audit trail and the source of truth for analytics timestamps. Order rows mutate; events do not.

### WalletEntry

A single signed-integer ledger per user:

| `kind` | Sign | Meaning |
| --- | --- | --- |
| `TOPUP` | positive | Sandbox credit, or a real processor deposit |
| `ESCROW_HOLD` | negative | Buyer's money moves into escrow |
| `ESCROW_RELEASE` | positive | Seller is paid out |
| `REFUND` | positive | Buyer's money comes back |
| `FEE` | positive | Platform takes its cut |

`orderId` is a plain string, not a foreign key, so a ledger entry can outlive the order row it refers to. This is intentional: ledgers should not cascade-delete.

`balanceCents` on `User` is updated in the same transaction as the entry. A nightly reconciliation job would compare the cache against `sum(amountCents)`; it is not implemented, and that is listed as a known limitation.

### Review

One per order, enforced by `@unique` on `orderId`. The author must be the buyer and the order must be delivered or released, both checked in the service.

The review stores `listingId` alongside `orderId` so a listing page can query reviews directly without joining through orders.

### Notification

A durable feed row plus a best-effort socket push. `read` is a boolean rather than a timestamp because the UI only needs a dot.

Notifications are scoped to one user and cascade-delete with the account.

## Indexing

| Model | Index | Serves |
| --- | --- | --- |
| `Listing` | `sellerId` | Studio listing management, creator profiles |
| `Listing` | `kind` | Category filtering on the market page |
| `Order` | `buyerId` | Buyer order list |
| `Order` | `sellerId` | Seller order list and analytics |
| `Order` | `status` | Auto-release sweep |
| `EscrowEvent` | `orderId` | Order timeline |
| `WalletEntry` | `userId`, `orderId` | Wallet page and per-order ledger lookups |
| `Review` | `listingId` | Listing review list |
| `Notification` | `userId` | Notification feed |

## Seeded data

`prisma/seed.ts` builds a coherent world rather than random rows:

- 8 users with bios, avatars and handles
- 14 listings across all seven categories, with generated cover art
- Orders in every state: pending payment, funded, delivered, released, refunded, disputed, cancelled
- Matching wallet entries, escrow events and reviews, so the ledger and the timeline always agree

Running `npm run db:setup` is idempotent: it clears the tables and rebuilds from the same seed, so a demo always starts from a known state.

## Moving to Postgres

1. Change `provider` to `postgresql` and `DATABASE_URL`.
2. Replace the `tags` JSON string with `String[]` (Postgres native array) and update the serialiser.
3. Convert `status`, `kind` and `license` to Prisma `enum` types, which Postgres supports.
4. Run `prisma migrate dev` to generate the initial migration and commit it.
5. Wrap escrow transitions in `$transaction` with `isolationLevel: Serializable` to handle concurrent releases on the same order.

Nothing else in the application code needs to change: the queries are already provider agnostic.
