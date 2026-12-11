# Ledgerly

This app was compiled from its app definition. Files the compiler owns carry their hashes in `src/generated/MANIFEST.json`; `npm run verify-generated` lists any that were edited. Operator code lives in `src/custom/`, which the compiler never writes.

The app runs in a demo mode (each visitor gets an isolated, seeded copy on a demo clock, in memory) and a production mode (PostgreSQL), chosen by `APP_MODES`.

## npm scripts

| Script                     | What it does                                                                              |
| -------------------------- | ----------------------------------------------------------------------------------------- |
| `npm run routes`           | regenerates `src/routeTree.gen.ts` from the file routes                                   |
| `npm run build`            | builds the client and the server into `dist/`                                             |
| `npm run start`            | runs the built server (`dist/server/main.js`)                                             |
| `npm run dev`              | builds and starts the app in the demo mode only                                           |
| `npm run dev:real`         | builds and starts the app in the production mode only (needs `DATABASE_URL`)              |
| `npm run migrate`          | applies the migrations to `DATABASE_URL` under an advisory lock                           |
| `npm run create-owner`     | creates the first owner account in the production database                                |
| `npm run typecheck`        | type-checks every project with TypeScript 7                                               |
| `npm run typecheck:6`      | type-checks every project with TypeScript 6                                               |
| `npm run test`             | runs the unit, API and HTTP tests with Vitest                                             |
| `npm run verify-generated` | compares every compiler-owned file with `src/generated/MANIFEST.json` and lists each edit |
| `npm run lint`             | runs ESLint over the app                                                                  |

## Environment variables

The server reads these from its environment once at start; `.env.example` lists them with example values. Leave an optional variable unset rather than set to an empty value.

| Variable                        | Example                                 | Meaning                                                                                                                                                                                                                                        |
| ------------------------------- | --------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `APP_MODES`                     | `demo`                                  | The modes the server runs: demo, production, or production,demo for both.                                                                                                                                                                      |
| `APP_ORIGIN`                    | `http://localhost:3000`                 | The public origin the app is served from; auth links and origin checks use it.                                                                                                                                                                 |
| `PORT`                          | `3000`                                  | The port the server listens on.                                                                                                                                                                                                                |
| `INBOUND_PORT`                  | (empty)                                 | The port of the inbound listener, which takes signed webhooks and payment events in production only, at /inbound/<id>; set with INBOUND_ORIGIN. When both are empty there is no inbound listener and nothing takes webhooks or payment events. |
| `INBOUND_ORIGIN`                | (empty)                                 | The origin senders post to, such as https://hooks.example.com: a host name other than APP_ORIGIN's (another port on the same host is refused, since browsers send a host's cookies to every port on it).                                       |
| `DATABASE_URL`                  | `postgres://app:app@localhost:5432/app` | The PostgreSQL connection string; required when production is on, and read by migrate.                                                                                                                                                         |
| `BETTER_AUTH_SECRET`            | (empty)                                 | The auth signing secret, 32 characters or more; required when production is on.                                                                                                                                                                |
| `DEMO_MAX_SESSIONS`             | `50`                                    | The most demo sessions held at once.                                                                                                                                                                                                           |
| `DEMO_MAX_RSS_MB`               | `1536`                                  | The demo worker's memory ceiling in MB (its heap plus PGlite's memory); past it, the least recently used sessions are evicted.                                                                                                                 |
| `DEMO_SIGNUPS_PER_IP_HOUR`      | `20`                                    | New demo sessions one client address may start in an hour; RATE_LIMIT_MULTIPLIER scales it.                                                                                                                                                    |
| `DEMO_MAX_ROWS`                 | `5000`                                  | Rows one demo session may add to its seed copy before its writes are refused.                                                                                                                                                                  |
| `DEMO_MAX_UPLOAD_BYTES`         | `26214400`                              | Bytes of uploads one demo session may hold in memory.                                                                                                                                                                                          |
| `DEMO_IDLE_EVICT_MINUTES`       | `30`                                    | Minutes without a request after which a demo session is evicted.                                                                                                                                                                               |
| `APP_TRUSTED_PROXY_HOPS`        | `0`                                     | The number of reverse proxies in front of the server whose X-Forwarded-For entries are trusted for the client address.                                                                                                                         |
| `SHUTDOWN_TIMEOUT_MS`           | `10000`                                 | Milliseconds SIGTERM or SIGINT waits for requests in flight and running jobs before closing them.                                                                                                                                              |
| `DEMO_CLOCK`                    | `realtime`                              | realtime: the demo clock follows wall time from boot; frozen: it moves only through the demo tools.                                                                                                                                            |
| `DEMO_TOOLS`                    | `0`                                     | 1 turns on the demo tools (clock advance, reset) for QA.                                                                                                                                                                                       |
| `RATE_LIMIT_MULTIPLIER`         | `1`                                     | Scales every rate limit; QA browser runs that share one address set it above 1.                                                                                                                                                                |
| `STORAGE_DIR`                   | (empty)                                 | Where production keeps uploaded files; defaults to ./storage. The demo keeps uploads in memory.                                                                                                                                                |
| `SMTP_URL`                      | (empty)                                 | The SMTP server's URL for email; when empty, emails stay in the outbox.                                                                                                                                                                        |
| `MAIL_FROM`                     | `no-reply@localhost`                    | The sender address on every email.                                                                                                                                                                                                             |
| `OAUTH_GOOGLE_CLIENT_ID`        | (empty)                                 | Google sign-in: a provider is on only when both its client id and secret are set.                                                                                                                                                              |
| `OAUTH_GOOGLE_CLIENT_SECRET`    | (empty)                                 | Google sign-in client secret.                                                                                                                                                                                                                  |
| `OAUTH_GITHUB_CLIENT_ID`        | (empty)                                 | GitHub sign-in client id.                                                                                                                                                                                                                      |
| `OAUTH_GITHUB_CLIENT_SECRET`    | (empty)                                 | GitHub sign-in client secret.                                                                                                                                                                                                                  |
| `OAUTH_MICROSOFT_CLIENT_ID`     | (empty)                                 | Microsoft sign-in client id.                                                                                                                                                                                                                   |
| `OAUTH_MICROSOFT_CLIENT_SECRET` | (empty)                                 | Microsoft sign-in client secret.                                                                                                                                                                                                               |
| `OAUTH_APPLE_CLIENT_ID`         | (empty)                                 | Apple sign-in client id.                                                                                                                                                                                                                       |
| `OAUTH_APPLE_CLIENT_SECRET`     | (empty)                                 | Apple sign-in client secret.                                                                                                                                                                                                                   |
| `WEBHOOK_SIGNING_SECRET`        | (empty)                                 | The Standard Webhooks secret outgoing webhook deliveries are signed with: whsec_ and the base64 of 24 to 64 random bytes (for example whsec_ followed by the output of openssl rand -base64 32); when empty, deliveries stay in the outbox.    |
| `STRIPE_SECRET_KEY`             | (empty)                                 | The payments provider's API secret key; set together with STRIPE_WEBHOOK_SECRET or not at all.                                                                                                                                                 |
| `STRIPE_WEBHOOK_SECRET`         | (empty)                                 | The secret the payments provider signs each event it sends to <INBOUND_ORIGIN>/inbound/payments with; while rolling it, list the new and the old one separated by a space.                                                                     |
| `OWNER_PASSWORD`                | (empty)                                 | The first owner's password for npm run create-owner, when --password is not given.                                                                                                                                                             |

## Deploying

One process is the default deploy unit: `npm ci`, `npm run build`, `npm run migrate` when production is on, then `npm start`.

Several instances behind a load balancer need:

- the storage adapter on shared storage instead of each instance's local `STORAGE_DIR`;
- Better Auth rate limits with `storage: "database"`, since the in-memory default counts per instance;
- push delivered through Postgres `NOTIFY`, and pg-boss on the shared database;
- `npm run migrate`, which holds an advisory lock, to finish before any new instance starts;
- the demo mode on one instance only, with sticky routing for the `app_mode=demo` cookie, or the demo turned off (`APP_MODES=production`).

The demo keeps every session in that instance's memory, so a request routed to another instance finds no session.

## Inbound webhooks

Signed webhooks (`src/custom/hooks.ts`) and the payments provider's events arrive on a listener of their own, in production only: set `INBOUND_PORT` and `INBOUND_ORIGIN`, and point a host name other than the app's at that port. Without both there is no inbound listener, and nothing takes webhooks or payment events.

- Each webhook's URL is `<INBOUND_ORIGIN>/inbound/<id>`; the payments provider's is `<INBOUND_ORIGIN>/inbound/payments`.
- The inbound listener reads no session and refuses any request that carries a cookie. The app's cookies are host-only, so a separate host name keeps them away; another port on the app's host does not, and is refused at start.
- Every request needs a valid signature under one of its webhook's secrets, and every signing scheme except `body-only` a signed timestamp within five minutes of the server's clock; a `body-only` webhook keeps its event records for good, so a replay at any age is acknowledged unrun.
- A secret rotates without downtime: list the new and the old secret separated by a space, move the sender to the new one, then remove the old one.
- `GET /healthz` and `GET /healthz?ready=1` answer on the inbound listener as on the app's, and the app's readiness reports the inbound listener; a stop signal drains both.
- Each process counts each sender's requests and failed signatures in its own memory, as it does every rate limit.

## Upgrading

Compile the changed definition, or the same one with a newer engine, into this folder with `--previous` naming it, so the migration history carries over: `migrations/` gains a DDL migration when the schema changed, and `migrations/data/` gains the data steps of each engine release since the last compile that this app needs. `npm run migrate` applies both in one transaction under its advisory lock. Each data step runs once, right after the DDL migration it was written against, and is recorded in the `shell_data_step` table; a run that fails changes nothing and can run again. A database that a newer build migrated (a migration or data step this build does not have) is refused: deploy that build or a later one.

Turning the `workspaces` facet on needs no data step: every row already belongs to the app's one workspace, which becomes the first of many.

### Upgrade notes

No engine release so far has a data step for this app.
