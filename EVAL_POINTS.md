# Evaluation and release checklist

The Arena is one coding contest format for **2–8 players per room**. Two players are sufficient to start. Three or more must be able to compete simultaneously for the multiplayer module. The lobby is in progress and the competitive match flow is unfinished.

This audit uses the local `develop` checkout at `7acc0cd` and the locally available refs `origin/develop` at `d0afdf8` and `origin/feat/front-rooms` at `5baa2fe`. The 42 **ft_transcendence v21.2** subject uses **14 validated points for 100%** and **5 additional validated points for 125%**. Majors are worth 2 and minors 1. The figures below are candidates for live evaluation. The mandatory project requirements in Chapter III also apply.

## What we have

| Candidate module | Subject | Points | Current implementation | Evaluation check |
| --- | --- | ---: | --- | --- |
| Frontend and backend frameworks | IV.1 · Major | 2 | React, Vite, and NestJS. [Routes](frontend/src/features/routes/AppRoutes.tsx) · [Application module](backend/src/app.module.ts) | Open a React page backed by NestJS and show the request and persisted data. |
| Real-time features | IV.1 · Major | 2 | Authenticated Socket.IO, targeted chat and notifications, and chat history recovery on reconnect. [Gateway](backend/src/events/events.gateway.ts) · [Chat hook](frontend/src/features/chat/hooks/useFriendChat.ts) | Exchange messages between clients, disconnect one, and recover missed messages. Show delivery is scoped to the intended users. |
| User interaction | IV.1 · Major | 2 | Profiles, friend requests and removal, friends list, and direct chat. [Users](backend/src/users/users.controller.ts) · [Friends](backend/src/friends/friends.service.ts) | View another profile, add a friend, send a message, and remove the friend. |
| ORM | IV.1 · Minor | 1 | Prisma schema, migrations, and PostgreSQL queries. [Schema](backend/prisma/schema.prisma) | Apply migrations on a fresh database and show a profile edit surviving a reload. |
| Custom design system | IV.1 · Minor | 1 | Shared UI components and theme tokens. [Components](frontend/src/components/ui) · [Theme](frontend/src/index.css) | Show at least 10 reusable components and consistent styling across screens. |
| Advanced search | IV.1 · Minor | 1 | Challenge title search, tag filters, sorting, and server-side pagination. [Challenge table](frontend/src/features/challenges/components/ChallengeTable.tsx) · [Catalog queries](backend/src/problem/problem.service.ts) | Seed at least six demo challenges. Show search, filters, sorting, and a second page with suitable fixtures. |
| **Core candidate subtotal** | **3 majors + 3 minors** | **9** | | |
| GitHub OAuth 2.0 | IV.3 · Minor | 1 | Implemented. First-time signup and returning sign-in use the same GitHub OAuth flow. Signing in again with the same GitHub account opens the same app account. [Auth configuration](backend/src/auth.ts) · [GitHub button](frontend/src/features/auth/components/GitHubSignInButton.tsx) | Demo both cases on the evaluation deployment to validate the single module point. |
| Complete 2FA | IV.3 · Minor | 1 | Email OTP runs through Brevo for email and GitHub sign-in. [Auth flow](backend/AUTH_API.md#mandatory-email-two-factor-authentication) | Verify delivery, expiry, incorrect codes, resend limits, and session creation only after a valid code. Confirm the evaluation accepts the flow for this module. Reserve point. |

## What the Arena needs

| Area | What exists | Remaining work and acceptance check |
| --- | --- | --- |
| Lobby | Backend creates public or private rooms, lists public waiting rooms, and supports join by code, leave, host close, and host start. Join and start already use transaction locks. `origin/develop` adds participant mini-profiles. The unmerged frontend branch has creation, discovery, join, leave, close, and a friend list. [Room API](backend/src/room/room.controller.ts) · [Service](backend/src/room/room.service.ts) | Integrate the lobby branch, align room response shapes, wire host start and the transition to the editor, and support re-entering a room after reload or direct navigation. Verify 1 player cannot start, 2–8 can, a ninth cannot join, and only one request wins a race for the final seat. Friend invitations are a separate feature. |
| Rules and judging | A room has one assigned problem, server start and deadline timestamps, and a possible winner. Solo practice already judges submissions against server-side tests. The schema has an optional `Submission.roomId`. [Schema](backend/prisma/schema.prisma) · [Judging service](backend/src/submission/submission.service.ts) | Agree on the win rule, submission cutoff, ties, no-solve results, pending verdicts at the deadline, and disconnect/forfeit policy. Reuse the editor and judge for room submissions. Verify membership, active state, assigned problem, and deadline on the server. Give everyone the same problem, tests, limits, and deadline. |
| Match completion | The server can start a room and broadcast its timestamps. The current flow has no match completion job or route. [Room service](backend/src/room/room.service.ts) | Persist and broadcast one authoritative outcome when the rules say the match is over. Handle simultaneous qualifying verdicts, retry or restart, and the deadline with no solve. Release players to join another room after completion and show the persisted result on reload. |
| Live state and reconnect | Authenticated members can subscribe to room events. The lobby branch resubscribes but relies on navigation state and event updates. [Socket gateway](backend/src/events/events.gateway.ts) | Load a server snapshot on entry and reconnect, including roster, challenge, deadline, submission status, and result. Use the same timer and outcome across clients. Demonstrate on two separate computers, then with 3 and 8 simultaneous players. |
| History and progression | Finished-room history, analytics, and leaderboard endpoints are available. Profile and dashboard match cards still use sample results. [Users API](backend/src/users/users.controller.ts) · [Analytics](backend/src/analytics/analytics.service.ts) · [Profile](frontend/src/features/profile/pages/ProfilePage.tsx) | Connect both cards to real results. Show dated two-player history, opponents in larger rooms, wins, losses, other documented outcomes, rankings, progression, achievements, and leaderboard updates. |

## Route to 125%

The 9-point core subtotal covers the six § IV.1 modules. The existing GitHub OAuth module earns one point under § IV.3 when validated, bringing the total to 10.

| Milestone | Subject | Add | Total | Done when |
| --- | --- | ---: | ---: | --- |
| Core modules above | IV.1 | 9 | **9** | All six core modules pass their demos. |
| GitHub OAuth 2.0 (implemented) | IV.3 · Minor | 1 | **10** | The live demo passes with the deployment's GitHub callback and email OTP configured. [Authentication setup](backend/AUTH_API.md#active-endpoints) |
| Standard user management (complete) | IV.3 · Major | 2 | **12** | Demo profile editing, the default avatar, and an uploaded avatar that survives reload. Show a friend coming online and going offline when their last connected tab closes. |
| Complete web game | IV.6 · Major | 2 | **14 (100%)** | Two players start in one room, compete live under documented rules, and see the same persisted outcome. |
| Remote players | IV.6 · Major | 2 | **16** | Players on two computers play the same match and recover cleanly after a network interruption. |
| Multiplayer with 3+ players | IV.6 · Major | 2 | **18** | Three or more compete fairly with synchronized state. Also run the product's eight-player boundary demo. |
| Game statistics and match history | IV.3 · Minor | 1 | **19 (125%)** | Real finished matches drive history, statistics, achievements, progression, and leaderboard updates. |

The scorecard counts Standard User Management as complete on the assumption that the final frontend integrates both APIs. Settings sends the uploaded picture to `POST /api/users/me/avatar` and displays the image URL from the response. The friends list reads `online` from `GET /api/friends` and updates it from `friend:presence` events on the authenticated socket. Both flows passed local Chrome checks with the mock stack. [Image API](backend/IMAGE_API.md) · [Friends endpoint](backend/src/friends/friends.controller.ts) · [Presence event](backend/src/events/events.gateway.ts)

Use the same room lifecycle and rules for the 2-, 3-, and 8-player demos. If the stats minor slips or one other minor is rejected, a validated 2FA module can cover one point. User activity analytics is another 1-point option if the practice totals and streaks become an insights dashboard. Prometheus and Grafana is a 2-point option with exporters, custom dashboards, alerts, and secured access. Custom judging is a conditional 2-point claim under IV.10. It requires an evaluator to accept the team's private-test orchestration and verdict logic as a substantial custom module.

## Release cleanup

- [ ] **Mandatory legal pages.** Implement project-specific `/privacy` and `/terms` pages. The signup and footer links currently reach the 404 route. Verify both links for a signed-out user. [Routes](frontend/src/features/routes/AppRoutes.tsx) · [Landing page](frontend/src/pages/LandingPage.tsx)
- [ ] **Credential hygiene.** Replace populated secret fields in tracked templates with placeholders. Remove generated Judge0 configuration from version control once local generation is wired. Rotate any real credentials exposed in Git or CI logs and keep session/cookie files out of Git. Use environment-based origins, remove the hardcoded development host, and redact OAuth callback query values from application logs. [Environment template](.env.example) · [Judge0 config files](judge0) · [Auth configuration](backend/src/auth.ts) · [Logging](backend/src/logger.config.ts)
- [ ] **Restrict release APIs.** Protect challenge, test-case, and language mutations. Remove or restrict development judge endpoints. Migrate the challenge seeder to an authorized path and decide what a room code holder may read before joining. [Challenges](backend/src/problem/problem.controller.ts) · [Languages](backend/src/language/language.controller.ts) · [Judge](backend/src/judge/judge.controller.ts)
- [ ] **Fix catalog integrity and setup.** Replace the stale `_count.matches` reference with the current relation and test safe deletion. Reject judging against an empty test suite. Make production seed reproducibly with enough challenges for pagination and the Arena. [Catalog service](backend/src/problem/problem.service.ts) · [Seed script](scripts/seed-problems.sh) · [Production Compose](docker-compose.prod.yml)
- [ ] **Verify the production entry point.** Fix the Judge0 template filename, generate and sync local Judge0 credentials, and provision a compatible real worker or an external instance. Start on a clean host with the documented command and pass `make prod-ready`. Production currently seeds languages. [Makefile](Makefile) · [Production instructions](README.md#single-command-production-stack)
- [ ] **Remove demo placeholders and tidy the repo.** Replace fabricated player counts and recent match results. Review the unused `displayUsername` field and assets before removing them. Retain useful smoke scripts as documented tests or retire them. Review the empty root lockfile, scratch files, container-generated permissions, and current local deletions before committing. Resolve lint warnings in the files reported by CI. [Landing page](frontend/src/pages/LandingPage.tsx) · [Dashboard result](frontend/src/features/dashboard/components/RecentResultCard.tsx)
- [ ] **Run mandatory release checks.** Test simultaneous users, a responsive and keyboard-usable UI, frontend and backend validation, HTTPS and WSS through the production gateway, and a clean JavaScript console in stable Chrome. Verify that Git history reflects work by every team member.

## Documentation sync

| Where | What still needs to be written or verified |
| --- | --- |
| [Root README](README.md) | Put the required italicized 42 credit line first using confirmed logins. Add team roles and responsibilities, project management practices and tools, feature and module owners, individual contributions, and the complete AI-use disclosure. Update module status and evidence after demos. |
| [Backend API](backend/BACKEND_DOCS.md) and [auth contract](backend/AUTH_API.md) | Record the final room snapshot and event payloads, rules and finish behavior, room submission and results contracts, and authorized seed workflow as they land. |
| [Test backlog](backend/TESTING_TODO.md) | Keep current REST and Socket.IO tests aligned with the merged contracts. Record passing test coverage and 2-, 3-, and 8-player evaluation steps after running them. |
| [Setup and contribution guides](CONTRIBUTING.md) | Validate instructions from a clean checkout. Record the evaluation origin, configured prerequisites, agreed merge and release targets, required checks, deployment steps, and database-aware rollback. |

## CI/CD

| Stage | Today | Remaining task |
| --- | --- | --- |
| PR and push checks | GitHub Actions runs on `main` and `develop`. Backend has install, Prisma generation, lint, unit tests, and build. Frontend has install, lint, and build. Dev, dev-mock, and prod Compose use quiet validation with test settings. [Workflow](.github/workflows/ci.yml) | Require the agreed job names on protected branches. Update the existing CI checkout and setup actions to versions supported by the runner runtime. |
| Integration tests | The backend has a Supertest smoke suite with Prisma stubbed. The workflow has no test database or browser job. [Smoke suite](backend/test/app.e2e-spec.ts) | Add PostgreSQL, migrate and seed it, and use test-only Better Auth settings with mock email and Judge0. Exercise auth, catalog, room join/start, Socket.IO, reconnect, and concurrent match completion as those flows land. |
| Production smoke | Release candidates are tested in a disposable production-shaped stack with mock Judge0. The checks cover migrations and language seeding, HTTPS, frontend assets, health, a WebSocket upgrade, and the mock verdict. [Smoke script](scripts/smoke-release.sh) | Add a Chrome smoke test for signup, legal pages, and the Arena. Verify challenge fixtures and a real Judge0 verdict on a compatible host. |
| CD | A green `main` run builds and smoke-tests the three production images, publishes them to GHCR, and uploads their digests in `release.env`. The deployment script pulls that release, backs up data, runs migrations, and verifies HTTPS health. [Deployment guide](DEPLOYMENT.md) | Choose the Docker host and configure runtime secrets and TLS. Verify the first GHCR release and stage it before deploying publicly. |

### Failing GitHub workflow

GitHub CI **#111** on `develop` at `d0afdf8` failed in **Backend → Run unit tests**. Prisma generation and backend lint passed, backend build was skipped, and the frontend and Compose jobs passed. GitHub's annotations confirm the stale users spec assertion. A clean Node 24 checkout of the same commit reproduced **3 of 19 tests failing**, including two gateway tests that fail during dependency injection. A separate local backend build passed. [GitHub run](https://github.com/lysql3/ft_transcendence/actions/runs/48428264031) · [Backend job](https://github.com/lysql3/ft_transcendence/actions/runs/48428264031/job/148747639022)

- [x] Supply `ChatService`, `RealtimeService`, and `RoomService` mocks so both gateway tests can construct the gateway. [Gateway spec](backend/src/events/events.gateway.spec.ts)
- [x] Update the assertion to expect `roomMemberships`, `wonRooms`, and `submissions`. [Users spec](backend/src/users/users.service.spec.ts)
- [x] Verify locally on a clean Node 24 checkout. All 19 backend unit tests, backend build, frontend lint and build, and dev and prod Compose configuration checks passed.
- [ ] Verify a new GitHub Actions run with the fix.
