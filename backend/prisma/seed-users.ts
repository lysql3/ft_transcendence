import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import { hashPassword } from 'better-auth/crypto';
import { isEmail } from 'class-validator';
import type { Prisma, PrismaClient } from '../src/generated/prisma/client.js';

type SeedUser = {
  email: string;
  name: string;
  username: string;
  password?: string;
};

const practiceSolutions = new Map([
  ['absolute-value', 'print(abs(int(input())))'],
  ['minimum-of-two', 'print(min(map(int, input().split())))'],
  ['sum-of-two', 'print(sum(map(int, input().split())))'],
  ['maximum-of-two', 'print(max(map(int, input().split())))'],
  ['even-or-odd', 'print("even" if int(input()) % 2 == 0 else "odd")'],
]);

function usernameFrom(value: string) {
  const username = value.normalize('NFKD').toLowerCase()
    .replace(/\p{Mark}/gu, '')
    .replace(/[^a-z0-9]+/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, 20);
  return username.length >= 3 && username !== 'leaderboard' ? username : '';
}

function configuredUsers() {
  const users: SeedUser[] = [];
  const emails = new Set<string>();

  for (let index = 1; index <= 10; index++) {
    const prefix = `SEED_USER_${index}`;
    const email = process.env[`${prefix}_EMAIL`]?.trim().toLowerCase();
    const name = process.env[`${prefix}_NAME`]?.trim();
    const password = process.env[`${prefix}_PASSWORD`] || undefined;
    if (!email && !name && !password) continue;

    if (!email || !isEmail(email)) {
      throw new Error(`${prefix}_EMAIL must contain a valid email address.`);
    }
    if (emails.has(email)) {
      throw new Error(`${prefix}_EMAIL duplicates an earlier seed slot.`);
    }
    if (name && name.length > 100) {
      throw new Error(`${prefix}_NAME must contain at most 100 characters.`);
    }
    if (password && (password.length < 8 || password.length > 128)) {
      throw new Error(`${prefix}_PASSWORD must contain 8 to 128 characters.`);
    }

    const emailName = email.slice(0, email.lastIndexOf('@'));
    users.push({
      email,
      name: name || emailName,
      username: usernameFrom(name || emailName) || usernameFrom(emailName) || 'player',
      password,
    });
    emails.add(email);
  }

  return users;
}

async function createUser(tx: Prisma.TransactionClient, user: SeedUser) {
  const existing = await tx.user.findFirst({
    where: { email: { equals: user.email, mode: 'insensitive' } },
    select: { id: true },
  });
  if (existing) return;

  const id = randomUUID();
  let username = user.username;
  for (let suffix = 2; ; suffix++) {
    const { count } = await tx.user.createMany({
      data: { id, email: user.email, name: user.name, username },
      skipDuplicates: true,
    });
    if (count) break;

    // An account can also be created through signup while this seed is running.
    const signedUp = await tx.user.findUnique({ where: { email: user.email }, select: { id: true } });
    if (signedUp) return;
    const ending = `_${suffix}`;
    username = user.username.slice(0, 20 - ending.length) + ending;
  }

  await tx.account.create({
    data: {
      id: randomUUID(),
      userId: id,
      accountId: id,
      providerId: 'credential',
      password: await hashPassword(user.password ?? randomBytes(32).toString('base64url')),
    },
  });
  await tx.userProfile.create({
    data: { userId: id, elo: user.password ? undefined : randomInt(800, 1801) },
  });

  return id;
}

async function seedPracticeProgress(tx: Prisma.TransactionClient, userIds: string[]) {
  const problems = await tx.problem.findMany({
    where: { slug: { in: [...practiceSolutions.keys()] } },
    select: { id: true, slug: true },
  });
  if (!problems.length) return;

  const language = await tx.language.findUniqueOrThrow({ where: { name: 'python' } });
  const submissions: Prisma.SubmissionCreateManyInput[] = [];
  const seededAt = new Date();

  for (const userId of userIds) {
    const available = [...problems];
    const solvedCount = randomInt(1, available.length + 1);

    for (let day = 0; day < solvedCount; day++) {
      const [problem] = available.splice(randomInt(available.length), 1);
      const codeContent = practiceSolutions.get(problem.slug);
      if (codeContent === undefined) continue;

      const createdAt = new Date(seededAt);
      createdAt.setUTCDate(createdAt.getUTCDate() - day);
      submissions.push({
        userId,
        problemId: problem.id,
        languageId: language.id,
        codeContent,
        status: 'accepted',
        createdAt,
      });
    }
  }

  await tx.submission.createMany({ data: submissions });
}

export async function seedUsers(prisma: PrismaClient): Promise<number> {
  const users = configuredUsers();
  if (users.length === 0) return 0;

  return prisma.$transaction(async (tx) => {
    await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('ft_transcendence:user-seed'))`;
    const showcaseIds: string[] = [];
    let created = 0;

    for (const user of users) {
      const userId = await createUser(tx, user);
      if (!userId) continue;

      created++;
      if (!user.password) showcaseIds.push(userId);
    }

    if (showcaseIds.length) await seedPracticeProgress(tx, showcaseIds);
    return created;
  }, { timeout: 30_000 });
}
