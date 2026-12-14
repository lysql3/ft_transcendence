# ft_transcendence architecture interview guide

## My 30-second pitch

> We built a coding challenge platform where people can practice, submit code, and chat with friends. React is the frontend, NestJS runs the backend, PostgreSQL saves the data, and Judge0 runs submitted code. I focused on setting up the Docker environments, getting traffic through Nginx over HTTPS, and making sure the database and judge were ready to use. I also worked on CI, GitHub sign-in, and email verification.

## How the pieces fit together

```mermaid
flowchart LR
    Browser["Browser · React"] -->|HTTPS| Nginx
    Nginx -->|API and live updates| NestJS
    NestJS -->|Prisma| PostgreSQL
    NestJS -->|Run submitted code| Judge0
```

In production, Nginx serves the React app and forwards API requests and live connections to NestJS. NestJS sends code to Judge0, checks the output against the challenge tests, saves the verdict, and sends a live update through Socket.IO. The multiplayer Arena is still in development. [Gateway config](infra/nginx/prod.conf) · [Submission service](backend/src/submission/submission.service.ts)

## How does Better Auth work?

Better Auth is the login library inside our NestJS backend. It checks your password or handles GitHub sign-in. Our app normally adds a second step where you enter a one-time code sent to your email.

After that, Better Auth stores a session in PostgreSQL through Prisma and gives your browser a session cookie. Think of the cookie as a pass. The browser sends it on later requests, and the backend checks whether the session is still valid. [Auth setup](backend/src/auth.ts) · [Better Auth sessions](https://better-auth.com/docs/concepts/session-management)

### How does the email code (OTP) work?

The temporary cookie contains a **random challenge UUID and a signature**. Better Auth signs the UUID with the server secret so the backend can check that it hasn't been changed. The cookie is `HttpOnly` and lasts 10 minutes. Its name is `better-auth.email_2fa`, with a `__Secure-` prefix when the auth URL uses HTTPS. The UUID points to a row in PostgreSQL's `verification` table, which stores the user ID, email, expiry, and failed-attempt count.

1. **Start verification.** After the password check or GitHub callback succeeds, the OTP plugin deletes the provisional session that Better Auth created. It creates the verification row, sets the temporary cookie, and sends the user to `/two-factor`.
2. **Send the code.** On page load, React calls `POST /api/auth/two-factor/send-otp`. The browser includes the cookie automatically. The backend verifies the signature, looks up the challenge, and generates a random six-digit code. It stores an HMAC-SHA256 digest of the challenge UUID and code using the server secret, then emails the code through Brevo. The code is valid for up to five minutes.
3. **Check the code.** React sends the entered code to `POST /api/auth/two-factor/verify-otp` with the same cookie. The backend verifies the cookie again, checks both expiry times, and compares the digest it computes from the entered code with the stored digest. Five incorrect codes require a new sign-in.
4. **Finish signing in.** On a match, the backend deletes the verification row and marks the email verified in one database transaction. Deleting the row makes the code single-use. Better Auth then creates a new login session, sets its session cookie, and clears the temporary cookie.

[OTP implementation](backend/src/auth/email-two-factor.ts) · [Frontend OTP requests](frontend/src/features/auth/hooks/useTwoFactor.ts)

## How does GitHub OAuth work?

1. You click **Continue with GitHub** and sign in or approve access on GitHub if prompted. Your GitHub password stays with GitHub.
2. GitHub sends your browser back to our backend with a short-lived code.
3. Better Auth trades that code for a GitHub access token, uses it to look up your GitHub account, and finds or creates your account in our app.
4. Our app normally asks for its email code next. Then it starts its own login session.

The GitHub callback is the backend address where GitHub sends the browser back. I fixed a VM login issue by making the app use the public address the browser could actually reach. [GitHub button](frontend/src/features/auth/components/GitHubSignInButton.tsx) · [GitHub OAuth flow](https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/authorizing-oauth-apps#web-application-flow)

## How is NestJS organized?

- A **module** groups the parts of a feature, such as rooms, chat, or submissions.
- A **controller** receives HTTP requests and calls the service.
- A **service** applies the feature's rules and uses Prisma when it needs to read or write PostgreSQL.

For example, the room controller receives a join request. The room service checks that the room is open and has space, then saves the new member. All these features run in one NestJS backend. [Room module](backend/src/room/room.module.ts) · [NestJS modules](https://docs.nestjs.com/modules)

## What are TLS and SSL?

TLS is the modern successor to SSL. HTTPS is HTTP protected by TLS. The browser checks the server's certificate and sets up encryption, which keeps passwords and cookies private in transit and helps detect tampering.

In our production setup, the browser connects to Nginx over HTTPS. Nginx handles TLS and forwards API requests to NestJS over HTTP inside Docker. [Gateway config](infra/nginx/prod.conf) · [How TLS works](https://developer.mozilla.org/en-US/docs/Web/Security/Defenses/Transport_Layer_Security)

## Why PostgreSQL?

Our data is connected. A submission belongs to a user and a challenge, and a room membership links a user to a room. PostgreSQL can enforce those links. It also lets us check and claim the last room seat in one transaction while locking that room, so two players can't both take it. [Database schema](backend/prisma/schema.prisma) · [Room service](backend/src/room/room.service.ts)

| Option | How it fits this project |
| --- | --- |
| **MySQL** | Also a viable choice for related data and transactions. PostgreSQL lets us store challenge tags as a native list in Prisma. [MySQL transactions](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-model.html) · [Prisma list fields](https://www.prisma.io/docs/orm/v7/reference/prisma-schema-reference#relational-databases) |
| **SQLite** | Simple for local storage. It permits one writer at a time, so PostgreSQL is a better fit for a shared app with simultaneous writes. [When to use SQLite](https://sqlite.org/whentouse.html) |
| **NoSQL** | A document database like MongoDB is useful when records have varying shapes. For this app, linked tables make it straightforward to enforce relationships and look up data across features. [MongoDB data modeling](https://www.mongodb.com/docs/manual/data-modeling/) |

## Two examples from my work

- **Startup.** I set up Docker Compose so the database becomes ready first, then a setup job applies schema changes and loads starter data before the backend starts. [Compose setup](docker-compose.base.yml)
- **Judge readiness.** I built a check that submits a small program to Judge0 and checks the verdict and output. This showed whether the worker could actually run code. [Readiness check](backend/src/judge/check-readiness.ts)
