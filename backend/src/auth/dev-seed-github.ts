import { verifyPassword } from 'better-auth/crypto';
import { github } from 'better-auth/social-providers';
import type { PrismaClient } from '../generated/prisma/client.js';

type GitHubOptions = Parameters<typeof github>[0];

export function githubWithDevSeedLink(prisma: PrismaClient, options: GitHubOptions): GitHubOptions {
  if (process.env.NODE_ENV !== 'development' || process.env.DEV_SEED_USERS !== '1') {
    return options;
  }

  const seedPasswords = new Map([
    [process.env.DEV_SEED_USER_1_EMAIL?.trim().toLowerCase(), process.env.DEV_SEED_USER_1_PASSWORD],
    [process.env.DEV_SEED_USER_2_EMAIL?.trim().toLowerCase(), process.env.DEV_SEED_USER_2_PASSWORD],
  ]);
  const provider = github(options);

  return {
    ...options,
    async getUserInfo(tokens) {
      const identity = await provider.getUserInfo(tokens);
      const email = identity?.user.email?.toLowerCase();
      const githubId = identity?.data.id;
      const password = seedPasswords.get(email);
      if (identity?.user.emailVerified !== true || !email || !password || !githubId) {
        return identity;
      }

      const linked = await prisma.account.findFirst({
        where: { providerId: 'github', accountId: String(githubId) },
        select: { id: true },
      });
      if (linked) return identity;

      const user = await prisma.user.findUnique({
        where: { email, emailVerified: false },
        select: {
          id: true,
          accounts: {
            where: { providerId: 'credential' },
            select: { id: true, accountId: true, password: true },
          },
        },
      });
      const credential = user?.accounts.find(({ accountId }) => accountId === user.id);
      if (!user || !credential?.password) return identity;

      const matches = await verifyPassword({ hash: credential.password, password }).catch(() => false);
      if (!matches) return identity;

      // Keep verification bound to the same email and credential through the write.
      await prisma.user.updateMany({
        where: {
          id: user.id,
          email,
          emailVerified: false,
          accounts: { some: { ...credential, providerId: 'credential' } },
        },
        data: { emailVerified: true },
      });
      return identity;
    },
  };
}
