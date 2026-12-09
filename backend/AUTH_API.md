# Authentication API for the Frontend

This document describes the authentication endpoints the frontend can call. Better Auth is mounted under `/api/auth`; application-specific user endpoints are under `/api/users`.

## Base URLs and Cookies

In local development, the browser uses the frontend origin `http://localhost:5173`. Vite proxies `/api` requests to the backend at `http://localhost:3000`. In the containerized development stack, the Nginx gateway forwards browser requests to Vite.

The backend origin is configured by `BETTER_AUTH_URL`; the allowed frontend origin is configured by `FRONTEND_URL`. In production, use the public application/backend URLs configured for the deployment. Do not hardcode a production URL in the frontend.

Better Auth uses an HTTP-only session cookie. The browser should use the existing client from `frontend/src/features/auth/lib/authClient.ts`; direct `fetch` calls must use `credentials: "include"`. Do not store session tokens in local storage or send passwords to application-specific user endpoints.

## Active Endpoints

| Method | Endpoint | Purpose | Request |
| --- | --- | --- | --- |
| `POST` | `/api/auth/sign-up/email` | Create an email/password account | `{ "name": "Player", "username": "player1", "email": "player@example.com", "password": "..." }` |
| `POST` | `/api/auth/sign-in/email` | Sign in with email/password | `{ "email": "player@example.com", "password": "..." }` |
| `POST` | `/api/auth/sign-in/social` | Start social sign-in | Use Better Auth client with `{ "provider": "github", "callbackURL": "http://localhost:5173/" }` |
| `GET` | `/api/auth/get-session` | Read the current session | No body; called by `authClient.useSession()` |
| `POST` | `/api/auth/sign-out` | End the current session | No body; called by `authClient.signOut()` |
| `GET` | `/api/users/me` | Read the signed-in user and profile | Requires session cookie |
| `PATCH` | `/api/users/me` | Update the signed-in user's name | `{ "name": "New name" }`; requires session cookie |
| `DELETE` | `/api/users/me` | Delete the signed-in user's account | Requires session cookie |

The signup form sends `name` and `username` from its username field. The username plugin enforces a length of 3 to 20 characters. After successful password sign-in, signup, or GitHub sign-in, complete the email challenge before refetching the session.

`authClient.signIn.social()` handles the social redirect. For GitHub, the GitHub OAuth App's **Authorization callback URL** must be the backend callback, not the frontend `callbackURL`:

```text
http://localhost:3000/api/auth/callback/github
```

The frontend `callbackURL` is where Better Auth returns the browser after processing that callback. Docker production uses `PROD_PUBLIC_URL` as the public auth origin. Register `https://localhost/api/auth/callback/github` with GitHub for the default origin, or use your configured `PROD_PUBLIC_URL` followed by `/api/auth/callback/github`. Set `callbackURL` to an allowed frontend URL. GitHub OAuth is enabled only when both `GITHUB_CLIENT_ID` and `GITHUB_CLIENT_SECRET` are set. Google is shown in the current frontend UI but is not configured as a backend social provider yet.

An existing email/password account can sign in with GitHub after a successful email OTP, provided GitHub reports the same email as verified. The first GitHub link fills in the avatar if the app account has no image. Accounts created with the development OTP skip flag can complete an OTP to verify their email before linking automatically.

The `GET /api/users/me` response has this shape:

```json
{
  "user": {
    "id": "user-id",
    "name": "Player",
    "email": "player@example.com",
    "profile": {
      "userId": "user-id",
      "bio": null,
      "elo": 1000
    }
  }
}
```

`profile` can be `null` if the account has no profile row. `PATCH /api/users/me` updates only `name`; although its response includes the profile relation, this route does not update profile fields. Unauthenticated requests to the user endpoints return `401 Unauthorized`.

## Mandatory email two-factor authentication

### Backend setup

By default, new password sign-ins, email signups, and GitHub sign-ins all require a six-digit code sent to the account's email address. Successfully entering the code marks that email as verified and completes the sign-in. The pending sign-in uses a signed, HTTP-only cookie and a record in the existing `verification` table. Existing sessions remain valid until they expire or the user signs out.

For local development while the verification page is pending, run `make dev-d DEV_SKIP_OTP=1` or `make dev-mock DEV_SKIP_OTP=1`. For an already running dev stack, use `make restart-backend DEV_SKIP_OTP=1`. The flag only applies when `NODE_ENV=development`. To test OTP again, recreate the dev backend with `make restart-backend DEV_SKIP_OTP=0` and sign out before starting a new sign-in.

| Backend variable | Value |
| --- | --- |
| `BREVO_API_KEY` | Required for sign-in. Generate a REST API key in Brevo under **Settings → SMTP & API → API Keys & MCP**. |
| `BREVO_SENDER_EMAIL` | Required for sign-in. Use a verified sender address on a domain authenticated in Brevo. |
| `BREVO_SENDER_NAME` | Optional. Defaults to `ft_transcendence`. |
| `BETTER_AUTH_SECRET` | Existing server secret. Use the same stable value across backend instances. |
| `BETTER_AUTH_URL`, `FRONTEND_URL` | Set the public auth origin and the frontend origin. GitHub returns to `<FRONTEND_URL>/two-factor` after the OAuth callback. |

Set these values in the ignored repository `.env` for Compose or in the backend service environment for deployment. The backend needs outbound HTTPS access to `api.brevo.com`. The browser only needs the existing cookie-based API connection. If Brevo is unconfigured or rejects the email, the send endpoint returns 503 and the user stays signed out.

After editing `.env`, run `make restart-backend` to recreate the development backend with the new values. A `401 INVALID_EMAIL_OR_PASSWORD` from `/api/auth/sign-in/email` means Better Auth rejected the credentials before creating the challenge. Use an email and password registered in the database for the active stack.

### Frontend flow with the Better Auth client

1. Add a guest route at `/two-factor`.
2. In `frontend/src/features/auth/hooks/useEmailAuthSubmit.ts`, check for `twoFactorRedirect: true` after the existing HTTP error handling for sign-in and signup. Navigate to `/two-factor` and return before the existing session refetch and dashboard navigation. The response is `{ "twoFactorRedirect": true, "twoFactorMethods": ["otp"] }`. Use the same check if you switch the forms to `authClient.signIn.email` and `authClient.signUp.email`.
3. Keep using `authClient.signIn.social({ provider: "github", callbackURL })`. After a successful GitHub callback, the backend redirects the browser to `/two-factor` with the pending cookie.
4. On the verification page, send the code once when starting the challenge, or present a **Send code** button. Wire **Resend** to the same endpoint. Keep the code as a string so leading zeroes survive.
5. After verification succeeds, refetch `authClient.useSession()` and navigate to the dashboard. The existing protected route can send GitHub users who need a username to `/choose-username`.

```ts
// In the existing sign-in and signup submit handler, after the HTTP error check.
if (
  result &&
  typeof result === "object" &&
  "twoFactorRedirect" in result &&
  result.twoFactorRedirect === true
) {
  navigate("/two-factor", { replace: true });
  return;
}
```

Use the existing Better Auth React client and its `$fetch` for the two server endpoints. Paths passed to `$fetch` are relative to `/api/auth`.

```ts
// Call from the Send or Resend handler.
const { error: sendError } = await authClient.$fetch<{ status: true }>(
  "/two-factor/send-otp",
  { method: "POST", body: {}, credentials: "include" },
);

// Call from the code form.
const { error: verificationError } = await authClient.$fetch<{ status: true }>(
  "/two-factor/verify-otp",
  { method: "POST", body: { code }, credentials: "include" },
);

if (!verificationError) {
  await refetch(); // from authClient.useSession()
  navigate("/dashboard", { replace: true });
}
```

| Method | Endpoint | Request |
| --- | --- | --- |
| `POST` | `/api/auth/two-factor/send-otp` | `{}` with the pending cookie. |
| `POST` | `/api/auth/two-factor/verify-otp` | `{ "code": "012345" }` with the pending cookie. |

Both endpoints return `{ "status": true }` on success. The browser must include credentials in each request. The sign-in challenge expires after ten minutes. Each code lasts up to five minutes, and a successful resend replaces it. Allow 30 seconds between sends and disable concurrent submissions. A challenge allows five incorrect codes total, including across resends.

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

The forgot-password and reset-password pages are present, but their submit handlers are placeholders. The backend does not configure a reset-email sender, so do not treat recovery as ready for frontend integration. Better Auth's documented endpoints, once the backend configures `emailAndPassword.sendResetPassword` and email delivery, are:

| Method | Endpoint | Request |
| --- | --- | --- |
| `POST` | `/api/auth/request-password-reset` | `{ "email": "player@example.com", "redirectTo": "http://localhost:5173/reset-password" }` |
| `POST` | `/api/auth/reset-password` | `{ "newPassword": "...", "token": "token-from-reset-link" }` |
| `POST` | `/api/auth/change-password` | `{ "currentPassword": "...", "newPassword": "...", "revokeOtherSessions": true }` |

Use Better Auth's client methods (`requestPasswordReset`, `resetPassword`, and `changePassword`) rather than reimplementing token handling. Password reset links contain a one-time token; the reset page must read it from the URL and submit it with the new password. Email delivery and the UI handlers must be implemented before these flows are considered available.

## Secret Handling

The current `.env.example` contains a GitHub client secret temporarily for teammate setup. This is not a safe location: `.env.example` is intended to be committed, and the repository has already been pushed. Treat the current value as exposed and rotate/revoke it. As soon as the team can switch to a safer source, replace the example value with an empty placeholder and provide the credential through an ignored local `.env` or a deployment secret manager. Removing it from the latest file does not erase it from Git history; coordinate history cleanup if required. Never expose the client secret in a `VITE_*` variable or frontend bundle.

## Better Auth References

- [Email and password authentication](https://www.better-auth.com/docs/authentication/email-password)
- [OAuth and social sign-in](https://www.better-auth.com/docs/concepts/oauth)
- [Better Auth API concepts](https://www.better-auth.com/docs/concepts/api)
- [Better Auth plugin endpoints and hooks](https://better-auth.com/docs/concepts/plugins)
- [Brevo API key setup](https://developers.brevo.com/docs/api-key-authentication)
- [Brevo transactional email API](https://developers.brevo.com/reference/send-transac-email)
