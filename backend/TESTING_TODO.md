# Testing TODO

This checklist is for the competitive coding platform. Each item is intentionally small so it can become one focused test.

Legend:

- `unit`: isolated class or function with mocked dependencies
- `e2e`: real HTTP request through the Nest application
- `integration`: real database or external service
- `realtime`: WebSocket or event-based behavior

## Users

- [ ] Restore the users service unit test for the current `roomMemberships`, `wonRooms`, and `submissions` counts. [Spec](src/users/users.service.spec.ts)
- [ ] `testFetchingMyAccount` (`e2e`) verifies `GET /api/users/me` returns the account matching the session cookie.
- [ ] `testEditingMyAccount` (`e2e`) verifies `PATCH /api/users/me` persists valid fields and rejects an invalid or duplicate username.
- [ ] `testEditingMyProfile` (`e2e`) verifies `GET/PATCH /api/users/me/profile` returns the profile and validates and persists its bio.
- [ ] `testReadingPublicProfiles` (`e2e`) verifies `GET /api/users/:username` returns public fields only and returns `404` for a missing user.
- [ ] `testReadingFinishedRoomHistory` (`integration`) checks `GET /api/users/me/matches` and `GET /api/users/:username/matches` against a seeded finished room.

## Authentication

Follow the [Better Auth and OTP contract](AUTH_API.md). Retain service and controller unit tests for isolated behavior and add HTTP coverage for the actual cookie flow.

- [ ] `testRegisteringAUser` (`e2e`) covers `POST /api/auth/sign-up/email`, invalid input, duplicate accounts, and private password storage.
- [ ] `testLoggingInAUser` (`e2e`) covers `POST /api/auth/sign-in/email` and a rejected password.
- [ ] `testVerifyingEmailOtp` (`e2e`) covers send and resend, incorrect and expired codes, and session creation only on successful verification.
- [ ] `testEnforcingSessionOwnership` (`e2e`) verifies that missing, expired, and signed-out cookies cannot access `/api/users/me` and that a cookie can only change its own user.
- [ ] `testGitHubSignIn` (`integration`) covers first and returning sign-ins, the configured callback origin, and OTP before protected routes.

## Rooms

- [ ] `testCreatingARoom` (`e2e`) verifies that `POST /api/room` creates a waiting room with the authenticated creator as its first member.
- [ ] `testValidatingRoomCapacity` (`e2e`) covers the default capacity of 8, valid capacities of 2 through 8, and rejection of values outside that range.
- [ ] `testJoiningARoom` (`e2e`) verifies that `POST /api/room/join` adds a player to a waiting room using its code.
- [ ] `testRejectingDuplicateRoomJoin` (`e2e`) verifies that a player already in an active room cannot join again.
- [ ] `testRejectingFullOrStartedRoom` (`e2e`) covers a ninth player trying to join an eight-player room and an attempted join after a room starts.
- [ ] `testLeavingARoom` (`e2e`) verifies that `POST /api/room/:id/leave` removes a non-creator from a waiting room.
- [ ] `testListingPublicWaitingRooms` (`e2e`) verifies that `GET /api/room` lists public waiting rooms and includes their member counts.
- [ ] `testFindingARoom` (`e2e`) verifies that `GET /api/room/:code` looks up the room by code and returns `404` for an unknown code.
- [ ] `testClosingARoom` (`e2e`) verifies that `DELETE /api/room/:id` lets the creator close a waiting room and rejects attempts by other users or after play starts.

## Room Lifecycle

- [ ] `testStartingARoom` (`e2e`) verifies that the creator can start a waiting room through `POST /api/room/:id/start` with 2, 3, or 8 players and that the server stores `startedAt` and `endsAt`.
- [ ] `testPreventingEarlyRoomStart` (`e2e`) verifies that a room with one member cannot start.
- [ ] `testPreventingUnauthorizedRoomStart` (`e2e`) verifies that non-creators cannot start the room.
- [ ] `testNotifyingPlayersWhenRoomStarts` (`realtime`) verifies that subscribed room members receive the same `room:started` timestamps and can load the same challenge.
- [ ] `testEndingARoom` (`integration`) covers server-side completion and a match reaching its deadline once the game rules are defined.
- [ ] `testNotifyingPlayersWhenRoomEnds` (`realtime`) verifies that all subscribed players see the same persisted outcome after completion is implemented.
- [ ] `testReconnectingAPlayer` (`realtime`) briefly disconnects a player during a match and verifies that reconnecting restores the same membership, challenge, deadline, and any outcome reached while offline.

## Challenges

- [ ] `testCreatingAChallenge` (`e2e`): authorized user can create a challenge.
- [ ] `testFindingAChallenge` (`e2e`): valid challenge ID returns the challenge.
- [ ] `testListingChallenges` (`e2e`): challenge list returns available challenges.
- [ ] `testUpdatingAChallenge` (`e2e`): authorized owner can update a challenge.
- [ ] `testDeletingAChallenge` (`e2e`): authorized owner can delete a challenge.
- [ ] `testAssigningChallengeToRoom` (`e2e`): room receives the selected challenge.
- [ ] `testRejectingInvalidChallenge` (`e2e`): missing or invalid challenge data returns `400`.
- [ ] `testRejectingUnauthorizedChallengeUpdate` (`e2e`): unauthorized user receives `403`.

## Code Submission

- [ ] `testSubmittingCode` (`e2e`): player can submit code for the active challenge.
- [ ] `testRejectingEmptyCode` (`e2e`): empty code returns `400`.
- [ ] `testRejectingUnsupportedLanguage` (`e2e`): unsupported language returns `400`.
- [ ] `testRunningCodeAgainstTests` (`integration`): submitted code is executed against challenge tests.
- [ ] `testAcceptingCorrectCode` (`integration`): correct code produces an accepted result.
- [ ] `testRejectingIncorrectCode` (`integration`): incorrect output produces a rejected result.
- [ ] `testDetectingCompilationError` (`integration`): invalid source produces a compilation error result.
- [ ] `testDetectingRuntimeError` (`integration`): crashing source produces a runtime error result.
- [ ] `testDetectingTimeout` (`integration`): non-terminating source is stopped and marked timed out.
- [ ] `testLimitingSubmissionSize` (`e2e`): oversized code is rejected.
- [ ] `testPreventingUnsafeExecution` (`integration`): code cannot access unauthorized host resources.
- [ ] `testRecordingSubmissionResult` (`integration`): status and verdict detail are persisted.

## Competition Scoring

Define the win condition, tie handling, and treatment of submissions still being judged at the deadline before asserting specific outcomes.

- [ ] `testAssociatingMatchSubmissionsWithTheRoom` (`integration`) verifies that judging records each participant's attempt against its active room and assigned challenge.
- [ ] `testDecidingMatchOutcomes` (`unit`) covers the documented rules for accepted and rejected verdicts, simultaneous accepted verdicts, and a deadline without a qualifying solution.
- [ ] `testHandlingVerdictsAtTheDeadline` (`integration`) covers a submission that arrives after the deadline and a verdict that arrives after the deadline for a submission received in time.
- [ ] `testPersistingFinalMatchResults` (`integration`) verifies that the final result persists across reloads and drives match history and any ranking updates under the documented rules.
- [ ] `testFreezingTheMatchOutcome` (`integration`) verifies that new submissions and late verdicts cannot change a finalized result.

## Real-Time Features

- [ ] Restore the gateway unit tests with the current injected providers. [Spec](src/events/events.gateway.spec.ts)
- [ ] `testConnectingToRoomSocket` (`realtime`): authorized player connects successfully.
- [ ] `testRejectingUnauthorizedSocket` (`realtime`): unauthenticated socket connection is rejected.
- [ ] `testBroadcastingPlayerJoin` (`realtime`): existing players receive a join event.
- [ ] `testBroadcastingPlayerLeave` (`realtime`): remaining players receive a leave event.
- [ ] `testDeliveringMatchUpdates` (`realtime`) verifies that players receive verdict and result updates according to the agreed event contract. Verify rankings are updated after a match through the leaderboard API.
- [ ] `testBroadcastingRoomStart` (`realtime`): clients receive the same start timestamp.
- [ ] `testBroadcastingRoomEnd` (`realtime`): clients receive the final results.
- [ ] `testHandlingDuplicateSocketConnection` (`realtime`): duplicate connection follows the chosen policy.
- [ ] `testHandlingDisconnectedSocket` (`realtime`): socket cleanup removes stale presence.
- [ ] `testPreventingMessagesFromOtherRooms` (`realtime`): room A cannot receive room B events.

## Concurrency

- [ ] `testPreventingRoomOverfill` (`integration`) races two joins for the eighth seat and verifies that only one succeeds.
- [ ] `testPreventingDuplicateMemberships` (`integration`) races joins from the same user and verifies that the user ends up in only one active room.
- [ ] `testStartingARoomOnce` (`integration`) races two start requests and verifies that one transition sets the timestamps.
- [ ] `testHandlingSimultaneousSubmissions` (`integration`) judges submissions from several players concurrently and verifies that each verdict is tied to the correct player and room.
- [ ] `testFinalizingAMatchOnce` (`integration`) races competing qualifying verdicts and deadline processing, then verifies that the documented result is persisted once.
- [ ] `testSynchronizingConcurrentRoomClients` (`realtime`) runs the same match with 3 and 8 clients, including one reconnect, and verifies that all clients converge on the same countdown and final outcome.

## Database and Infrastructure

- [ ] `testApplyingMigrations` (`integration`): fresh database accepts all migrations.
- [ ] `testCreatingRequiredDatabaseTables` (`integration`): expected tables exist after migration.
- [ ] `testHandlingDatabaseUnavailable` (`integration`): API returns a controlled failure when database is down.
- [ ] `testHandlingDuplicateDatabaseRecord` (`integration`): unique constraint failure becomes the expected API error.
- [ ] `testHealthEndpoint` (`e2e`): health endpoint returns success.
- [ ] `testDatabaseHealthEndpoint` (`integration`): database health check detects database availability.

## Security

- [ ] `testRejectingMalformedJson` (`e2e`): malformed JSON returns `400`.
- [ ] `testRejectingUnknownFields` (`e2e`): unknown fields are removed or rejected according to policy.
- [ ] `testPreventingSqlInjection` (`e2e`): malicious input cannot alter a query.
- [ ] `testPreventingCodeInjection` (`integration`): submitted code cannot execute host commands.
- [ ] `testLimitingRequestRate` (`e2e`): excessive requests are throttled.
- [ ] `testPreventingOversizedRequest` (`e2e`): oversized request body is rejected.
- [ ] `testNotExposingPasswords` (`e2e`): responses never contain password data.
- [ ] `testNotExposingInternalErrors` (`e2e`): unexpected errors do not expose stack traces.

## Reusable Test Shapes

### Service unit test

```ts
it('creates a user', async () => {
  prisma.user.create.mockResolvedValue(user);

  await expect(service.create(input)).resolves.toEqual(user);

  expect(prisma.user.create).toHaveBeenCalledWith({ data: input });
});
```

### HTTP e2e test

```ts
it('creates a user through the API', () => {
  return request(app.getHttpServer())
    .post('/api/users')
    .send({ email: 'alice@example.com', name: 'Alice' })
    .expect(201);
});
```

### Rejected HTTP input

```ts
it('rejects invalid input', () => {
  return request(app.getHttpServer())
    .post('/api/users')
    .send({ email: 'invalid', name: '' })
    .expect(400);
});
```

### Real-time behavior

```ts
it('broadcasts a player join', async () => {
  // connect two clients, join one client, and assert the event on the other
});
```

## Suggested Order

1. Users unit tests.
2. User CRUD e2e tests.
3. DTO validation e2e tests.
4. Authentication tests.
5. Rooms and room lifecycle tests.
6. Challenge and submission tests.
7. Scoring and leaderboard tests.
8. Real-time event tests.
9. Concurrency, security, and infrastructure tests.
