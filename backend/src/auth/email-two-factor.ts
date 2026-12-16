import {
  createHmac,
  randomInt,
  randomUUID,
  timingSafeEqual,
} from 'node:crypto';
import type { BetterAuthPlugin } from 'better-auth';
import {
  APIError,
  createAuthEndpoint,
  createAuthMiddleware,
} from 'better-auth/api';
import {
  deleteSessionCookie,
  expireCookie,
  setSessionCookie,
} from 'better-auth/cookies';
import type { PrismaClient } from '../generated/prisma/client.js';
import { createBrevoOtpSender, emailOtpPeriodMinutes } from './brevo.js';

const challengeSeconds = 10 * 60;
const resendDelayMs = 30_000;
const maxAttempts = 5;
const challengeIdentifier = 'email-two-factor';
const passwordPaths = new Set([
  '/sign-in/email',
  '/sign-in/username',
  '/sign-up/email',
]);
const successSchema = {
  type: 'object' as const,
  properties: { status: { type: 'boolean', example: true } },
  required: ['status'],
};
const verifyCodeBody = {
  required: true,
  content: { 'application/json': { schema: {
    type: 'object' as const,
    required: ['code'],
    properties: { code: { type: 'string', pattern: '^[0-9]{6}$', example: '012345' } },
  } } },
};

type AuthContext = Parameters<typeof setSessionCookie>[0];

type ChallengeState = {
  userId: string;
  email: string;
  dontRememberMe: boolean;
  attempts: number;
  codeDigest?: string;
  codeExpiresAt?: number;
  nextSendAt?: number;
};

function getChallengeCookie(ctx: AuthContext) {
  return ctx.context.createAuthCookie('email_2fa', {
    maxAge: challengeSeconds,
  });
}

function invalidChallenge() {
  return new APIError('UNAUTHORIZED', {
    code: 'INVALID_TWO_FACTOR_COOKIE',
    message: 'Start a new sign-in to request a code.',
  });
}

function attemptsExceeded() {
  return new APIError('TOO_MANY_REQUESTS', {
    code: 'TWO_FACTOR_ATTEMPTS_EXCEEDED',
    message: 'Start a new sign-in after too many incorrect codes.',
  });
}

function digestCode(secret: string, challengeId: string, code: string) {
  return createHmac('sha256', secret)
    .update(`email-two-factor:${challengeId}:${code}`)
    .digest();
}

export function emailTwoFactor(prisma: PrismaClient, frontendUrl: string) {
  const sendEmailOtp = createBrevoOtpSender(process.env);
  const verificationPage = new URL('/two-factor', frontendUrl).toString();

  async function loadChallenge(ctx: AuthContext) {
    const cookie = getChallengeCookie(ctx);
    const id = await ctx.getSignedCookie(cookie.name, ctx.context.secret);
    if (!id) throw invalidChallenge();

    const record = await prisma.verification.findUnique({
      where: { id, identifier: challengeIdentifier },
    });
    if (!record || record.expiresAt.getTime() <= Date.now()) {
      expireCookie(ctx, cookie);
      throw invalidChallenge();
    }

    const state = JSON.parse(record.value) as ChallengeState;
    if (state.attempts >= maxAttempts) throw attemptsExceeded();

    return {
      state,
      id,
      where: {
        id,
        value: record.value,
        expiresAt: { gt: new Date() },
      },
      expiresAt: record.expiresAt.getTime(),
    };
  }

  function changedChallenge() {
    return new APIError('CONFLICT', {
      code: 'TWO_FACTOR_CHALLENGE_CHANGED',
      message: 'The sign-in challenge changed. Please try again.',
    });
  }

  return {
    id: 'mandatory-email-two-factor',
    rateLimit: [
      {
        pathMatcher: (path) => path === '/two-factor/send-otp',
        window: 60,
        max: 3,
      },
      {
        pathMatcher: (path) => path === '/two-factor/verify-otp',
        window: 10,
        max: 5,
      },
    ],
    hooks: {
      after: [
        {
          matcher: (ctx) =>
            passwordPaths.has(ctx.path ?? '') ||
            ctx.path === '/callback/:id' ||
            ctx.path === '/sign-in/social',
          handler: createAuthMiddleware(async (ctx) => {
            const pending = ctx.context.newSession;
            if (!pending) return;

            // Discard Better Auth's first-factor session before sending anything
            // to the client, including on the OAuth redirect.
            deleteSessionCookie(ctx);
            ctx.context.setNewSession(null);
            await ctx.context.internalAdapter.deleteSession(
              pending.session.token,
            );

            const id = randomUUID();
            const state: ChallengeState = {
              userId: pending.user.id,
              email: pending.user.email,
              dontRememberMe: ctx.body?.rememberMe === false,
              attempts: 0,
            };
            const now = new Date();
            await prisma.$transaction([
              prisma.verification.deleteMany({
                where: {
                  identifier: challengeIdentifier,
                  expiresAt: { lte: now },
                },
              }),
              prisma.verification.create({
                data: {
                  id,
                  identifier: challengeIdentifier,
                  value: JSON.stringify(state),
                  expiresAt: new Date(now.getTime() + challengeSeconds * 1000),
                },
              }),
            ]);
            const cookie = getChallengeCookie(ctx);
            await ctx.setSignedCookie(
              cookie.name,
              id,
              ctx.context.secret,
              cookie.attributes,
            );
            ctx.setHeader('Cache-Control', 'no-store');

            if (ctx.path === '/callback/:id') {
              ctx.context.responseHeaders?.set('location', verificationPage);
              return;
            }
            ctx.context.responseHeaders?.delete('location');
            return ctx.json({
              twoFactorRedirect: true,
              twoFactorMethods: ['otp'],
            });
          }),
        },
      ],
    },
    endpoints: {
      sendEmailTwoFactorOtp: createAuthEndpoint(
        '/two-factor/send-otp',
        {
          method: 'POST',
          metadata: { openapi: {
            operationId: 'sendEmailTwoFactorOtp',
            tags: ['Email verification code'],
            description: 'Send or resend a six-digit code for the pending sign-in. The browser sends the temporary challenge cookie.',
            responses: {
              '200': { description: 'Code sent', content: { 'application/json': { schema: successSchema } } },
              '401': { description: 'The sign-in challenge is missing or expired' },
              '409': { description: 'The sign-in challenge changed' },
              '429': { description: 'Resend or verification attempt limit reached' },
              '503': { description: 'Email delivery is unavailable' },
            },
          } },
        },
        async (ctx) => {
          const challenge = await loadChallenge(ctx);
          const { id, state, where } = challenge;
          const now = Date.now();

          if (state.nextSendAt && state.nextSendAt > now) {
            throw new APIError(
              'TOO_MANY_REQUESTS',
              {
                code: 'TWO_FACTOR_RESEND_TOO_SOON',
                message: 'Wait before requesting another code.',
              },
              {
                'Retry-After': String(
                  Math.ceil((state.nextSendAt - now) / 1000),
                ),
              },
            );
          }

          const user = await ctx.context.internalAdapter.findUserById(
            state.userId,
          );
          if (!user || user.email !== state.email) throw invalidChallenge();

          const code = randomInt(1_000_000).toString().padStart(6, '0');
          const nextState: ChallengeState = {
            ...state,
            codeDigest: digestCode(ctx.context.secret, id, code).toString(
              'hex',
            ),
            codeExpiresAt: Math.min(
              challenge.expiresAt,
              now + emailOtpPeriodMinutes * 60_000,
            ),
            nextSendAt: now + resendDelayMs,
          };
          const sendValue = JSON.stringify(nextState);
          const updated = await prisma.verification.updateMany({
            where,
            data: { value: sendValue },
          });
          if (!updated.count) throw changedChallenge();

          try {
            if (!sendEmailOtp)
              throw new Error('Brevo email delivery is unconfigured');
            await sendEmailOtp(user.email, code);
          } catch (error) {
            // Keep the previous code usable if a resend fails.
            await prisma.verification.updateMany({
              where: { id, value: sendValue },
              data: {
                value: JSON.stringify({
                  ...state,
                  nextSendAt: nextState.nextSendAt,
                }),
              },
            });
            ctx.context.logger.error('Email two-factor delivery failed', error);
            throw new APIError('SERVICE_UNAVAILABLE', {
              code: 'EMAIL_OTP_DELIVERY_UNAVAILABLE',
              message:
                'Unable to send the sign-in code. Please try again later.',
            });
          }
          return ctx.json({ status: true });
        },
      ),
      verifyEmailTwoFactorOtp: createAuthEndpoint(
        '/two-factor/verify-otp',
        {
          method: 'POST',
          metadata: { openapi: {
            operationId: 'verifyEmailTwoFactorOtp',
            tags: ['Email verification code'],
            description: 'Verify the email code for the pending sign-in, then set the session cookie.',
            requestBody: verifyCodeBody,
            responses: {
              '200': { description: 'Code verified and session cookie set', content: { 'application/json': { schema: successSchema } } },
              '400': { description: 'The code is malformed or expired' },
              '401': { description: 'The code is incorrect or the sign-in challenge is unavailable' },
              '409': { description: 'The sign-in challenge changed' },
              '429': { description: 'Verification attempt limit reached' },
            },
          } },
        },
        async (ctx) => {
          const challenge = await loadChallenge(ctx);
          const { id, state, where } = challenge;
          const code: unknown = ctx.body?.code;
          if (typeof code !== 'string' || !/^\d{6}$/.test(code)) {
            throw new APIError('BAD_REQUEST', {
              code: 'INVALID_CODE',
              message: 'Enter the six-digit code from your email.',
            });
          }
          if (
            !state.codeDigest ||
            !state.codeExpiresAt ||
            state.codeExpiresAt <= Date.now()
          ) {
            throw new APIError('BAD_REQUEST', {
              code: 'OTP_HAS_EXPIRED',
              message: 'Request a new sign-in code.',
            });
          }

          const matches = timingSafeEqual(
            digestCode(ctx.context.secret, id, code),
            Buffer.from(state.codeDigest, 'hex'),
          );
          if (!matches) {
            const attempts = state.attempts + 1;
            const updated = await prisma.verification.updateMany({
              where,
              data: { value: JSON.stringify({ ...state, attempts }) },
            });
            if (!updated.count) throw changedChallenge();
            if (attempts >= maxAttempts) throw attemptsExceeded();
            throw new APIError('UNAUTHORIZED', {
              code: 'INVALID_CODE',
              message: 'The sign-in code is incorrect.',
            });
          }

          const user = await prisma.$transaction(async (tx) => {
            const consumed = await tx.verification.deleteMany({ where });
            if (!consumed.count) throw changedChallenge();

            const [verifiedUser] = await tx.user.updateManyAndReturn({
              where: { id: state.userId, email: state.email },
              data: { emailVerified: true },
            });
            if (!verifiedUser) throw invalidChallenge();

            return verifiedUser;
          });

          const session = await ctx.context.internalAdapter.createSession(
            user.id,
            state.dontRememberMe,
          );
          if (!session) throw new APIError('INTERNAL_SERVER_ERROR');
          await setSessionCookie(ctx, { session, user }, state.dontRememberMe);
          expireCookie(ctx, getChallengeCookie(ctx));
          ctx.setHeader('Cache-Control', 'no-store');
          return ctx.json({ status: true });
        },
      ),
    },
  } satisfies BetterAuthPlugin;
}
