# Code execution

The NestJS backend sends Run and Submit requests to Judge0. The submission service compares output against the challenge's stored test cases and saves the verdict. [Judge0 adapter](../backend/src/judge/judge.service.ts) · [Submission service](../backend/src/submission/submission.service.ts)

Use the mock for local development with simulated verdicts.

```sh
make dev-mock
```

For real code execution, configure a compatible Judge0 worker and run `make prod-ready` to verify an accepted submission and its output. The [root setup guide](../README.md) covers Judge0 configuration and host requirements. The [Judge0 Compose file](../judge0/docker-compose.yml) defines the bundled services.
