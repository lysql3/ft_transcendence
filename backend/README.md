# Backend

The NestJS service exposes REST endpoints under `/api` and handles Socket.IO connections. Better Auth provides session authentication, Prisma connects to PostgreSQL, and the Judge0 adapter handles code execution.

## Run locally

From the repository root, start the complete development stack with the Judge0 mock.

```sh
make dev-mock
curl --fail http://localhost:3000/api/health
```

The default API port is 3000. Swagger is available at `/api/docs` in development. Use the [root setup guide](../README.md) for configuration, local development with a real Judge0 worker, and production startup.

## Run the backend checks

Use Node.js 24 and run these from `backend/`. The placeholder database URL lets Prisma generate the client without connecting to PostgreSQL.

```sh
npm ci
DATABASE_URL=postgresql://ci:ci@localhost:5432/ci_db npm run prisma:generate
npm run lint
npm test
npm run build
```

From the repository root, `make test-e2e` runs the current Supertest smoke suite. Its health check uses a mocked Prisma provider. Verify migrations, persistence, and code execution against the running stack.

## Resources

- [API and Socket.IO architecture](BACKEND_DOCS.md)
- [Authentication and email OTP](AUTH_API.md)
- [Database schema](prisma/schema.prisma) and [Prisma commands](PRISMA_COMMANDS.md)
- [Testing backlog](TESTING_TODO.md) and [release tracker](../TEST.md)
