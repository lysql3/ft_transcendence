# ft_transcendence

## Description

ft_transcendence is a coding challenge platform with solo practice, profiles, friends, and chat. The Arena is in development and will host live coding contests for 2–8 players per room. The application uses NestJS, React, Tailwind CSS, PostgreSQL, and Docker Compose.

---

## Modules and evaluation

The 42 ft_transcendence v21.2 subject requires **14 validated points for 100%** and allows **5 more for 125%**. A major is worth 2 points and a minor 1.

| Milestone | Candidate total |
| --- | ---: |
| Frameworks, real-time features, user interaction, ORM, design system, and advanced search | 9 |
| Demo the existing GitHub sign-in (+1) and complete standard user management (+2) | 12 |
| Complete a live two-player Arena game in the shared 2–8-player room flow | 14 |
| Verify remote play and fair, synchronized play with three or more players | 18 |
| Show real match history, game statistics, progression, and leaderboard updates | 19 |

The [evaluation and release checklist](TEST.md) records current implementation evidence, acceptance demos, reserve modules, cleanup, documentation, and CI/CD. The competitive match flow is still in development.

---

## Technical stack and architecture

React, Vite, and Tailwind support the challenge editor and shared UI components. NestJS organizes the REST and Socket.IO features into modules. PostgreSQL stores accounts, problems, and results, and gives room joins transactional consistency. Prisma manages the schema and migrations. Nginx serves the production frontend and terminates HTTPS. The backend sends code to Judge0 over `judge_net` when using the bundled judge.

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

## Database schema

| Area | Models and relationships |
| --- | --- |
| Accounts | `User` has a string ID and unique email and username. `UserProfile` is keyed by the user ID and stores the bio and integer Elo. Better Auth manages `Session`, `Account`, and `Verification` records. |
| Challenges | `Problem` has an integer ID and unique slug. `TestCase` has a problem ID, input and output paths, and a flag for hidden cases. |
| Arena | `Room` links a problem, creator, and optional winner. It stores capacity, status, and timestamps. `RoomMember` links rooms and users with a composite key. |
| Execution | `Submission` links a user, problem, and language. Its room ID is nullable. The record stores source, verdict, and creation time. |
| Social | `Friendship` links two users. `Conversation` links a pair of users and owns `Message` records. `Notification` belongs to its recipient. |

The [Prisma schema](backend/prisma/schema.prisma) defines field types, keys, and deletion behavior. The [backend architecture](backend/BACKEND_DOCS.md) documents the current API.

## ⚙️ Environment Configuration

The project uses one environment template and one local environment file:

| File                                   | Purpose                                                                |
| -------------------------------------- | ---------------------------------------------------------------------- |
| [`.env.example`](.env.example) | Committed template for configurable variables. |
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

Uploaded avatars use persistent storage. Compose defaults to `./data/avatars/dev` and `./data/avatars/prod` when started through Make. Set `AVATAR_HOST_DIR` to choose a different host directory. [Image API and storage setup](backend/IMAGE_API.md#storage)

### Optional seed accounts

All three Compose modes apply database migrations and seed languages and ten coding challenges before starting the API. To create optional seed accounts, fill one or more of the ten slots in the root `.env`.

```dotenv
SEED_USER_1_NAME=
SEED_USER_1_EMAIL=
SEED_USER_1_PASSWORD=
```

A populated slot requires an email. The name defaults to the part of the email before `@`. Quote values containing spaces when running the backend directly on the host. Set a password of 8 to 128 characters when you need to sign in with the account. If you omit it, the seed generates an undisclosed password and gives the profile a sample rating and practice progress. Completely empty slots are skipped, and subsequent runs preserve existing accounts and passwords.

Use email addresses that can receive the sign-in code when Brevo is enabled. For password-only testing in the mock development stack, use `make dev-mock DEV_SKIP_OTP=1`.

---

## Instructions

Use Docker with Compose v2, Make, and OpenSSL for the containerized modes. Use Node.js 24 and npm for host-side development.

### Option A: Containerized Development (Docker Compose)

Start the stack with mock code execution and the development-only email OTP bypass when testing without Brevo.

```bash
make init-env
make dev-mock DEV_SKIP_OTP=1
```

Use the [Judge0 setup](#single-command-production-stack) before starting the regular development stack with real code execution. Configure Brevo for the full sign-in flow.

```bash
# Build and start the real-judge dev stack with live logs
make dev

# Or run in the background
make dev-d

# Check running containers
docker compose -p dev --env-file .env -f docker-compose.base.yml -f docker-compose.dev.yml ps

# View service logs
make logs-dev

# Stop dev containers
make down-dev
```

- **Frontend:** Visit `http://localhost:5173` (Nginx gateway to Vite)
- **Backend API:** Visit `http://localhost:3000/api/health`
- **Database:** Connect via `localhost:5432` (`user: transcendence`, `db: transcendence_dev`)
- **Adminer:** Visit `http://localhost:8080` and use `postgres` as the server with the development database credentials

---

### Option B: Containerized Production (Docker Compose)

The production stack runs compiled NestJS and serves the static frontend through Nginx. Follow the [production prerequisites](#single-command-production-stack) before starting it.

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
- **Proxy check:** Sign in, then visit `https://localhost:443/api/whoami` to inspect the trusted client IP, protocol, and secure flag

Set `PROD_PUBLIC_URL` in `.env` to the browser-facing HTTPS origin if you use a custom hostname or HTTPS port. For GitHub sign-in, open the OAuth app whose Client ID matches `GITHUB_CLIENT_ID` and add `https://localhost/api/auth/callback/github` under **Authorization callback URL**. For a custom origin, use that origin followed by `/api/auth/callback/github`. [GitHub OAuth app settings](https://github.com/settings/developers)

---

### Option C: Local Development (Bare Metal / Host Machine)

Install backend and frontend dependencies from their committed lockfiles.

```bash
npm --prefix backend ci --include=dev
npm --prefix frontend ci
make init-env
```

The host migration targets and `make host-backend` use the `POSTGRES_*` settings in `.env` to connect through `localhost` and the published database port. `make generate` uses the backend's installed Prisma CLI and can run without PostgreSQL. Set `DEV_SKIP_OTP=1` in `.env` if developing without Brevo.

```bash
make host-backend
```

`make host-backend` applies migrations and seeds the local database before starting the API. In a second terminal, run `npm --prefix frontend run dev` and open `http://localhost:5173`. Vite proxies the API and Socket.IO to the host backend on port 3000. For mock code execution, use the containerized mock development mode.

---

## 🧪 Testing & Quality Assurance

For manual checks in one or more browsers, use the [browser testing checklist](BROWSER_TESTING.md).

### Inspect the API in Swagger

1. Start the dev stack. For example, run `make dev-mock` to use the mock judge.
2. Open [Swagger UI](http://localhost:5173/api/docs). If you changed the dev port or hostname, open `/api/docs` on the same address you use for the app.
3. Choose **Application API** or **Authentication API** in the definition menu. Expand a route to see its parameters, request body, and responses.
4. Try **Application API** → **System** → `GET /api/health` → **Try it out** → **Execute**. The response should be `200` with `{"db":"ok"}`.
5. For a protected route, sign in to the app in the same browser profile on the same address. Then try `GET /api/users/me` in Swagger. The browser sends your session cookie. A `401` means you should check that you're signed in and using the same hostname and port for both tabs.

The OpenAPI JSON is at `/api/docs-json` for the application and `/api/docs-auth-json` for authentication. Swagger runs in development. The [Socket.IO events](backend/BACKEND_DOCS.md#socketio) are documented in the backend guide.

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
# Direct backend health check
curl -i http://localhost:3000/api/health
# Output: HTTP/1.1 200 OK -> {"db":"ok"}
```

#### Frontend & Proxy:

```bash
# Frontend HTML check
curl -i http://localhost:5173/

# Frontend proxy route to backend
curl -i http://localhost:5173/api/health
# Output: HTTP/1.1 200 OK -> {"db":"ok"}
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
| `make help`          | Show all available commands                           |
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

Open `http://localhost:5173` and sign in. If you changed `FRONTEND_DEV_PORT` in `.env`, use that port in the URL. Open **Even or Odd** in **Challenges** and paste the Python solution from the [browser testing checklist](BROWSER_TESTING.md#practice-challenges). With the default mock verdict, **Run code** passes the visible test when **Custom input** is blank, and **Submit** returns an accepted verdict.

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

The new verdict applies to subsequent requests immediately. Repeat **Run code** or **Submit** in the app. The mock keeps the live setting in memory and returns to its startup verdict after a restart.

Set the initial verdict and fallback stdout when starting the mock.

```bash
make dev-mock JUDGE0_MOCK_STATUS=accepted JUDGE0_MOCK_STDOUT='42'
```

| `JUDGE0_MOCK_STATUS` | Judge0 ID | Result in the app |
| -------------------- | --------- | ----------------- |
| `accepted` (default) | `3` | Expected output for each test, plus simulated timing and memory |
| `wrong_answer` | `4` | Wrong-answer verdict with configured stdout |
| `time_limit_exceeded` | `5` | Time-limit verdict with simulated timing and memory |
| `compilation_error` | `6` | Mock error in `compileOutput` |
| `runtime_error` | `11` | Mock error in `stderr` |
| `internal_error` | `13` | Internal-error verdict |

In accepted mode, **Submit** and **Run code** with visible tests get each test's expected output. The app still compares the output and saves the submission verdict in PostgreSQL. `JUDGE0_MOCK_STDOUT` sets the output for custom-input runs and simulated wrong answers. Its default is `Mock output`.

To check saved progress, submit a challenge your test user has yet to solve, then refresh **Profile**. The solved count increases by one and total XP increases by 100. Repeating the same challenge keeps those totals steady. [Browser testing checklist](BROWSER_TESTING.md)

### Stop or switch back

```bash
make down-dev JUDGE0_MOCK=1
```

Then run `make dev-d` to start dev with the configured real Judge0 again. To inspect the running mock stack, use `make logs-dev JUDGE0_MOCK=1`.

## Single-Command Production Stack

Run `make init-env` and configure the production origin, secrets, and Brevo settings in the root `.env`. For the bundled Judge0 worker, use a [compatible Docker host](#judge0-cgroups) and configure `judge0/judge0.conf` and `JUDGE0_AUTH_TOKEN` together. The generator target is `make judge-conf`. Its template filename needs the [tracked cleanup](TEST.md#release-cleanup) to work when starting without a local config.

```bash
make prod-d
```

That command starts or reuses the bundled Judge0 stack on `judge_net` and builds and starts the app. With `JUDGE0_LOCAL=0`, it creates the network and uses the configured external judge. The `backend-migrate` service applies migrations, then seeds languages, challenges, and configured accounts before the API starts. Seeded challenge statements and tests are stored under `./data/problems`, which is shared by the migration and backend containers. For attached logs, use `make prod`.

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

## Resources

- [Backend architecture](backend/BACKEND_DOCS.md) and [authentication contract](backend/AUTH_API.md)
- [Prisma commands](backend/PRISMA_COMMANDS.md) and [NestJS generators](backend/NEST_COMMANDS.md)
- [Evaluation and release checklist](TEST.md) and [backend test backlog](backend/TESTING_TODO.md)

AI assisted with the repository audit, evaluation plan, and documentation updates. The complete team account of AI use and individual contributions is tracked in the [documentation checklist](TEST.md#documentation-sync).
