import { config } from 'dotenv';
import * as path from 'node:path';
import { betterAuth } from 'better-auth';
import { prismaAdapter } from 'better-auth/adapters/prisma';
import { username } from 'better-auth/plugins/username';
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
    },
    user: {
      deleteUser: { enabled: true },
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
            github: {
              clientId: githubClientId,
              clientSecret: githubClientSecret,
            },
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
