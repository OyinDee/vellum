# Architecture

How Vellum is put together, why the boundaries sit where they do, and what a request actually does at each hop.

## Contents

- [Shape of the system](#shape-of-the-system)
- [Process responsibilities](#process-responsibilities)
- [Module map](#module-map)
- [Request lifecycles](#request-lifecycles)
- [The escrow module](#the-escrow-module)
- [Realtime fan-out](#realtime-fan-out)
- [Client architecture](#client-architecture)
- [Design decisions](#design-decisions)
- [Known tradeoffs](#known-tradeoffs)
- [Scaling path](#scaling-path)

## Shape of the system

```mermaid
flowchart TB
  subgraph client["Browser"]
    ui["React 18 + Vite"]
    rq["TanStack Query cache"]
    ws["WebSocket client"]
    ui --- rq
  end

  subgraph api["NestJS API :4000"]
    gw["REST controllers<br/>/api/*"]
    auth["AuthModule<br/>JWT + bcrypt"]
    listings["ListingsModule"]
    orders["OrdersModule<br/>escrow state machine"]
    analytics["AnalyticsModule"]
    notes["NotificationsModule"]
    pay["EscrowProvider<br/>(interface)"]
    prisma["PrismaService"]
  end

  subgraph rt["Realtime :4100"]
    wss["ws server<br/>Map<userId, Set<socket>>"]
  end

  db[("SQLite dev.db")]

  rq -- "fetch + Bearer" --> gw
  gw --> auth
  gw --> listings
  gw --> orders
  gw --> analytics
  orders --> pay
  orders --> notes
  auth --> prisma
  listings --> prisma
  orders --> prisma
  analytics --> prisma
  notes --> prisma
  notes -- "POST /publish" --> wss
  wss -- "push" --> ws
  prisma --> db
```

Three properties are load-bearing:

- **The API is the only writer.** Nothing else touches the database. The realtime service holds no durable state and can be restarted at any moment.
- **The socket is a notification channel, not a data channel.** A push carries a notification object, never the order itself. The client invalidates and refetches, so a dropped frame costs nothing but latency.
- **The domain lives in one module.** `OrdersModule` owns every money transition. Controllers are thin; there is no second code path that could move funds.

## Process responsibilities

| Process | Port | Owns | Fails how |
| --- | --- | --- | --- |
| `apps/web` | 5173 | Rendering, client cache, optimistic UI | Degrades to static shell, retries via React Query |
| `apps/api` | 4000 | All state, all validation, all money | 5xx stops the product; health endpoint reports DB state |
| `services/realtime` | 4100 | Open sockets per user | API logs a debug line and continues; notifications still persist |
| SQLite | file | Users, listings, orders, ledger, events | API fails fast at boot |

The realtime service is required for the live feel but not for correctness. `NotificationsService` wraps the publish call in a try/catch, so an offline socket layer never turns a successful escrow transition into an error.

## Module map

```
apps/api/src
├── app.module.ts          wires every feature module, PrismaModule is global
├── main.ts                global prefix /api, CORS, ValidationPipe, JSON filter
├── analytics/             one aggregate read, no writes
├── auth/                  register, login, me, me/stats, JwtAuthGuard
├── common/                @CurrentUser(), JsonExceptionFilter
├── listings/              listings CRUD, creators, reviews
├── notifications/         feed + realtime publish
├── orders/                escrow machine, wallet, ledger, download
├── payments/              EscrowProvider token + sandbox implementation
└── prisma/                PrismaService with connect/disconnect lifecycle
```

Each feature module follows the same internal shape: controller (transport), service (rules), dto (validation), module (wiring). The exception is `payments`, which is a strategy module with no controller: it exists to be injected.

### Dependency direction

```mermaid
flowchart LR
  orders --> payments
  orders --> notifications
  notifications --> realtime
  listings --> prisma
  orders --> prisma
  auth --> prisma
```

`payments` knows nothing about NestJS modules or HTTP. It is a plain interface plus one class, which is why swapping it for a real processor is a one-line binding change.

## Request lifecycles

### Reading the catalogue

```mermaid
sequenceDiagram
  participant B as Browser
  participant C as ListingsController
  participant S as ListingsService
  participant P as Prisma
  participant D as SQLite

  B->>C: GET /api/listings?kind=FONT&sort=trending&page=1
  C->>S: search(query)
  S->>P: listing.findMany({ where, orderBy, skip, take })
  P->>D: SELECT ...
  S->>S: serializeListing() per row
  S-->>C: { items, total, page, pages }
  C-->>B: 200 JSON
```

Serialisation is a deliberate step. Prisma returns `tags` as a JSON string and `createdAt` as a `Date`; `serializeListing` converts both and computes the display fields (`seller`, `licenseLabel`) so the client never has to know storage details.

### Placing an order

```mermaid
sequenceDiagram
  participant B as Browser
  participant O as OrdersController
  participant S as OrdersService
  participant W as Wallet ledger
  participant N as Notifications
  participant R as Realtime

  B->>O: POST /api/orders { listingId, license }
  O->>S: create(buyerId, dto)
  S->>S: reject self-purchase, compute fee, generate code
  S->>S: insert Order PENDING_PAYMENT + CREATED event
  S-->>B: 201 order

  B->>O: POST /api/orders/:id/pay
  O->>S: pay(buyerId, id)
  S->>W: balance check, ESCROW_HOLD debit, status FUNDS_HELD
  S->>N: notify seller
  N->>R: POST /publish
  R-->>B: WebSocket push
  S-->>B: 200 order with timeline
```

Two calls, not one, because a held order and a paid order are different states a buyer may legitimately abandon. The seed data relies on that: there are orders sitting in `PENDING_PAYMENT` to show the abandoned case.

### Live notification

```mermaid
sequenceDiagram
  participant S as OrdersService
  participant N as NotificationsService
  participant R as Realtime
  participant B as Browser

  S->>N: notify(userId, title, body, orderId)
  N->>N: insert Notification row
  N->>R: POST /publish { userId, notification }<br/>X-Publish-Secret
  R->>R: look up sockets for userId
  R-->>B: { type: "notification", notification }
  B->>B: invalidate ['notifications'], ['orders'], ['stats']
  B->>B: toast in the corner
```

## The escrow module

`orders.service.ts` is the centre of gravity. Every public method follows the same contract:

1. Load the order with both parties.
2. Assert the caller is the right party for this transition.
3. Assert the order is in a state that permits it.
4. Apply the change inside a transaction: order row, wallet entries, escrow event, counters.
5. Notify the other party, best effort.
6. Return the fully hydrated order, so the client never needs a follow-up read.

```ts
private async loadForParty(id: string, userId: string) {
  const order = await this.prisma.order.findUnique({ where: { id }, include: DETAIL });
  if (!order) throw new NotFoundException('Order not found');
  if (order.buyerId !== userId && order.sellerId !== userId) {
    throw new ForbiddenException('Not your order');
  }
  return order;
}
```

Guards live in the service rather than the controller, so a new transport (queue worker, CLI, cron) cannot bypass them. The auto-release sweep calls the same private settlement path as a human release, for the same reason.

Detail: [`ESCROW.md`](ESCROW.md).

## Realtime fan-out

The service is 180 lines of `http` and `ws`, with no framework. That is the point: the protocol is visible.

```
Map<userId, Set<WebSocket>>
```

- **Auth at upgrade.** `GET /ws?token=<jwt>` is verified during the HTTP upgrade. A bad token gets `401` and the socket is destroyed before a WebSocket object exists.
- **One user, many sockets.** Tabs and devices each get their own entry in the set, so every open window updates.
- **Heartbeat.** A 30 second `ping`/`pong` sweep terminates half-open connections; browsers behind flaky mobile networks drop silent sockets constantly.
- **Internal publish.** `POST /publish` requires `X-Publish-Secret`, defaulting to the JWT secret. It is not exposed to browsers.
- **Cleanup.** Closing removes the socket from the user's set and deletes the set when empty, so the map does not leak.
- **Graceful shutdown.** `SIGINT`/`SIGTERM` close every socket with code `1001` and exit within three seconds.

The API must be able to reach it. `REALTIME_URL` is set in `apps/api/.env`; if the service is down, the publish call throws, is caught, and logged at debug level.

## Client architecture

```mermaid
flowchart LR
  routes["App.tsx routes"] --> pages
  pages --> comps["components"]
  pages --> rq["TanStack Query"]
  pages --> auth["AuthContext"]
  rq --> api["lib/api.ts"]
  api --> rest["REST /api"]
  auth --> api
  rt["useRealtime()"] -- "invalidates" --> rq
```

- **No global store.** Server state lives in React Query, session state in `AuthContext`, the rest is local `useState`. There is nothing to synchronise by hand.
- **One API client.** `lib/api.ts` wraps `fetch`, attaches the bearer token, throws a typed `ApiError` with the server message, and namespaces every call (`api.orders.release(id)`). Pages never build URLs.
- **Auth is a boundary.** `AuthContext` holds the token and user, persists the token, and clears the cache on sign-out.
- **Realtime is one hook.** `useRealtime()` connects when the token exists, invalidates the relevant query keys on each push, and surfaces the notification as a toast. It reconnects with a backoff and closes on unmount.
- **Formatting is centralised.** `lib/format.ts` holds money, compact numbers, dates and the class-name helper, so a currency change is one file.

## Design decisions

**Monorepo with npm workspaces.** Shared domain types are the reason. `KIND_LABEL` and `OrderStatus` exist once and are consumed by both sides, which makes a status rename a compile error instead of a runtime bug.

**NestJS rather than a lightweight framework.** The escrow domain has real structure: five concerns with different dependencies. Modules, DI and guards express that directly, and the provider token is what allows the payment swap. A single-file Express app would have collapsed `payments` into `orders`.

**Interface for payments, sandbox as the default.** No processor account is a hard requirement for a portable demo. The interface is the contract a real integration plugs into, and it is exercised by the same code path production would use.

**A separate Node service for sockets.** WebSockets and HTTP scale on different axes. Keeping fan-out in its own process means it can be scaled horizontally or replaced with a managed pub/sub without touching the API, and it demonstrates the raw protocol rather than hiding it behind a framework.

**SQLite.** Zero setup matters more than concurrency for a demo a reviewer runs in two minutes. Schema is written in Prisma, so the Postgres move is a provider change plus a migration run.

**Integer cents everywhere.** No floats in the money path. Prices, fees, payouts and ledger amounts are all integers.

## Known tradeoffs

| Decision | Cost | Would change when |
| --- | --- | --- |
| SQLite | Single writer, no horizontal scale | Traffic exceeds one node, or concurrent writes contend |
| Ledger as signed ints on one table | Simple to read, no double-entry enforcement in the database | Real money, or audit requirements |
| Socket is fire-and-forget | A missed frame means a stale view until the next poll or focus refetch | The UI needs guaranteed delivery, then add sequence numbers and a resume token |
| Auto-release via in-process timer | Does not fire while the API is down | Multi-instance deploy, then move to a queue with a scheduler |
| Manual dispute resolution | An operator must call an endpoint | More than a handful of disputes, then build an adjudication console |
| No object storage | Downloads are a generated certificate, not the real file | Real file delivery, then signed URLs from S3 or R2 |

## Scaling path

In the order worth doing them:

1. **Postgres.** Change the Prisma provider, run a migration, keep the same queries. Wrap the escrow transitions in serialisable transactions to handle concurrent releases.
2. **Signed file delivery.** Move artefacts to object storage, mint short-lived signed URLs, and keep the current authorization check as the gate.
3. **Queue for side effects.** Notifications and auto-release belong on a durable queue with retries rather than in-process fetches and timers.
4. **Redis pub/sub for sockets.** Several realtime instances behind one publish channel, with sticky sessions or a shared presence registry.
5. **A real processor.** Implement `EscrowProvider` against Paystack or Flutterwave, add webhook reconciliation, and keep the sandbox provider for tests.

The module boundaries above are what make each of these a local change rather than a rewrite.
