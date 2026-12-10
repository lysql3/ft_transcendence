import { config } from 'dotenv';
import * as path from 'node:path';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { username } from 'better-auth/plugins/username';
import { githubWithDevSeedLink } from './auth/dev-seed-github.js';
import { emailTwoFactor } from './auth/email-two-factor.js';
import { PrismaClient } from './generated/prisma/client.js';

config({ path: path.resolve(process.cwd(), '../.env') });

const betterAuthSecret = process.env.BETTER_AUTH_SECRET;
if (!betterAuthSecret) {
  throw new Error('BETTER_AUTH_SECRET is required');
}

const githubClientId = process.env.GITHUB_CLIENT_ID;
const githubClientSecret = process.env.GITHUB_CLIENT_SECRET;
if (Boolean(githubClientId) !== Boolean(githubClientSecret)) {
  throw new Error('GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET must both be set');
}

export const createAuth = (prisma: PrismaClient) => {
  const frontendUrl = process.env.FRONTEND_URL ?? 'http://localhost:5173';
  const skipEmailTwoFactor =
    process.env.NODE_ENV === 'development' && process.env.DEV_SKIP_OTP === '1';
  const githubAvatars = new WeakMap<
    Request,
    { userId: string; accountId: string; image: string }
  >();

  return betterAuth({
    database: prismaAdapter(prisma, {
      provider: 'postgresql',
    }),
    databaseHooks: {
      user: {
        create: {
          after: async (user) => {
            await prisma.userProfile.create({ data: { userId: user.id } });
          },
        },
      },
      account: {
        create: {
          after: async ({ providerId, userId, accountId }, ctx) => {
            if (providerId !== 'github' || !ctx?.request) return;

            const avatar = githubAvatars.get(ctx.request);
            githubAvatars.delete(ctx.request);
            if (avatar?.userId !== userId || avatar.accountId !== accountId)
              return;

            try {
              await prisma.user.updateMany({
                where: { id: userId, OR: [{ image: null }, { image: '' }] },
                data: { image: avatar.image },
              });
            } catch {
              ctx.context.logger.warn('Could not import GitHub avatar');
            }
          },
        },
      },
    },
    user: {
      deleteUser: { enabled: true },
      validateUserInfo: ({ user, source }, ctx) => {
        if (
          source.action !== 'link-account' ||
          source.oauth?.providerId !== 'github' ||
          !ctx.request ||
          !user.id ||
          !user.image
        )
          return;

        const githubId = source.oauth.profile?.id;
        if (typeof githubId !== 'number' && typeof githubId !== 'string') return;

        // Apply the avatar only after Better Auth creates the matching link.
        githubAvatars.set(ctx.request, {
          userId: user.id,
          accountId: String(githubId),
          image: user.image,
        });
      },
    },
    secret: betterAuthSecret,
    baseURL: process.env.BETTER_AUTH_URL ?? 'http://localhost:3000',
    trustedOrigins: [frontendUrl, 'http://10.11.43.114:5173'],

    emailAndPassword: {
      enabled: true,
    },

    ...(githubClientId && githubClientSecret
      ? {
          socialProviders: {
            github: githubWithDevSeedLink(prisma, {
              clientId: githubClientId,
              clientSecret: githubClientSecret,
            }),
          },
        }
      : {}),

    plugins: [
      username({
        minUsernameLength: 3,
        maxUsernameLength: 20,
      }),
      ...(skipEmailTwoFactor ? [] : [emailTwoFactor(prisma, frontendUrl)]),
    ],
  });
};
