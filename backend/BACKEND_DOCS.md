# Backend architecture

The NestJS backend serves REST under `/api` and handles Socket.IO connections. It uses Better Auth for sessions, Prisma and PostgreSQL for persistence, and Judge0 for code execution. The production Nginx gateway serves the frontend and proxies both the API and Socket.IO over HTTPS. [Application module](src/app.module.ts) · [Gateway configuration](../infra/nginx/prod.conf)

## Request handling

- The global validation pipe transforms DTO input, rejects unexpected properties, and passes validated data to feature services. Swagger is available at `/api/docs` outside production. [Swagger walkthrough](../README.md#inspect-the-api-in-swagger)
- Better Auth requires a session by default. The health check, avatar images, public player profiles, leaderboard, and public match history are available to guests. Better Auth handles sign-in and verification through `/api/auth`. [Authentication API](AUTH_API.md)
- Browser requests that modify data and browser Socket.IO handshakes must come from the configured `FRONTEND_URL`. Feature services also check ownership or membership using the session user ID. [HTTP origin guard](src/common/browser-origin.guard.ts) · [Events gateway](src/events/events.gateway.ts)
- The application applies a per-user or per-IP throttle. The code runner uses a stricter limit. Health reports `{"db":"ok"}` after checking the database. [Throttle](src/common/user-throttler.guard.ts) · [Health service](src/health/health.service.ts)

## Current APIs

| Area | Current behavior |
| --- | --- |
| Users and profiles | Read and edit your own account or bio, upload an avatar, view another user by username, and read room history and the leaderboard. Uploaded avatars are served by a public image endpoint. [Users controller](src/users/users.controller.ts) · [Image API](IMAGE_API.md) |
| Friends, chat, and notifications | List friends, send and accept requests, remove friends, open a conversation, fetch messages, and mark notifications read. Message sending uses Socket.IO. [Friends](src/friends/friends.controller.ts) · [Chat](src/chat/chat.controller.ts) · [Notifications](src/notifications/notifications.controller.ts) |
| Problems and languages | Sign in to search, filter, sort, or paginate the problem catalog, open a problem by slug, and list supported languages. The catalog shows which problems the signed-in player has solved. [Problems](src/problem/problem.controller.ts) · [Languages](src/language/language.controller.ts) |
| Practice execution and submissions | Run code with `POST /api/run`. Create a judged practice submission with `POST /api/submission` and fetch your own results. The submission service runs tests through Judge0, persists the verdict, and notifies the submitting user. [Run](src/run/run.controller.ts) · [Submissions](src/submission/submission.service.ts) |
| Player analytics | Get your solved challenges, streak, rank, wins, recent rooms, and XP from `GET /api/analytics/me`. [Analytics](src/analytics/analytics.service.ts) |

Startup seeding loads the problem catalog, test cases, and supported languages through Prisma before the API starts. [Seed entry point](prisma/seed.ts) · [Problem seeder](prisma/seed-problems.ts)

## Arena rooms for 2–8 players

All room endpoints require a session. Room creation accepts a capacity from 2 to 8 and defaults to 8. The creator joins automatically, and the room uses the selected problem or draws one from the catalog. [Room DTO](src/room/dto/create-room.dto.ts) · [Room service](src/room/room.service.ts)

| Endpoint | Current behavior |
| --- | --- |
| `POST /api/room` | Create a public or private waiting room. |
| `GET /api/room` | List public waiting rooms. |
| `GET /api/room/:code` | Read a room by its join code. Private room details are available to members. |
| `POST /api/room/join` | Join a waiting room by code. The service checks active membership and capacity in a transaction. |
| `POST /api/room/:id/invite` | Invite an accepted friend from a waiting room you belong to. Send `{ "friendId": "user-id" }`. Returns the invitation and sends a `room_invite` notification containing `payload.inviteId`. |
| `POST /api/room/invites/:inviteId/accept` | Accept a pending invitation addressed to you. Send an empty body. Returns the joined room with its members. |
| `POST /api/room/:id/start` | The creator starts the room with at least two players. The server stores the start time and deadline. |
| `POST /api/room/:id/leave` | A non-creator member leaves a waiting room. |
| `DELETE /api/room/:id` | The creator closes a waiting room. |

The lobby UI is in progress on `feat/front-rooms`. Host start, room-scoped judging, authoritative finish and result, and state recovery after reconnect are open. The `develop` change at `d0afdf8` adds participant mini-profiles to join, start, and lookup responses. Align the response shape used by create and the lobby during integration. See the [Arena backlog](../TEST.md#what-the-arena-needs) for the rules and acceptance checks. [Room controller](src/room/room.controller.ts) · [Submission DTO](src/submission/dto/create-submission.dto.ts) · [Testing checklist](TESTING_TODO.md)

## Socket.IO

The gateway checks the Better Auth session cookie on connection and joins the socket to `user:<id>`. Private chat messages, notifications, and submission verdicts use that user channel. [Events gateway](src/events/events.gateway.ts) · [Realtime service](src/realtime/realtime.service.ts)

- Clients send `chat:send` and receive `chat:message`. Sending requires a current friendship. Conversation history remains available to its participants and reloads on reconnect. [Chat service](src/chat/chat.service.ts) · [Chat hook](../frontend/src/features/chat/hooks/useFriendChat.ts)
- `room:subscribe` accepts `{ roomId }`, checks membership, joins `room:<id>`, and acknowledges with `{ ok: true }`. `room:unsubscribe` accepts the same payload. The subscription acknowledgement carries no match snapshot. [Events gateway](src/events/events.gateway.ts)

| Server event | Audience | Payload |
| --- | --- | --- |
| `room:member_joined`, `room:member_left` | Room | `{ roomId, userId }` |
| `room:started` | Room | `{ roomId, startedAt, endsAt }` |
| `room:closed` | Room | `{ roomId }` |
| `room:you_left` | Departing user's sockets | `{ roomId }` |

The [room service](src/room/room.service.ts) emits these events after its database changes.

## Database and verification

`PrismaService` uses `DATABASE_URL` to reach PostgreSQL. The schema links users to profiles, auth sessions and accounts, rooms through `RoomMember`, submissions, friendships, messages, and notifications. A `Room` has one challenge and an optional winner. A `Submission` has a user, problem, language, and an optional room. [Schema](prisma/schema.prisma)

From the repository root, use `make migrate-dev` and `make generate` for development schema changes. In development, mock development, and production, the shared Compose migration service runs `npm run prisma:migrate:deploy` followed by `npm run seed`. The seed loads languages, bundled challenges, and configured users. The migration service and API share the challenge file mount. [Makefile](../Makefile) · [Prisma seed](prisma/seed.ts) · [Shared Compose service](../docker-compose.base.yml)

Run `make test` for the backend unit suite and `make test-e2e` for the current Supertest smoke suite. The smoke suite supplies a mocked Prisma health dependency. Use a running stack to verify actual migrations, PostgreSQL-backed behavior, and a real Judge0 verdict. [Smoke suite](test/app.e2e-spec.ts) · [Setup and readiness checks](../README.md)
