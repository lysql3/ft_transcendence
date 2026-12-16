# Contributing

1. Update `develop` with `git switch develop` and `git pull --ff-only`.
2. Create a branch named `<type>/<feature-id>-<short-name>`. Use `feat`, `fix`, `chore`, or `docs`.
3. Make small commits with a message such as `feat: show room members`.
4. Open feature PRs against `develop` and fill in the PR template. Include acceptance results and any REST or Socket.IO contract changes. Sync the affected documentation when the contract changes.
5. Ask another team member to review. Reviewers run the affected checks or flow. Resolve comments, then squash-merge and delete the branch.

Keep each PR focused on one change and under about 400 lines where practical. Coordinate Prisma schema and migration changes with the team before merging. Keep local `.env` files out of Git and add placeholders for new settings to `.env.example`. Use PRs for changes to `main`. Confirm the release PR flow and required checks in the [release tracker](TEST.md).

## Checks

Use Node.js 24. Install dependencies with `npm ci` in both `backend/` and `frontend/`, and generate the Prisma client as shown in the [backend setup](backend/README.md). Run the checks from the repository root.

```sh
make lint
make test
make build-local
```

Use `make test-e2e` for the backend smoke suite and the [root setup guide](README.md) to verify changes in Compose. [GitHub Actions](.github/workflows/ci.yml) runs the repository CI checks for `main` and `develop`.

## Logging

Create a feature logger with `Logger` from `@nestjs/common` and the class name as its context. The NestJS bootstrap installs `nestjs-pino` as the global logger. The HTTP logger adds a request ID, returns it in `X-Request-Id`, and redacts cookie and authorization headers. [Logger configuration](backend/src/logger.config.ts)

Keep cookies, authorization values, passwords, one-time codes, OAuth callback values, session tokens, and submitted source code out of log messages and payloads.
