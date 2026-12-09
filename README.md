# ft_transcendence

work in progress
A modern full-stack application built with **NestJS**, **React + Tailwind CSS (Vite)**, and **PostgreSQL**, managed by multi-stage Docker containerization and orchestrated via Docker Compose.

---

## Evaluation scorecard

This scorecard follows the assigned 42 `ft_transcendence` subject, **version 21.2**. A major module is worth 2 points and a minor module is worth 1. Evaluation requires **14 validated points**. Chapter VII allows up to 5 bonus points after the mandatory 14 are satisfied. Chapter IV awards points only for fully working modules demonstrated at evaluation.

### Baseline modules

| Module | Points | Repository evidence | Live demo and evidence to collect |
| --- | ---: | --- | --- |
| Frontend and backend frameworks (§ IV.1, p. 12) | 2 | React routes and NestJS modules are implemented. [React routes](frontend/src/features/routes/AppRoutes.tsx), [NestJS app module](backend/src/app.module.ts) | Open a React page that reads data from the NestJS API. Show the frontend routing and backend module/controller that serve it. |
| ORM (§ IV.1, p. 12) | 1 | **Prisma explicitly qualifies.** The backend uses Prisma with PostgreSQL. [Schema](backend/prisma/schema.prisma), [migrations](backend/prisma/migrations), [Prisma service](backend/src/prisma/prisma.service.ts) | Apply migrations on a fresh database, update a profile through the app, and reload it. Show the Prisma model, relation, and query used. |
| Real-time features (§ IV.1, p. 12) | 2 | Socket session checks, private user channels, and submission events exist. Cross-client gameplay or social updates remain to be demonstrated. [Gateway](backend/src/events/events.gateway.ts), [submission events](backend/src/submission/submission.service.ts) | Show a change on one client updating another live, a reconnect restoring updates, and broadcasts reaching the intended recipients. |
| User interaction (§ IV.1, p. 12) | 2 | Profile reads exist. Friends and chat remain open. [Users API](backend/src/users/users.controller.ts) | From two accounts, view a profile, add and remove a friend, show the friends list, and exchange messages. |
| Standard user management and authentication (§ IV.3, p. 14) | 2 | Profile update APIs and an avatar component exist. Avatar upload, friends, and online status remain open. [Users API](backend/src/users/users.controller.ts), [avatar component](frontend/src/components/ui/Avatar.tsx) | Edit and display a profile, show the default avatar and upload a replacement, add a friend, and show that friend's online status changing. |
| Complete web-based game (§ IV.6, p. 16) | 2 | **A live 1v1 coding duel fits the criteria** if players compete against each other under clear rules and win/loss conditions. The editor and judge APIs exist. Match play and editor submission integration remain open. [Editor](frontend/src/features/challenges/components/ChallengeEditor.tsx), [submission API](backend/src/submission/submission.controller.ts) | Explain the rules and win/loss conditions. Start a live match with two players, submit real solutions, and show both players the same result. Demonstrate how the match ends on timeout and how ties are handled if the rules allow them. |
| Remote players (§ IV.6, p. 16) | 2 | Room and match models exist. Remote match synchronization and reconnect remain open. [Prisma schema](backend/prisma/schema.prisma), [gateway](backend/src/events/events.gateway.ts) | Play the same match on two separate computers. Introduce latency or a brief network interruption, reconnect, and verify that both players recover the same match state and result. |
| Custom submission judging and isolated execution (§ IV.10, p. 20) | 2 | **Conditional major claim.** Team code loads private tests, orchestrates execution, compares output, and persists verdicts. Judge0 provides execution isolation. [Submission service](backend/src/submission/submission.service.ts), [Judge0 adapter](backend/src/judge/judge.service.ts), [Judge0 Compose](judge0/docker-compose.yml) | Show correct, wrong-answer, and timed-out submissions, persisted results, hidden-test protection, and enforced execution limits. Walk through the work owned by the team and explain its technical depth. |

**Custom module justification.** Judging gives both players the same scoring rules and keeps private test cases on the server. The technical challenge is coordinating isolated runs across private inputs, comparing outputs, and storing a trustworthy verdict. Section IV.10 requires substantial project-specific work and a README justification for major credit. The subject leaves the choice of execution engine open. The team must demonstrate why its own implementation merits two points, and the total below keeps those points conditional.

### Stretch modules and alternatives

| Module | Points | Repository evidence | Live demo and evidence to collect |
| --- | ---: | --- | --- |
| OAuth 2.0 (§ IV.3, p. 14) | 1 | Backend configures GitHub, while the frontend sign-in button calls Google. [Auth setup](backend/src/auth.ts), [sign-in button](frontend/src/features/auth/components/GoogleSignInButton.tsx) | Complete the same provider's redirect and callback from the app. Show first login, returning login, and the resulting session. |
| Complete 2FA (§ IV.3, p. 14) | 1 | The assigned subject leaves the factor method unspecified. The proposed email OTP flow is unverified. [Auth setup](backend/src/auth.ts) | Enroll a user and show that password-only login remains incomplete until the second factor passes. Show invalid or expired codes being refused and demonstrate how the user manages 2FA. |
| AI opponent (§ IV.4, p. 15) | 2 | Planned. Depends on a functional game. | Play matches against the opponent. Show competent, imperfect play with occasional wins, demonstrate its use of game customizations if implemented, and explain its decisions. |
| Game statistics and match history (§ IV.3, p. 14) | 1 | History and leaderboard APIs exist. A functional game, visible stats, achievements, and progression remain to be demonstrated. [Users API](backend/src/users/users.controller.ts) | Finish a match, then show wins/losses and rank, dated history with the opponent and result, achievements and progression, and the leaderboard change. |
| Advanced chat (§ IV.6, p. 17) | 1 | Planned. Requires basic chat and a functional game for invites and game notifications. | Block a sender, send and accept a playable invite, receive a game or tournament notification in chat, open a profile from chat, reload history, and show typing indicators and read receipts. |
| CRUD notifications (§ IV.1, p. 12) | 1 | Planned. The current submission event covers a single workflow. [Submission service](backend/src/submission/submission.service.ts) | Show the intended users receiving notifications for creation, update, and deletion across the app's applicable actions. |
| User activity analytics and insights (§ IV.3, p. 14) | 1 | Planned. This is the minor user-activity module. | Generate real user activity and show the dashboard reflecting it, with insights such as match activity, rating progression, and submission accuracy. |
| ELK log management (§ IV.7, pp. 18–19) | 2 | Structured application logging exists. The ELK stack is planned. [Logging config](backend/src/logger.config.ts) | Generate a log, trace Logstash ingestion and Elasticsearch indexing, find it in Kibana, and show retention, archiving, and secured access to the components. |
| Prometheus and Grafana monitoring (§ IV.7, p. 19) | 2 | **Explicitly eligible as a major module.** The app has a health endpoint. The monitoring stack remains open. [Health controller](backend/src/health/health.controller.ts) | Show Prometheus collecting metrics through configured exporters and integrations, a custom Grafana dashboard reacting to real traffic, an alert rule firing and resolving, and secured Grafana access. |
| Custom design system (§ IV.1, p. 12) | 1 | Optional alternative. Shared components and theme tokens exist. [UI components](frontend/src/components/ui), [theme tokens](frontend/src/index.css) | Show at least 10 distinct reusable components in the app and demonstrate the shared palette, typography, and icons. |

### Point scenarios

| Scenario | Points | Difference from the 14-point minimum |
| --- | ---: | ---: |
| Current repository evidence for complete modules (frameworks and Prisma, pending live validation) | 3 | −11 |
| Completed baseline with the duel and remote play, excluding the custom judge | 13 | −1 |
| Completed baseline with the duel, remote play, and approved custom judge | 15 | +1 |
| Completed baseline with the duel and remote play, excluding the custom judge, plus one validated minor such as OAuth or the design system | 14 | 0 |
| Completed baseline with the duel and remote play, excluding the custom judge, plus validated Prometheus/Grafana monitoring | 15 | +1 |
| Completed non-game baseline, excluding the duel, remote play, and custom judge, with real-time demonstrated through social features | 9 | −5 |
| Completed baseline with the custom judge, plus the planned OAuth, 2FA, and AI opponent | 19 | +5 (bonus cap) |
| Same stretch plan, excluding the custom judge | 17 | +3 |
| Same stretch plan, excluding both the custom judge and 2FA | 16 | +2 |

Scenarios assume the named modules pass their live demos. If the duel and remote play are excluded, an approved custom judge or completed monitoring adds 2 points to the 9-point scenario. Both together bring it to 13. The AI opponent and game statistics require a functional game. Advanced chat requires a functional game for its invite and game-notification requirements. The five other modules in the tiered plan (game statistics, advanced chat, CRUD notifications, user activity analytics, and ELK) offer up to 6 additional candidate points. The evaluated total remains capped at 19.

The release must also satisfy Chapters III and VI, including single-command container startup, HTTPS for external backend connections, concurrent use, a clean JavaScript console in stable Chrome, accessible project-specific privacy and terms pages, and the required README sections. These are mandatory evaluation checks.

---

## 🏗️ Architecture & Services Overview

The application is structured into modular microservices communicating across an isolated Docker network (`ft_tra_networks`):

```
                     ┌────────────────────────────────────────┐
                     │          ft_tra_networks               │
                     │                                        │
┌────────────────┐   │   ┌────────────────────────────────┐   │
│  User Browser  │───┼──>│ frontend-nginx (infra/nginx)  │   │
└────────────────┘   │   │ Dev -> Vite | Prod -> static  │   │
                     │   └──────────────┬─────────────────┘   │
                     │                  │ /api proxy          │
                     │                  ▼                     │
                     │   ┌────────────────────────────────┐   │   ┌───────────────┐
                     │   │ backend (NestJS)               │───┼──>│ postgres (16) │
                     │   │  Port 3000 (Global prefix /api)│   │   │  Port 5432    │
                     │   └────────────────────────────────┘   │   └───────────────┘
                     └────────────────────────────────────────┘
```

### 1. `postgres` (Database Service)

- **Role:** Relational database storing persistent application data.
- **Image:** `postgres:16-alpine`.
- **Healthcheck:** Evaluates `pg_isready -U $POSTGRES_USER -d $POSTGRES_DB` to guarantee readiness before dependent services launch.
- **Storage:** Persisted on named Docker volume `pgdata`.
- **Stages:**
  - `dev`: Configured with verbose query logging (`log_statement=all`) and host port mapping (`5432:5432`).
  - `prod`: Hardened configuration, internal to Docker network (not exposed to host).

### 2. `backend` (NestJS API Service)

- **Role:** REST API, business logic, health checks, authentication, and database access.
- **Runtime:** Node.js 24 Alpine, NestJS 12.
- **Routing:** All routes are registered under global prefix `/api` (e.g., `/api`, `/api/health`).
- **Features:** Global validation pipe with DTO whitelisting, CORS enabled.
- **Stages:**
  - `dev`: Watch mode (`npm run start:dev`), bind-mounted `./backend:/app` for instantaneous TypeScript reloads.
  - `build`: Compiles TypeScript with `npm run build` producing `/app/dist`.
  - `prod`: Hardened runtime containing only production dependencies (`npm ci --omit=dev`), runs compiled `node dist/main.js` under the non-root `node` user.

### 3. Frontend and Nginx Gateway

- **Frontend:** React 19, Tailwind CSS v4, and Vite 8. In development, the Vite service runs on internal port `5173` with `./frontend:/app` mounted for hot reload; Vite proxies `/api` to the backend.
- **Gateway:** The single `frontend-nginx` service uses configs and its production Dockerfile from `infra/nginx`. In development it proxies browser requests to Vite. In production its image builds the frontend assets, serves them over HTTPS, supports SPA routing, and proxies `/api/` and `/socket.io/` to the backend.

---

## ⚙️ Environment Configuration

The project uses one environment template and one local environment file:

| File                                   | Purpose                                                                |
| -------------------------------------- | ---------------------------------------------------------------------- |
| [`.env.example`](file:///.env.example) | Committed template listing all configurable variables.                 |
| `.env`                                 | Local copy used by Docker Compose and local commands; never commit it. |

### Key Environment Variables

```ini
NODE_ENV=development                       # 'development' or 'production'
POSTGRES_USER=transcendence                # Database superuser
POSTGRES_PASSWORD=devpassword              # Database password
POSTGRES_DB=transcendence_dev              # Database name
POSTGRES_PORT=5432                         # Host port for database (dev only)
PORT=3000                                  # Backend port
DATABASE_URL=postgresql://...              # Full connection string
BETTER_AUTH_SECRET=...                     # Long random secret; never commit
BETTER_AUTH_URL=http://localhost:3000     # Backend auth URL
FRONTEND_URL=http://localhost:5173        # Trusted frontend origin
FRONTEND_DEV_PORT=5173                     # Development Nginx gateway port
FRONTEND_PROD_PORT=443                     # Production Nginx HTTPS port
FRONTEND_HTTP_PORT=80                      # Production HTTP port
BACKEND_URL=http://backend:3000            # Backend target for Vite's development proxy
```

Create the local environment file and generate the Better Auth secret before
starting the backend:

```bash
cp .env.example .env
sed -i "s|^BETTER_AUTH_SECRET=.*|BETTER_AUTH_SECRET=$(openssl rand -base64 32)|" .env
```

Keep `.env` local. The secret signs sessions and changing it invalidates
existing sessions.

---

## 🚀 Running the Project

### Option A: Containerized Development (Docker Compose)

Best for testing the entire integrated stack with hot-reloading and healthchecks.

```bash
# Build and start dev stack (live logs attached)
make dev

# Or run in background (detached mode)
make dev-d

# Check running containers
docker compose --env-file .env -f docker-compose.base.yml -f docker-compose.dev.yml ps

# View service logs
make logs-dev

# Stop dev containers
make down-dev
```

- **Frontend:** Visit `http://localhost:5173` (Nginx gateway to Vite)
- **Backend API:** Visit `http://localhost:3000/api/health`
- **Database:** Connect via `localhost:5432` (`user: transcendence`, `db: transcendence_dev`)
- **Adminer:** Visit `http://localhost:8080` and use `postgres` as the server with the development database credentials

#### Optional development accounts

Add these settings to your local `.env`, then run `make dev-d`. Use two distinct email addresses and passwords of 8 to 128 characters.

```dotenv
DEV_SEED_USERS=1
DEV_SEED_USER_1_EMAIL=
DEV_SEED_USER_1_PASSWORD=
DEV_SEED_USER_2_EMAIL=
DEV_SEED_USER_2_PASSWORD=
```

The seed creates missing accounts and makes both users friends with each other and with `dev_mira`, `dev_leon`, and `dev_zara`. Existing accounts keep their passwords and sign-in methods. The demo users have different Elo ratings and synthetic challenge progress.

The two configured accounts can also sign in with GitHub first. The dev backend checks that GitHub verified the same email and that the password in `.env` matches the account's current password. Complete the usual sign-in OTP when it is enabled.

To sign in as the demo users, set `DEV_SEED_FAKE_PASSWORD` to a shared test password and use the username with `@ft-tra.example.test` as the email address. Run `make dev-d DEV_SKIP_OTP=1` for password-only testing with those placeholder addresses.

---

### Option B: Containerized Production (Docker Compose)

Tests optimized production builds (compiled NestJS, static frontend served by the infra Nginx gateway, closed DB ports).

```bash
# Build and start prod stack
make prod

# Or run detached
make prod-d

# View production logs
make logs-prod

# Stop prod containers
make down-prod
```

- **Application (Nginx):** Visit `https://localhost:443` (or configured `FRONTEND_PROD_PORT`); accept the self-signed certificate warning
- **API Endpoint:** Visit `https://localhost:443/api/health`
- **Proxy check:** Visit `https://localhost:443/api/whoami` to inspect the trusted client IP, protocol, and secure flag

Set `PROD_PUBLIC_URL` in `.env` to the browser-facing HTTPS origin if you use a custom hostname or HTTPS port. For GitHub sign-in, open the OAuth app whose Client ID matches `GITHUB_CLIENT_ID` and add `https://localhost/api/auth/callback/github` under **Authorization callback URL**. For a custom origin, use that origin followed by `/api/auth/callback/github`. Keep the existing development callback if the same OAuth app serves both stacks. [GitHub OAuth app settings](https://github.com/settings/developers)

---

### Option C: Local Development (Bare Metal / Host Machine)

Best for rapid code editing without Docker overhead.

#### 1. Start Database (Docker)

You can quickly run just PostgreSQL:

```bash
docker run --name ft_pg_local -e POSTGRES_USER=transcendence -e POSTGRES_PASSWORD=devpassword -e POSTGRES_DB=transcendence_dev -p 5432:5432 -d postgres:16-alpine
```

#### 2. Run Backend

```bash
cd backend
npm install
npm run start:dev
```

Backend will start on `http://localhost:3000` with watch mode enabled.

#### 3. Run Frontend

In a new terminal:

```bash
cd frontend
npm install
npm run dev
```

Frontend will start on `http://localhost:5173`. In containerized development,
Nginx forwards browser traffic to Vite, which proxies `/api` requests to the
backend. In bare-metal development, Vite is accessed directly and proxies `/api`
requests to `http://localhost:3000`.

---

## 🧪 Testing & Quality Assurance

### 1. Local Testing

```bash
# Backend unit tests (Vitest)
make test

# Backend e2e tests (Vitest + Supertest)
make test-e2e

# Linting (Oxlint on backend and frontend)
make lint

# Local compile verification (Nest build + Vite build)
make build-local
```

### 2. Testing Services in Containerized Dev Mode

Once `make dev-d` is running:

#### Backend Health & API:

```bash
# Direct backend check
curl -i http://localhost:3000/api
# Output: HTTP/1.1 200 OK -> Hello World!

curl -i http://localhost:3000/api/health
# Output: HTTP/1.1 200 OK -> {"status":"ok"}
```

#### Frontend & Proxy:

```bash
# Frontend HTML check
curl -i http://localhost:5173/

# Frontend proxy route to backend
curl -i http://localhost:5173/api/health
# Output: HTTP/1.1 200 OK -> {"status":"ok"}
```

#### Database Health:

```bash
docker exec -it $(docker ps -qf "name=postgres") pg_isready -U transcendence -d transcendence_dev
# Output: transcendence_dev:5432 - accepting connections
```

---

## 🧹 Cleanup Commands

```bash
# Stop all containers
make down

# Stop containers and destroy database volumes (clean slate)
make clean

# Full reset: stop containers, wipe volumes, remove built images
make fclean
```

---

## 🛠️ Makefile Command Cheatsheet

| Command              | Action                                                |
| -------------------- | ----------------------------------------------------- |
| `make` / `make help` | Show all available commands                           |
| `make dev`           | Build and start dev stack with live reload (attached) |
| `make dev-d`         | Start dev stack in background                         |
| `make dev-mock`      | Start dev stack in background with mock Judge0        |
| `make build-dev`     | Build dev images (`target: dev`)                      |
| `make down-dev`      | Stop dev containers                                   |
| `make logs-dev`      | Stream dev logs                                       |
| `make prod`          | Build and start production stack (attached)           |
| `make prod-d`        | Start production stack in background                  |
| `make build-prod`    | Build multi-stage prod images (`target: prod`)        |
| `make down-prod`     | Stop production containers                            |
| `make logs-prod`     | Stream production logs                                |
| `make clean`         | Stop containers and remove volumes (`pgdata`)         |
| `make fclean`        | `clean` + delete project Docker images                |
| `make test`          | Run backend unit tests locally                        |
| `make test-e2e`      | Run backend e2e tests locally                         |
| `make lint`          | Run linter on both backend and frontend               |
| `make build-local`   | Build both backend and frontend locally               |

---

## Mock Judge0 for Development

The Python mock lets you develop the Run and Submit flows using simulated Judge0 results. It accepts the app's usual submissions and treats the submitted source as data. The mock runs on the dev Docker network, and the dev backend connects to it automatically in mock mode.

### Start and verify

```bash
make dev-mock
```

Open `http://localhost:5173` to use the dev app. To verify mock mode through the API, send a JavaScript submission to the dev gateway. If you changed `FRONTEND_DEV_PORT` in `.env`, use that port in the URL.

```bash
curl --fail-with-body --silent --show-error http://localhost:5173/api/judge/test \
  -H 'Content-Type: application/json' \
  --data '{"sourceCode":"console.log(42);","languageId":63,"stdin":""}'
```

With the default settings, the backend returns this fixture.

```json
{
  "status": "accepted",
  "judgeStatusId": 3,
  "stdout": "Mock output",
  "stderr": null,
  "compileOutput": null,
  "time": "0.001",
  "memory": 1024
}
```

### Simulate verdicts and output

Run the command for the verdict you want.

```bash
make judge-mock-status JUDGE0_MOCK_STATUS=accepted
make judge-mock-status JUDGE0_MOCK_STATUS=wrong_answer
make judge-mock-status JUDGE0_MOCK_STATUS=time_limit_exceeded
make judge-mock-status JUDGE0_MOCK_STATUS=compilation_error
make judge-mock-status JUDGE0_MOCK_STATUS=runtime_error
make judge-mock-status JUDGE0_MOCK_STATUS=internal_error
```

The new verdict applies to subsequent requests immediately. Repeat the Run or Submit action in the app or rerun the API command above. The mock keeps the live setting in memory and returns to its startup verdict after a restart.

Set the initial verdict and simulated stdout when starting the mock.

```bash
make dev-mock JUDGE0_MOCK_STATUS=accepted JUDGE0_MOCK_STDOUT='42'
```

| `JUDGE0_MOCK_STATUS` | Judge0 ID | Result in the app |
| -------------------- | --------- | ----------------- |
| `accepted` (default) | `3` | Configured stdout, timing, and memory |
| `wrong_answer` | `4` | Wrong-answer verdict with configured stdout |
| `time_limit_exceeded` | `5` | Time-limit verdict with simulated timing and memory |
| `compilation_error` | `6` | Mock error in `compileOutput` |
| `runtime_error` | `11` | Mock error in `stderr` |
| `internal_error` | `13` | Internal-error verdict |

Every verdict uses the same response fields. Fields without a value are `null`. `JUDGE0_MOCK_STDOUT` supplies one stdout value for every request with an `accepted` or `wrong_answer` verdict. To test a full submission being accepted, choose a problem whose test cases all expect that stdout value. The app compares stdout against each test case after it receives an `accepted` verdict.

### Stop or switch back

```bash
make down-dev JUDGE0_MOCK=1
```

Then run `make dev-d` to start dev with the configured real Judge0 again. To inspect the running mock stack, use `make logs-dev JUDGE0_MOCK=1`.

## Single-Command Production Stack

On a clean clone, use the Makefile entry point:

```bash
make prod-d
```

This initializes `.env` and builds and starts the app. Dev and prod use the same Judge0 server on `judge_net`. Both reuse the running Judge0 stack or start it if needed. The app's migration service applies migrations and seeds the database before the backend starts. For attached logs, use `make prod`.

Run `make cgroup-check` to check whether the Docker host supports execution with the bundled worker. Run `make prod-ready` to test execution separately. It submits a small JavaScript program and waits up to 90 seconds for a worker to return an accepted verdict and the expected output. Inspect Judge0 with `docker compose -p judge0 -f judge0/docker-compose.yml logs server workers`.

The development defaults are not production secrets. Before deploying, replace database passwords, `BETTER_AUTH_SECRET`, GitHub credentials, Judge0 authentication, Redis, and Judge0 PostgreSQL values with deployment secrets.

### Judge0 Cgroups

The bundled Judge0 1.13.1 worker requires cgroup v1 with the memory controller available. Judge0 status 13 means `Internal Error`. If the worker logs report `Failed to create control group /sys/fs/cgroup/memory/box-…`, Isolate could not initialize the submission sandbox. Debian 13's stock kernel provides the memory controller only through cgroup v2, even when Docker reports cgroup v1.

On a kernel that supports the v1 memory controller, add `systemd.unified_cgroup_hierarchy=0` to the existing `GRUB_CMDLINE_LINUX` assignment in `/etc/default/grub`. Preserve the other boot arguments. With systemd 257 and a compatible kernel, also add `SYSTEMD_CGROUP_ENABLE_LEGACY_FORCE=1`.

```bash
sudoedit /etc/default/grub
sudo update-grub
sudo reboot
```

After reboot, check that Docker reports `1 true`.

```bash
docker info --format '{{.CgroupVersion}} {{.MemoryLimit}}'
```

To run submissions on a host such as stock Debian 13, use a Judge0 instance on a compatible host or VM. The upstream release recommends Ubuntu 22.04 in cgroup v1 mode. [Judge0 1.13.1 deployment requirements](https://github.com/judge0/judge0/releases/tag/v1.13.1)

Enable `ENABLE_WAIT_RESULT=true` on the external Judge0 instance for the app's submissions. Set `JUDGE0_URL` and `JUDGE0_AUTH_TOKEN` in `.env` for the instance reachable from the backend container. To test the external worker, run `make prod-ready JUDGE0_LOCAL=0`.

```bash
make dev-d JUDGE0_LOCAL=0
make prod-d JUDGE0_LOCAL=0
```
