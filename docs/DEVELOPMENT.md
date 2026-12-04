# Development

Everything needed to run, extend and debug Vellum locally.

## Requirements

- Node 20 or newer (developed on Node 22)
- npm 10 or newer
- No database server: SQLite is a file

## First run

```bash
npm install
cp apps/api/.env.example apps/api/.env
cp services/realtime/.env.example services/realtime/.env
npm run db:setup
npm run dev
```

Three processes start:

| Process | URL | Restarts on save |
| --- | --- | --- |
| API | http://localhost:4000/api | yes, `ts-node-dev` |
| Web | http://localhost:5173 | yes, Vite HMR |
| Realtime | http://localhost:4100/health | yes, `node --watch` |

Open the web app and sign in with `ada@vellum.market` / `password123`.

## Environment variables

### `apps/api/.env`

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `DATABASE_URL` | `file:./dev.db` | SQLite path, relative to `apps/api/prisma` |
| `JWT_SECRET` | none, required | Signs and verifies tokens |
| `JWT_EXPIRES_IN` | `7d` | Token lifetime |
| `REALTIME_URL` | `http://localhost:4100` | Where to publish notifications |
| `CORS_ORIGIN` | `http://localhost:5173` | Comma separated allowed origins |
| `PAYMENT_PROVIDER` | `sandbox` | Which escrow provider to bind |
| `ESCROW_HOLD_DAYS` | `3` | Inspection window before auto-release |

### `services/realtime/.env`

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4100` | Socket service port |
| `JWT_SECRET` | `dev-secret` | Must match the API, or tokens are rejected at upgrade |
| `PUBLISH_SECRET` | falls back to `JWT_SECRET` | Guards `POST /publish` |

Neither `.env` file is committed. The `.env.example` files are, and they contain no real secret: `JWT_SECRET="change-me"` is a placeholder that only works locally. Use a generated value for anything reachable from another machine:

```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

## Scripts

Root:

| Command | Effect |
| --- | --- |
| `npm run dev` | All three processes, colour-tagged |
| `npm run dev:api` | API only |
| `npm run dev:web` | Web only |
| `npm run dev:realtime` | Socket service only |
| `npm run build` | API `tsc` then web typecheck and bundle |
| `npm run db:setup` | Push schema, then seed |
| `npm run smoke` | API smoke test against a running server |

API workspace:

| Command | Effect |
| --- | --- |
| `npm run db:push -w @vellum/api` | Sync schema to the SQLite file |
| `npm run db:seed -w @vellum/api` | Reset and reseed demo data |
| `npm run db:studio -w @vellum/api` | Prisma Studio at :5555 |
| `npm run build -w @vellum/api` | Typecheck and emit to `dist` |

## The database

SQLite lives at `apps/api/prisma/dev.db` and is git-ignored. It is disposable: `npm run db:setup` rebuilds it from the seed.

To see the data, run Prisma Studio, or use the API:

```bash
curl localhost:4000/api/health
curl "localhost:4000/api/listings?kind=FONT"
```

Schema changes:

1. Edit `apps/api/prisma/schema.prisma`.
2. `npm run db:push -w @vellum/api` for local iteration.
3. Restart the API if the Prisma client shape changed (`db:push` regenerates it).

There are no migration files yet, by design: `db push` keeps a demo repo cloneable in one command. Moving to Postgres is the point where `prisma migrate` starts.

## Conventions

**TypeScript everywhere.** No `any` in new code, no `@ts-ignore`. The client and API both run with `strict` on.

**Money is integer cents.** Any field holding money ends in `Cents`. No floats, no formatting in the data layer, no arithmetic on formatted strings.

**DTOs validate, services decide.** `class-validator` rejects malformed input at the edge with a `400`. Business rules (who may act, whether the balance covers it) live in the service, so any future caller inherits them.

**Serialisers at the boundary.** Prisma rows are not returned raw. `serializeListing` converts `tags` from a JSON string and computes display fields. Anything that touches the wire goes through a serialiser.

**One API client.** All calls go through `apps/web/src/lib/api.ts`, namespaced by domain. Pages never build URLs or attach tokens.

**Query keys are stable.** `['listings', filters]`, `['order', id]`, `['wallet']`, `['stats']`, `['notifications']`. The realtime hook invalidates these names; changing a key without updating the hook breaks live updates silently.

**Copy is sentence case.** Buttons say what happens: "Publish listing", "Release funds", "Pay $89". Errors say what went wrong and how to fix it, without apologising.

## Adding an endpoint

1. Add the method to the relevant service, with guards first.
2. Wrap multi-row writes in `prisma.$transaction`.
3. Return a serialised shape, not a raw row.
4. Add the route to the controller, with `@UseGuards(JwtAuthGuard)` if it needs a session.
5. Add the client method to `lib/api.ts`.
6. Add the query key to the realtime invalidation list if a notification touches it.
7. Document it in [`API.md`](API.md).

## Verifying a change

There is a smoke test that exercises the real HTTP surface:

```bash
npm run dev        # in one terminal
npm run smoke      # in another
```

It signs in, reads the catalogue, creates an order, funds it, and checks the wallet moved. Prefer this over clicking through the UI for backend changes: it is deterministic and fast.

For a UI change, run it and look at it. The build passing proves the types line up, not the layout. Check the page at 360px, 768px and 1440px, and check the empty state by signing in as a fresh account.

## Troubleshooting

**`PrismaClientInitializationError`.** The database file is missing or `DATABASE_URL` is wrong. Run `npm run db:setup`. The path is relative to `apps/api/prisma`, not to the repository root.

**`@prisma/client` types out of date after a schema edit.** Run `npm run db:generate -w @vellum/api` and restart the API.

**Socket connects then immediately closes with 401.** `JWT_SECRET` differs between `apps/api/.env` and `services/realtime/.env`. Both must match exactly, including quotes.

**Notifications never arrive.** The API cannot reach `REALTIME_URL`. Check `curl localhost:4100/health`; if `connections` is 0, the browser is not connected either, usually because the token expired.

**`EADDRINUSE` on 4000, 4100 or 5173.** An old process is still running. On Windows: `netstat -ano | findstr :4000`, then `taskkill /PID <pid> /F`. On macOS or Linux: `lsof -i :4000` then `kill <pid>`.

**Vite proxy 502.** The API is not running, or it is on a different port than the proxy expects. See `apps/web/vite.config.ts`.

**Stale data after a reseed.** The client caches aggressively. Hard reload, or sign out and back in to clear the query cache.

**Windows line endings.** `.gitattributes` is not set, so CRLF may appear. Harmless for the app; avoid committing files from an editor that rewrites every line.

## Repository hygiene

- `.env`, `*.db`, `node_modules`, `dist` and logs are ignored.
- Never commit a real `JWT_SECRET`, processor key or database file.
- The seed password is `password123` for every demo user; it is demo data, not a credential.
