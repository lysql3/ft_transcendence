# Authentication API for the Frontend

Better Auth endpoints are mounted under `/api/auth`. Application-specific user endpoints are under `/api/users`.

## Base URLs and Cookies

In local development, the browser uses the frontend origin `http://localhost:5173`. Vite proxies `/api` requests to the backend at `http://localhost:3000`. In the containerized development stack, the Nginx gateway forwards browser requests to Vite.

The backend origin is configured by `BETTER_AUTH_URL`; the allowed frontend origin is configured by `FRONTEND_URL`. In production, use the public application/backend URLs configured for the deployment. Do not hardcode a production URL in the frontend.

Better Auth uses an HTTP-only session cookie. The browser should use the existing client from `frontend/src/features/auth/lib/authClient.ts`; direct `fetch` calls must use `credentials: "include"`. Do not store session tokens in local storage or send passwords to application-specific user endpoints.

## Active Endpoints

| Method | Endpoint | Purpose | Request |
| --- | --- | --- | --- |
| `POST` | `/api/auth/sign-up/email` | Create an email/password account | `{ "name": "Player", "username": "player1", "email": "player@example.com", "password": "..." }` |
| `POST` | `/api/auth/sign-in/email` | Sign in with email/password | `{ "email": "player@example.com", "password": "..." }` |
| `POST` | `/api/auth/sign-in/social` | Start GitHub sign-in | `authClient.signIn.social({ provider: "github", callbackURL: window.location.origin + "/dashboard" })` |
| `GET` | `/api/auth/get-session` | Read the current session | No body; called by `authClient.useSession()` |
| `POST` | `/api/auth/sign-out` | End the current session | No body; called by `authClient.signOut()` |
| `GET` | `/api/users/me` | Read the signed-in user and profile | Requires session cookie |
| `PATCH` | `/api/users/me` | Update account fields | Optional `name`, `username`, and `image` URL. Requires session cookie. |
| `POST` | `/api/users/me/avatar` | Upload a profile image | Multipart file field `avatar`. Requires session cookie. [Image API](IMAGE_API.md) |
| `GET` | `/api/users/me/profile` | Read the signed-in user's profile | Requires session cookie. |
| `PATCH` | `/api/users/me/profile` | Update the bio | `{ "bio": "New bio" }`. Requires session cookie. |

The signup form sends `name` and `username` from its username field. The username plugin enforces a length of 3 to 20 characters. After successful password sign-in, signup, or GitHub sign-in, complete the email challenge before refetching the session.

`authClient.signIn.social()` handles the social redirect. For local development with the default `BETTER_AUTH_URL`, set the GitHub OAuth App's **Authorization callback URL** to `http://localhost:3000/api/auth/callback/github`.

Docker production uses `PROD_PUBLIC_URL` as the public auth origin. Register that origin followed by `/api/auth/callback/github` with GitHub. The production default is `https://localhost/api/auth/callback/github`. The browser passes its own `/dashboard` URL as the frontend `callbackURL`. With email OTP enabled, the auth backend sends the browser to `/two-factor` first. GitHub sign-in requires both `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET`.

An existing email/password account can sign in with GitHub after a successful email OTP, provided GitHub reports the same email as verified. The first GitHub link fills in the avatar if the app account has no image. Accounts created with the development OTP skip flag can complete an OTP to verify their email before linking automatically.

The `GET /api/users/me` response includes the following fields.

```json
{
  "id": "user-id",
  "name": "Player",
  "username": "player1",
  "image": null,
  "createdAt": "2026-12-01T00:00:00.000Z",
  "email": "player@example.com",
  "emailVerified": true,
  "profile": { "bio": null, "elo": 1000 },
  "_count": { "roomMemberships": 0, "wonRooms": 0, "submissions": 0 }
}
```

`profile` can be `null` if the account has no profile row. `PATCH /api/users/me` returns `id`, `name`, `username`, and `image`. Bio edits use `PATCH /api/users/me/profile`. The settings UI uploads an avatar with `POST /api/users/me/avatar` and refreshes the session to read the updated `image` value. Unauthenticated requests to these account endpoints return `401 Unauthorized`. [Image API](IMAGE_API.md)

## Mandatory email two-factor authentication

### Backend setup

By default, new password sign-ins, email signups, and GitHub sign-ins all require a six-digit code sent to the account's email address. Successfully entering the code marks that email as verified and completes the sign-in. The pending sign-in uses a signed, HTTP-only cookie and a record in the existing `verification` table. Existing sessions remain valid until they expire or the user signs out.

For local testing without email delivery, run `make dev-d DEV_SKIP_OTP=1` or `make dev-mock DEV_SKIP_OTP=1`. For an already running dev stack, use `make restart-backend DEV_SKIP_OTP=1`. The flag only applies when `NODE_ENV=development`. To test OTP again, recreate the dev backend with `make restart-backend DEV_SKIP_OTP=0` and sign out before starting a new sign-in.

| Backend variable | Value |
| --- | --- |
| `BREVO_API_KEY` | Required for sign-in. Generate a REST API key in Brevo under **Settings → SMTP & API → API Keys & MCP**. |
| `BREVO_SENDER_EMAIL` | Required for sign-in. Use a verified sender address on a domain authenticated in Brevo. |
| `BREVO_SENDER_NAME` | Optional. Defaults to `ft_transcendence`. |
| `BETTER_AUTH_SECRET` | Existing server secret. Use the same stable value across backend instances. |
| `BETTER_AUTH_URL`, `FRONTEND_URL` | Set the public auth origin and the frontend origin. GitHub returns to `<FRONTEND_URL>/two-factor` after the OAuth callback. |

Set these values in the ignored repository `.env` for Compose or in the backend service environment for deployment. The backend needs outbound HTTPS access to `api.brevo.com`. The browser only needs the existing cookie-based API connection. If Brevo is unconfigured or rejects the email, the send endpoint returns 503 and the user stays signed out.

After editing `.env`, run `make restart-backend` to recreate the development backend with the new values. A `401 INVALID_EMAIL_OR_PASSWORD` from `/api/auth/sign-in/email` means Better Auth rejected the credentials before creating the challenge. Use an email and password registered in the database for the active stack.

### Frontend flow

1. The [email form hook](../frontend/src/features/auth/hooks/useEmailAuthSubmit.ts) opens the `/two-factor` guest route when signup or login returns `{ "twoFactorRedirect": true, "twoFactorMethods": ["otp"] }`. The GitHub callback redirects to the same route.
2. The [OTP hook](../frontend/src/features/auth/hooks/useTwoFactor.ts) sends a code on page load and uses the same endpoint for resend. It sends the code as a string to preserve leading zeros.
3. After verification, the hook refreshes the Better Auth session and opens `/dashboard`. The protected route can redirect GitHub users who need a username to `/choose-username`.

| Method | Endpoint | Request |
| --- | --- | --- |
| `POST` | `/api/auth/two-factor/send-otp` | `{}` with the pending cookie. |
| `POST` | `/api/auth/two-factor/verify-otp` | `{ "code": "012345" }` with the pending cookie. |

Both endpoints return `{ "status": true }` on success. The browser includes credentials in each request. The sign-in challenge expires after ten minutes. Each code lasts up to five minutes, and a successful resend replaces it. The server enforces a 30-second resend interval, and the UI waits at least 60 seconds. A challenge allows five incorrect codes total, including across resends.

| Error | Frontend handling |
| --- | --- |
| `INVALID_CODE` | Show the input error and allow another attempt. |
| `OTP_HAS_EXPIRED` | Offer to send a new code. |
| `INVALID_TWO_FACTOR_COOKIE` or `TWO_FACTOR_ATTEMPTS_EXCEEDED` | Return to login and start a new sign-in. |
| `TWO_FACTOR_RESEND_TOO_SOON` | Wait for the `Retry-After` header before enabling resend. |
| `TWO_FACTOR_CHALLENGE_CHANGED` | Retry the action after the other request finishes. |
| `EMAIL_OTP_DELIVERY_UNAVAILABLE` (503) | Show the delivery error and allow a retry after the resend cooldown. |
| Other HTTP `429` | Ask the user to wait before retrying. |

## Password Recovery: Not Wired Yet

Password recovery needs a reset-email sender and frontend pages. Better Auth documents the following endpoints for that integration.

| Method | Endpoint | Request |
| --- | --- | --- |
| `POST` | `/api/auth/request-password-reset` | `{ "email": "player@example.com", "redirectTo": "http://localhost:5173/reset-password" }` |
| `POST` | `/api/auth/reset-password` | `{ "newPassword": "...", "token": "token-from-reset-link" }` |
| `POST` | `/api/auth/change-password` | `{ "currentPassword": "...", "newPassword": "...", "revokeOtherSessions": true }` |

Use Better Auth's client methods (`requestPasswordReset`, `resetPassword`, and `changePassword`) rather than reimplementing token handling. Password reset links contain a one-time token; the reset page must read it from the URL and submit it with the new password. Email delivery and the UI handlers must be implemented before these flows are considered available.

## Secret Handling

The tracked `.env.example` has a populated GitHub client secret field. Replace it with a placeholder and revoke or rotate the credential if it was valid. Keep the replacement in an ignored local `.env` or a deployment secret store. Remove resolved environment values from CI output by using `docker compose config --quiet` for configuration validation. Keep the client secret out of `VITE_*` variables and frontend bundles.

## Better Auth References

- [Email and password authentication](https://www.better-auth.com/docs/authentication/email-password)
- [OAuth and social sign-in](https://www.better-auth.com/docs/concepts/oauth)
- [Better Auth API concepts](https://www.better-auth.com/docs/concepts/api)
- [Better Auth plugin endpoints and hooks](https://better-auth.com/docs/concepts/plugins)
- [Brevo API key setup](https://developers.brevo.com/docs/api-key-authentication)
- [Brevo transactional email API](https://developers.brevo.com/reference/send-transac-email)
