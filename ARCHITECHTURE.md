# ft_transcendence architecture and technical pitch

Personal preparation for `lysql3`. This guide describes `develop` at `c5e88a2` and the staged host-side Prisma fix. Git history records my commits under `lysql3` and `lysql`. For the application as a whole, I use “we” for team work.

## My 90-second pitch

> We built a competitive coding platform with React, NestJS, PostgreSQL, and Judge0. I focused on how the system starts, how traffic reaches it, and how we tell whether it actually works.
>
> I set up Docker Compose environments with a single Nginx entry point. Development keeps Vite hot reload and can swap in a deterministic judge mock. Production serves compiled assets over HTTPS, forwards API and WebSocket traffic to NestJS, and runs the backend as a non-root user. I separated migrations and seeding from the API process so startup depends on a healthy database and a successful schema and data setup.
>
> I separated the Judge0 deployment from the app's lifecycle and added two different checks. The host compatibility check catches kernel configuration problems. The readiness check submits a known program, polls the worker result, and verifies the verdict and output. I also set up CI and worked on Prisma integration, GitHub sign-in, email verification at login, and persistent avatar storage.
>
> I can explain the failure modes we found, such as Docker-only names leaking into host commands, Nginx retaining a backend IP after a restart, and an OAuth callback returning to the wrong machine. The current limits are also clear. CI builds and tests the components, the mock exercises verdict handling, and the real release still needs a clean rehearsal on the evaluation VM.

## My contributions and the evidence

| Work | What I can defend | Git evidence |
| --- | --- | --- |
| Environment-specific deployment | I set up the repo and frontend skeletons and separated shared infrastructure from development and production overrides. Make gives teammates a consistent interface to Compose projects, environment files, and lifecycle commands. | `efadf4a`, `58d246d`, `afb0fed` |
| Nginx, TLS, and proxy behavior | I added the HTTPS gateway and the forwarded-IP check, then consolidated the edge so it proxies Vite in dev and serves the built SPA in prod. I fixed the production upstream lookup after container IP changes. | `197bf28`, `3cc1ffd` (PR #4), `64420fc`, `1ac6fe2` |
| Prisma and database lifecycle | I integrated Prisma, troubleshot generation versus migration, changed readiness to test the interface the backend needs, and added local database commands and containerized reset. | `990845c`, `24a9ad4` (PR #7), `6c7b7d0`, `802b955`, `e4cbd61`, `08c4c0a`, `f39c7b0` |
| Developer setup and dependency volumes | I added a dev Adminer instance, Make targets for working on and cleaning the stack, and `make init-env`. I made Compose renew anonymous dependency volumes so a rebuilt image can supply new dependencies after a lockfile change. | `c6c05e5`, `96f0918`, `e939313`, `5cb8b12`, `9e666b9` |
| Judge0 operations | I separated app and judge Compose lifecycles, added a cgroup compatibility check, and implemented the mock and worker readiness probe. The team supplied the original Judge0 service and application adapter. | `06b76f7`, `6c99f62`, `ff18a87`. See `f321cdb` and PRs #45 and #48 for team work. |
| Startup fixtures and writable storage | I unified language, challenge, and optional account seeding through Prisma. I added avatar uploads and wired persistent directories so the non-root API and migration job can write their files. | `016bae7`, `73d9cfb`, `46ef5cf` |
| CI and engineering workflow | I introduced GitHub Actions, iterated on CI environment handling, repaired stale backend tests, and documented the contribution and logging workflow. | `da8c65d` (PR #19), `c78836a`, `be7ec90`, `8b66385` |
| Backend boundaries | I introduced the Pino setup and initial WebSocket transport, switched Better Auth to the injected Prisma client, worked on GitHub and Brevo OTP, and fixed the public auth URL in production. | `9a9174b` (PR #11), `f5f88a1` (PR #21), `56d014b`, `abcfab9`, `02760fa`, `a267fc5`, `1c3f37e`, `7acc0cd` |

The pending [Makefile change](Makefile#L69) is a separate example I can demonstrate. It builds the host database URL using the published port, makes migrations use the installed backend CLI, and gives client generation a placeholder URL. I can show the staged diff with `git diff --cached -- Makefile backend/package.json`. The lockfile resolves Prisma **7.10.1**. A Prisma 8 update banner can appear while the local CLI continues running 7.10.1.

## Production topology

```mermaid
flowchart LR
    Browser["Browser · React SPA"]
    GitHub["GitHub OAuth"]
    Brevo["Brevo email API"]
    Edge["Nginx · TLS and static assets"]
    Api["NestJS · REST, Better Auth, Socket.IO"]
    AppDb[("App PostgreSQL")]
    Files[("Avatar and challenge files")]
    Migrate["One-shot migration and seed"]
    Judge["Judge0 API"]
    Worker["Judge0 workers"]
    Queue[("Judge0 Redis")]
    JudgeDb[("Judge0 PostgreSQL")]

    Browser -->|HTTPS and WSS| Edge
    Browser <-->|Authorization redirect| GitHub
    Edge -->|API and WebSocket proxy| Api
    Api -->|Prisma and pg| AppDb
    Api -->|Read and write| Files
    Api -->|Token exchange| GitHub
    Api -->|OTP delivery| Brevo
    Migrate -->|Apply schema and seed| AppDb
    Migrate -->|Seed challenge files| Files
    Api -->|Judge HTTP contract| Judge
    Judge --> Queue
    Judge --> JudgeDb
    Worker --> Queue
    Worker --> JudgeDb
```

The browser uses relative `/api` and `/socket.io` URLs. Nginx is the public application entry point in production. NestJS is a **modular monolith** with an HTTP and Socket.IO interface. PostgreSQL holds the application's durable relational state. The Judge0 API and workers run separately and own their database and Redis queue. The application sends work through the Judge0 HTTP API. Its WebSocket fan-out and presence use the Nest process.

The application containers share a project-scoped bridge network. The backend also joins the external `judge_net` bridge and reaches the Judge0 server through its `judge0` alias. Judge0's storage services use the judge project network. The bundled Judge0 API publishes a loopback port for host diagnostics. Its server and worker containers run privileged, so the separate project helps with lifecycle and reachability while kernel isolation still depends on the machine running them. [App Compose](docker-compose.base.yml) · [Judge0 Compose](judge0/docker-compose.yml)

### Execution modes and address spaces

| Mode | Browser and traffic path | Database and judge |
| --- | --- | --- |
| Containerized dev | Default `http://localhost:5173` hits Nginx, which proxies to Vite. Vite serves HMR and forwards `/api` and `/socket.io` to `backend:3000`. | Postgres uses `postgres:5432` from containers and a published port from the host. The backend talks to the bundled or configured Judge0. |
| Containerized dev with mock | Same browser path. The extra Compose override redirects the backend to `judge-mock:2358` and adds a mock health dependency. | The Python mock returns selected verdicts and output without executing submitted code. `make judge-mock-status` can change the active verdict without a rebuild. |
| Production | Nginx redirects HTTP to HTTPS, serves the Vite build with SPA fallback, proxies `/api/`, and upgrades `/socket.io/` over HTTP/1.1. | App PostgreSQL and NestJS stay internal. The Judge0 worker can be bundled or reached through a configured endpoint with `JUDGE0_LOCAL=0`. |
| Host development | Vite runs on the host, with `BACKEND_URL` pointing at the host NestJS process. In SSH development the browser machine can forward the frontend and auth callback ports. | Host Prisma uses `localhost` and the Compose-published Postgres port. A host-run backend also needs a judge endpoint it can resolve if exercising code execution. |

Development bind mounts make edits visible immediately. The anonymous `/app/node_modules` mounts keep the image's Linux dependencies separate from the source mount. `docker compose up -V` refreshes those anonymous volumes as images change. PostgreSQL uses the named `pgdata` volume, scoped by the Compose project. The Judge0 project has its own named database volume. [Development overrides](docker-compose.dev.yml) · [Mock override](docker-compose.dev-mock.yml) · [Vite proxy](frontend/vite.config.ts) · [Makefile](Makefile#L120)

### Builds, ingress, and trust

- The backend Dockerfile has a Node 24 dev target, a build target with the Prisma CLI and Nest compiler, and a production target with production npm dependencies and compiled `dist`. The production process runs as `node`. Compose uses the build image for the migration job. The production gateway builds the frontend in a Node 22 stage and copies the result into an Nginx image. CI currently uses Node 24 for both packages, so Node-version parity is a release improvement. [Backend Dockerfile](backend/Dockerfile) · [Gateway Dockerfile](infra/nginx/Dockerfile) · [CI](.github/workflows/ci.yml)
- In production, Nginx uses Docker DNS at `127.0.0.11`, a variable upstream, and `valid=5s`. Recreating the backend can assign a different IP. DNS re-resolution allows new requests to find the new service address after cache expiry. Requests in flight and existing WebSocket connections can still fail during the restart. [Production Nginx](infra/nginx/prod.conf)
- Nginx forwards client and scheme headers. Nest trusts one proxy hop and exposes `/api/whoami` for checking the effective IP and HTTPS detection. This assumes requests enter through the expected gateway. If another proxy is added, I would review the trusted proxy configuration and how each layer overwrites or appends forwarded headers. [Nest bootstrap](backend/src/main.ts) · [Proxy smoke test](backend/test/app.e2e-spec.ts)
- Production Compose derives both `BETTER_AUTH_URL` and `FRONTEND_URL` from `PROD_PUBLIC_URL`. The built-in certificate covers `localhost` and `127.0.0.1`. A VM hostname needs a matching certificate trusted by the browser. A custom published HTTPS port also needs a check of the HTTP redirect, which currently constructs its target without explicitly adding the published port. [Production overrides](docker-compose.prod.yml) · [TLS build](infra/nginx/Dockerfile)

## Startup, schema, and persistent state

```mermaid
flowchart LR
    Pg["Postgres TCP readiness"]
    Storage["One-shot bind mount ownership"]
    Seed["Prisma migrate deploy and seed"]
    Nest["Nest starts and queries app DB"]
    Edge["Production gateway"]
    Pg --> Seed
    Storage --> Seed
    Pg --> Nest
    Seed -->|Successful exit| Nest
    Nest -->|Healthy| Edge
```

1. **Postgres readiness.** Compose checks `pg_isready` over TCP. The image can run a temporary socket-only PostgreSQL server during database initialization. The TCP probe avoids starting dependents during that phase. The API later proves it can run a Prisma query against the actual application schema through `/api/health`, which calls `User.count()`.
2. **Storage ownership.** `backend-storage-init` runs a narrowly scoped `chown` with networking disabled. The migration job and production API can run under the `node` user with their expected writable mounts. Avatar directories default to a path per app Compose project. Challenge files use the same default host path across dev and prod, which matters if both share a machine.
3. **Migration and seed.** Compose waits for the database to be healthy and the storage job to succeed. `backend-migrate` executes `prisma migrate deploy && npm run seed` and exits. Nest starts after a successful exit. The seed loads languages, bundled challenge JSON, and configured demo users in that order. Existing challenge slugs and user emails are preserved. User seeding uses database transactions and a transaction-scoped advisory lock. Optional showcase history created by the seed is fixture data.
4. **Independent build and operation.** `prisma generate` generates the client from the schema. With our strict Prisma config it needs a `DATABASE_URL` value even for a build, so the image uses a placeholder. `migrate dev` is the developer workflow that can create migration files and use a shadow database. `migrate deploy` applies committed migrations on the target database. `migrate-reset` is for disposable development data. A schema rollback needs a compatible migration or restore even after reverting the application image.

[Compose startup graph](docker-compose.base.yml) · [Health service](backend/src/health/health.service.ts) · [Prisma config](backend/prisma.config.ts) · [Seed entry point](backend/prisma/seed.ts) · [Challenge seed](backend/prisma/seed-problems.ts) · [User seed](backend/prisma/seed-users.ts)

| State | Owner and persistence |
| --- | --- |
| Identity, sessions, profile, catalog metadata, submissions, rooms, friendships, chat, and notifications | App PostgreSQL and the Prisma schema. Foreign keys, uniqueness constraints, and transaction boundaries enforce the durable relationships. |
| Challenge Markdown and test input/output | Backend-owned files under the problem bind mount with paths stored in PostgreSQL. The migrator and API mount the same data. A catalog detail response exposes visible test bodies and the hidden-case count. Authoritative judging reads all cases server-side. |
| Uploaded avatars | The API uses Sharp to validate and normalize the image to WebP, writes a unique file, then replaces the database pointer under a user row lock. It attempts file cleanup if the database write fails. |
| Judge tasks and verdict data | Judge0 uses its own database and Redis to coordinate execution. The app stores its user-facing verdict and status in the application database. |
| Connected sockets and presence | The Nest process tracks live connections. The client recovers durable facts through HTTP after reconnect. |

PostgreSQL and the file system commit independently. For example, writing a new file and then failing before the database commit can leave an orphan despite in-process cleanup. A practical restore drill needs the app database and its avatar and problem files restored to a compatible point. I would test that with a restored challenge, a private test case, and a profile avatar. [Data model](backend/prisma/schema.prisma) · [Problem persistence](backend/src/problem/create-problem.ts) · [Avatar persistence](backend/src/users/avatar.service.ts)

## Application request paths

### Browser and NestJS

React Router handles the SPA routes and uses Better Auth session state for navigation. Monaco provides the code editor, and the challenge UI uses the API for catalog search, tags, sort order, and pagination. NestJS controllers validate DTOs, reject unexpected fields, and use feature services to enforce resource access. Better Auth is the default route guard with explicit public and optional-session routes. The app throttles by user or IP, and interactive code runs have a stricter limit. Swagger is enabled outside production. [Routes](frontend/src/features/routes/AppRoutes.tsx) · [Editor](frontend/src/features/challenges/components/ChallengeEditor.tsx) · [Nest app](backend/src/app.module.ts) · [Throttle guard](backend/src/common/user-throttler.guard.ts)

### Identity, OAuth, and email OTP

The Nest auth module injects the app's `PrismaService` into Better Auth. This shares the app database access lifecycle. Better Auth maps an authenticated user, account, and session to PostgreSQL and establishes a browser session with cookies. The GitHub flow has two distinct public URLs to reason about.

| Value | What it does |
| --- | --- |
| `FRONTEND_URL` | Configures the trusted browser origin, REST and socket CORS configuration, and the frontend destination for email verification at login. |
| `BETTER_AUTH_URL` | Gives the public auth base used to construct the provider redirect URI ending in `/api/auth/callback/github`. GitHub must be configured for this URI. |
| Client `callbackURL` | Gives Better Auth the browser destination after provider processing. The button builds it from the browser's current origin and `/dashboard`. |

For the VM bug, the browser supplied an IP origin while backend defaults were set to localhost. I verified that default auth rejected the IP, and that trusting the IP alone still produced a GitHub redirect URI pointing to localhost. With both variables aligned to the reachable gateway URL, the generated redirect used the VM origin. An SSH tunnel is another dev option because it lets the browser retain the default localhost origin and reach the callback port. [Auth setup](backend/src/auth.ts) · [GitHub button](frontend/src/features/auth/components/GitHubSignInButton.tsx) · [Auth contract](backend/AUTH_API.md)

The email OTP plugin intercepts completed first-factor sign-ins, removes the provisional session, and creates a short-lived challenge in the database linked to a signed cookie. It HMACs the code with the server secret and challenge context. Updates use a compare-and-swap on the stored challenge data, and verification consumes the challenge transactionally before issuing the completed session. Brevo delivery happens outside the database transaction, which gives email delivery its own failure mode. The bypass requires both development mode and `DEV_SKIP_OTP=1`. [OTP plugin](backend/src/auth/email-two-factor.ts) · [Brevo gateway](backend/src/auth/brevo.ts)

### Realtime delivery and the Arena

Socket.IO authenticates the handshake using the Better Auth cookie. The gateway joins authenticated sockets to `user:<id>` for private notifications, chat, and submission verdicts. Room subscription verifies membership before joining `room:<id>`. The browser uses a single managed Socket.IO client with WebSocket transport, so upgrade handling is a functional requirement at the gateway.

Chat persists before emitting. Reconnect fetches persisted history and merges by message ID. This covers a missed event and deduplicates an event plus fetch for the same message. If an acknowledgement is lost after commit, resending the original chat action can create a second message because the send path has no client idempotency key. Presence is first and last socket on this instance. Sharing it across replicas would need a shared Socket.IO adapter and a consistent definition of online status. [Events gateway](backend/src/events/events.gateway.ts) · [Realtime service](backend/src/realtime/realtime.service.ts) · [Chat client](frontend/src/features/chat/hooks/useFriendChat.ts)

On the backend, room creation and joining use transactions with user and room row locks where required. Joining rechecks the waiting state and capacity under lock so two concurrent contenders cannot both take the last seat. The host-start path requires at least two members and stores start and deadline timestamps. The backend also has invitations, end and forfeiture paths, and a timer that conditionally closes expired rooms. The `develop` browser still has placeholder Arena actions, and the current submission write does not attach a room or determine an Arena winner. A complete remote match still needs lobby integration and authoritative scoring and recovery. [Room service](backend/src/room/room.service.ts) · [Room timer](backend/src/room/room-timer.service.ts) · [Arena UI](frontend/src/features/dashboard/components/ArenaMatchCard.tsx)

### Code execution and verdicts

```mermaid
sequenceDiagram
    participant B as Browser
    participant A as NestJS API
    participant P as App PostgreSQL
    participant J as Judge0 API and worker
    B->>A: POST /api/submission
    A->>P: Insert pending submission
    A-->>B: Return submission ID
    loop Until the first failing case or the end
        A->>J: Execute code with one test input
        J-->>A: Status and output
        Note over A: Compare normalized output with expected output
    end
    A->>P: Persist terminal status and detail
    A-->>B: Send submission:updated to user's sockets
    B->>A: Read status after subscribing or through polling
```

`/api/run` is interactive execution with user-supplied input. `/api/submission` validates the challenge and the supported language then asynchronously tests the source against the backend's cases. The adapter maps app language records to Judge0 IDs and sends code and standard input via the Judge API with execution limits and Base64 encoding. It maps judge statuses and the submission service compares normalized output. Details returned to the client for hidden cases are limited, while server logging still needs care around test data and execution output.

The app returns the submission ID before judging finishes. The work runs in the API process, which calls Judge0 with `wait=true` for each test. After subscribing for the verdict, the frontend reads the row immediately to cover a fast event arriving before the listener. If the socket is already disconnected, the client polls the status. A socket lost mid-wait can leave the UI waiting until its timeout. An API restart after insertion can leave the row pending. The next durability step is a persisted work claim with bounded retries and idempotent terminal writes. The judge worker queue alone cannot recover the app's suite execution. Rejecting an empty test suite is also necessary because the current loop starts with an accepted verdict. [Submission service](backend/src/submission/submission.service.ts) · [Judge adapter](backend/src/judge/judge.service.ts) · [Execution hook](frontend/src/features/challenges/hooks/useChallengeExecution.ts)

## How I verify the system

| Check | What I expect to learn |
| --- | --- |
| GitHub Actions on pushes and PRs to `main` and `develop` | Separate backend and frontend jobs install the lockfiles, run lint and builds, and generate the backend client and run unit tests. Compose validation checks dev and prod configuration. The workflow has no image publishing or deployment stage in this checkout. |
| `make cgroup-check` | Check Docker's cgroup version and memory-controller support for the bundled Judge0 version. This is a host capability check. This host reported cgroup v1 without the memory controller and failed it. |
| `make prod-ready` | From a disposable backend image, submit a known JavaScript program using `wait=false`, poll by token, and require an accepted status plus expected stdout. The probe caps each request and the total wait, retries transient failures, and reports a rejected token early. |
| A real submission through the browser | Validate the gateway, auth, seed data, application test loop, Judge0's `wait=true` path, persistence, and delivery together. A successful asynchronous probe can coexist with disabled `wait=true` on the judge. |
| A clean checkout and second browser on the evaluation origin | Catch hidden dependence on existing volumes, host ports, local secrets, a localhost-only certificate, or the wrong callback. Observe chat and verdict recovery with network interruptions and verify data after a restart. |

The current local evidence is 19 passing backend unit tests, three passing Supertest smoke cases with test auth settings and stubbed Prisma, both package builds, lint with warnings, and quiet validation of dev, dev-mock, prod, and Judge0 Compose configurations. The staged host Prisma change also applied all 13 migrations to a disposable database on a nondefault port and generated the client without an `.env` file. These checks cover different failure modes. I would bring a dated result from the real evaluation VM before saying that the complete deployment has passed. [Workflow](.github/workflows/ci.yml) · [Smoke suite](backend/test/app.e2e-spec.ts) · [Judge host check](scripts/check-cgroup-v1.sh) · [Readiness probe](backend/src/judge/check-readiness.ts)

For a live pitch, I would show the production Compose service states including the successful migration job, then open `/api/health` and `/api/whoami` through the public gateway. Next I would trigger a real challenge submission and inspect the UI verdict and network event with DevTools. If time allows, I would demonstrate the existing reconnect behavior with chat and explain how I would test restart recovery for a pending verdict.

## Questions I should be able to answer at a whiteboard

**Why do you distinguish a running container, a reachable service, and a functioning dependency?**

I would draw four points and tie each to a symptom. A running database can still be initializing. A TCP connection says it accepts connections. The Nest health query says the configured credentials and Prisma schema support an app query. A real accepted judge result adds evidence about the execution worker. This lets me narrow an incident without making every check wait on every downstream provider.

**What happens if the backend is recreated while a player is submitting?**

For new requests Nginx eventually refreshes the service IP. An open WebSocket still reconnects. If the verdict committed, the database row survives and the client can fetch it. If the API died after storing `pending` and before committing a verdict, I need to account for a stuck submission. To solve that I would add a lease or recoverable work record, a retry policy with a timeout, and a conditional completion write. I would verify it by stopping the API after insertion and checking that recovery produces one terminal result.

**How would you make a release reversible?**

I would record the exact app image versions, current migration state, and compatible volume backups before rollout. For schema changes that must allow rollback, I would first add compatible structures, deploy code that can tolerate both forms, migrate existing data, and remove old structures after the rollback window. I would test restoring the database with the matching file snapshot and distinguish app rollback from data recovery.

**Why keep PostgreSQL transaction locks out of the judge call?**

A Judge0 call can queue or time out. Holding a row lock for that duration would serialize unrelated progress and tie database availability to the worker. A room transition should check membership, state and deadlines in a short transaction. A later result should be applied in a separate conditional transaction so repeated completions and simultaneous qualifying submissions cannot publish two winners. This still needs to be built into Arena scoring.

**What breaks first if you add a second Nest replica?**

A socket connected to replica A can miss an event emitted on B. Presence, per-process throttling, background judging, and file access also need an explicit shared strategy. I would establish shared event fan-out and presence, externalize recoverable judge orchestration, and use shared storage or object storage before describing the application as horizontally scalable. I would measure queue delay and submission latency before choosing replica counts.

**If asked whether the code runner is securely isolated, what can you substantiate?**

The API passes code to Judge0 over HTTP and does not run submissions in the Nest process. Judge0 has a distinct runtime and network lifecycle, and the application config supplies per-run resource limits. The bundled worker is privileged on the same Docker host. For broader exposure I would use a dedicated execution host or VM and restrict the routes and traffic that can invoke it. I can explain those controls without promising containment beyond what we tested.

**A player says Submit is slow. How do you find where the time went?**

I would correlate the HTTP request ID, the persisted submission ID, and judge timings. The POST measures time to persist and acknowledge the request. Time from submission creation to a terminal verdict includes worker queueing, execution, test iteration, and any dependency errors. The judge's reported runtime is one part of that interval. I would instrument HTTP latency by route and status, time to verdict by outcome, the age of pending submissions, and the rate of socket reconnects. IDs belong in diagnostic logs, while metrics should use bounded labels.

**Why Compose here, and what would make you move beyond it?**

Compose gives our team a short, reproducible path from source to a working single-host graph with named dependencies and shared configuration. The current product has no measured need for multi-host scheduling. If the requirements become independent scaling, automated rollout across hosts, or high availability with failover, I would start with immutable images, health and readiness gates, and externalized state. Those are prerequisites regardless of which orchestrator we choose.

## What I would close before claiming release readiness

1. **Reproducible setup.** The Makefile expects `judge0.conf.example` while the tracked template uses `.exemple` and a populated runtime config is tracked. Fix and rehearse generation, align the configured judge token, and prove a real verdict through the app from the evaluation machine. Verify HTTPS, WSS, OAuth and OTP at the same public origin.
2. **Deployment security.** Replace populated tracked credentials with placeholders and rotate real exposed values. Make CI validate with `config --quiet`. Pino gives each request an `X-Request-Id` and redacts cookie and authorization headers, and its current URL and query serialization still needs callback-data redaction. Restrict catalog mutations and the temporary judge test route before public access. Review ingress logs too. [Logger](backend/src/logger.config.ts) · [Release checklist](EVAL_POINTS.md#release-cleanup)
3. **A real release gate.** Run migrations and seed against disposable PostgreSQL in CI. Add one browser-level integration smoke for auth, a persisted submission, and WebSockets. Keep mocked verdicts for deterministic checks and retain a real judge check on the evaluation host. Publish and deploy immutable image digests only once that pipeline actually exists.
4. **A clear evaluation story.** Finish and prove the two-player Arena, add signed-out Privacy and Terms routes, and update the README's team and module evidence. Rehearse from a clean clone of the exact grading commit. The checked-in module count and older evaluation notes are planning inputs and can lag the code. [Mandatory work](MODULE_COUNT.md#mandatory-work-before-either-target) · [Evaluation checklist](EVAL_POINTS.md)
