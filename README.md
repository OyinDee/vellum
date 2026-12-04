# Vellum

A production-shaped marketplace for digital craft, with a real escrow ledger, live notifications, and seller analytics.

Vellum is a full-stack monorepo: a React client, a NestJS API backed by Prisma and SQLite, a small plain-Node WebSocket service, and a shared TypeScript domain package. Payments run through a swappable escrow provider interface, wired to a sandbox provider out of the box so the whole money flow is demonstrable without a card processor account.

```
Buyer pays -> funds held -> creator delivers -> buyer confirms -> creator paid
                                          \-> dispute -> refund or release
```

## Contents

- [What it does](#what-it-does)
- [Screens](#screens)
- [Stack](#stack)
- [Quickstart](#quickstart)
- [Demo accounts](#demo-accounts)
- [Repository layout](#repository-layout)
- [Architecture](#architecture)
- [The escrow ledger](#the-escrow-ledger)
- [Payments: swapping the provider](#payments-swapping-the-provider)
- [Scripts](#scripts)
- [Documentation](#documentation)
- [Status and limits](#status-and-limits)

## What it does

**Marketplace**
- Seven categories: templates, code, art, audio, ebooks, typefaces, asset packs
- Search, category filter, sort, pagination, featured shelf
- Listing detail with gallery, license terms, seller card, review list
- Creator directory and public creator profiles

**Escrow**
- Every order is a state machine with an append-only event trail
- Funds are held, never passed straight through: pay, deliver, release, refund, dispute, resolve, cancel
- Three day inspection window with automatic release on expiry
- Buyer and seller each get a wallet with a double-entry style ledger
- License certificate available for download once delivery is confirmed

**Selling**
- Studio for publishing and editing listings
- Order inbox with role switching (buyer / seller)
- Seller analytics: lifetime revenue, six month trend, category mix, top works, escrow pipeline

**Platform**
- JWT auth with bcrypt password hashing
- Live notifications over WebSocket, pushed by the API on every escrow transition
- Responsive design system with a single source of truth for tokens
- Seeded demo data: eight users, fourteen listings, orders in every escrow state

## Screens

| Route | What it shows |
| --- | --- |
| `/` | Hero, featured shelf, creator list, seller pitch |
| `/market` | Searchable, filterable catalogue |
| `/work/:slug` | Listing detail and buy flow |
| `/creators`, `/creators/:handle` | Directory and profiles |
| `/escrow` | How the money flow works, in plain language |
| `/dashboard` | Wallet, escrow and sales summary |
| `/orders/:id` | Order detail with escrow timeline and actions |
| `/studio` | Publish and manage listings |
| `/wallet` | Balance and full ledger |
| `/analytics` | Seller analytics |
| `/signin`, `/signup` | Authentication |

### Gallery

Captured from the running app at 1440x900 against the seeded demo data. Regenerate with `npm run screenshots` (the app must be running).

**Home** - hero, featured shelf and creator rail.

![Vellum home page](docs/screenshots/01-home.png)

**Market** - the full catalogue with search, category filter and sort.

![Vellum market page](docs/screenshots/02-market.png)

**Listing** - a work's detail page: gallery, license terms, seller card, reviews.

![Vellum listing detail page](docs/screenshots/03-listing.png)

**Dashboard** - wallet balance, escrow in flight and recent sales in one view.

![Vellum dashboard](docs/screenshots/04-dashboard.png)

**Order and escrow** - the order state machine with its append-only event trail.

![Vellum order detail with escrow timeline](docs/screenshots/05-order-escrow.png)

**Analytics** - lifetime revenue, six month trend, category mix and escrow pipeline.

![Vellum seller analytics](docs/screenshots/06-analytics.png)

**How escrow works** - the money flow explained in plain language.

![Vellum escrow explainer](docs/screenshots/07-escrow.png)

## Stack

| Layer | Choice | Why |
| --- | --- | --- |
| Client | React 18, Vite, TanStack Query, React Router 7 | Fast HMR, server-state caching without a client store |
| Styling | Tailwind CSS 4 plus a hand-written token layer | Utilities for layout, CSS custom properties for the design system |
| API | NestJS 10 | Module boundaries that map one-to-one onto the domain |
| ORM | Prisma 6 on SQLite | Typed queries and migrations with zero infrastructure |
| Realtime | Node `http` plus `ws` | Deliberately framework-free, to show the protocol layer clearly |
| Shared | TypeScript package | One definition of the domain types for client and server |

No component library. No chart library. No CSS framework classes inside business logic.

## Quickstart

Requires Node 20 or newer.

```bash
git clone https://github.com/OyinDee/vellum.git
cd vellum
npm install
npm run db:setup      # prisma db push + seed
npm run dev           # api on :4000, web on :5173, realtime on :4100
```

Open http://localhost:5173 and sign in with a demo account.

Environment files are read from `apps/api/.env` and `services/realtime/.env`. Copy the examples first if you are starting fresh:

```bash
cp apps/api/.env.example apps/api/.env
cp services/realtime/.env.example services/realtime/.env
```

Both services must share the same `JWT_SECRET`, or the API can mint tokens the socket layer will reject.

## Demo accounts

All seeded users share the password `password123`.

| Email | Role | Notes |
| --- | --- | --- |
| `ada@vellum.market` | Buyer and seller | Richest account, orders in every escrow state |
| `maravoss@vellum.market` | Type designer | Five listings, high sales |
| `inesmakes@vellum.market` | Illustrator | Asset packs and brushes |
| `nadia@vellum.market` | Templates | Portfolio and Notion templates |

New registrations start with $5,000 of sandbox credit so the whole flow can be exercised immediately.

## Repository layout

```
apps/
  api/                  NestJS API
    prisma/             schema, seed data, seed script
    src/
      analytics/        seller metrics aggregation
      auth/             register, login, JWT guard, profile
      common/           current-user decorator, JSON exception filter
      listings/         catalogue, creators, reviews
      notifications/    feed plus realtime fan-out
      orders/           escrow state machine, wallet, ledger
      payments/         provider interface and sandbox implementation
      prisma/           PrismaService
  web/                  React client
    src/
      components/       shell, cards, modal, toast, status badge
      context/          auth session
      lib/              api client, formatters, realtime hook
      pages/            route screens
services/
  realtime/             plain Node WebSocket fan-out service
packages/
  shared/               shared domain types and labels
docs/                   architecture, API, data model, escrow, design
tools/                  cover generator, smoke test
```

## Architecture

Four processes, one direction of dependency:

```mermaid
flowchart LR
  browser["React client<br/>:5173"]
  api["NestJS API<br/>:4000/api"]
  db[("SQLite<br/>dev.db")]
  rt["Realtime service<br/>:4100"]

  browser -- "REST + JWT" --> api
  api -- "Prisma" --> db
  api -- "POST /publish<br/>shared secret" --> rt
  rt -- "WebSocket push" --> browser
```

The API owns all state. The socket service owns no state beyond open connections, so it can restart without losing anything. The client treats the socket as a nudge, not a source of truth: a push invalidates React Query caches and the REST layer re-reads.

Full detail, including request lifecycles and the reasoning behind each boundary, is in [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md).

## The escrow ledger

An order moves through a guarded state machine. Every transition validates the actor and the current state, writes an `EscrowEvent`, and touches the wallet ledger.

```mermaid
stateDiagram-v2
  [*] --> PENDING_PAYMENT: buyer creates order
  PENDING_PAYMENT --> FUNDS_HELD: pay
  PENDING_PAYMENT --> CANCELLED: cancel
  FUNDS_HELD --> DELIVERED: seller delivers
  FUNDS_HELD --> REFUNDED: refund
  DELIVERED --> RELEASED: buyer releases, or window expires
  DELIVERED --> DISPUTED: buyer raises a dispute
  DISPUTED --> RELEASED: resolution, in seller's favour
  DISPUTED --> REFUNDED: resolution, in buyer's favour
  RELEASED --> [*]
  REFUNDED --> [*]
  CANCELLED --> [*]
```

Two invariants hold at all times:

1. Money is conserved. Every cent that leaves a wallet is either held in escrow or credited to another wallet. The platform fee is recorded, never silently absorbed.
2. State never moves backwards. A released order cannot be refunded; a cancelled one cannot be funded.

Mechanics and failure cases: [`docs/ESCROW.md`](docs/ESCROW.md).

## Payments: swapping the provider

The API depends on an interface, not on a vendor:

```ts
export interface EscrowProvider {
  charge(input: ChargeInput): Promise<ChargeResult>;
  refund(input: RefundInput): Promise<RefundResult>;
  release(input: ReleaseInput): Promise<ReleaseResult>;
}
```

`SandboxEscrowProvider` implements it against the local wallet ledger. To go live, implement the same interface against a real processor and rebind the token in `apps/api/src/orders/orders.module.ts`. The escrow logic, the routes and the client do not change.

Processor notes for a Nigerian operator: Paystack and Flutterwave are the practical native options for local cards and transfers; Stripe requires an entity in a supported jurisdiction. None of them is wired up here, and there is no API key in the repository.

## Scripts

Run from the repository root.

| Command | Effect |
| --- | --- |
| `npm run dev` | All three services, colour-coded output |
| `npm run build` | Typecheck and build API and client |
| `npm run db:setup` | `prisma db push` then seed |
| `npm run smoke` | End-to-end API smoke test against a running server |

## Documentation

| Document | Contents |
| --- | --- |
| [`docs/ARCHITECTURE.md`](docs/ARCHITECTURE.md) | Process topology, module map, request lifecycles, decisions and tradeoffs |
| [`docs/API.md`](docs/API.md) | Every endpoint, with request and response shapes |
| [`docs/DATA-MODEL.md`](docs/DATA-MODEL.md) | Entity relationship diagram, table notes, indexing |
| [`docs/ESCROW.md`](docs/ESCROW.md) | State machine, invariants, ledger entries, edge cases |
| [`docs/DESIGN-SYSTEM.md`](docs/DESIGN-SYSTEM.md) | Tokens, typography, motion, component conventions |
| [`docs/DEVELOPMENT.md`](docs/DEVELOPMENT.md) | Local setup, conventions, troubleshooting |

## Status and limits

Honest scope: this is a working product demo, not a live payment system.

- Payments are sandboxed. No card is charged, no processor is integrated.
- Funds are tracked in integer cents on a single ledger table, which suits a demo and a single-region deployment, not a regulated custodian.
- Two-party disputes resolve through an operator endpoint; there is no adjudication console yet.
- File delivery is a signed certificate label, not object storage with signed URLs.
- SQLite keeps setup trivial. Postgres plus migrations is the next step for concurrency and multi-instance deploys.
