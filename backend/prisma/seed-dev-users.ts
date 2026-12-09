import { randomUUID } from 'node:crypto';
import { PrismaPg } from '@prisma/adapter-pg';
import { hashPassword } from 'better-auth/crypto';
import { Prisma, PrismaClient } from '../src/generated/prisma/client.js';
import { seedLanguages } from './seed-languages.js';

class SeedError extends Error {}

type Player = {
  id?: string;
  name: string;
  username: string;
  email: string;
  password?: string;
  elo: number;
};

const friends = [
  { name: 'Mira Chen', username: 'dev_mira', elo: 950, solved: 0 },
  { name: 'Leon Okafor', username: 'dev_leon', elo: 1280, solved: 2 },
  { name: 'Zara Haddad', username: 'dev_zara', elo: 1710, solved: 5 },
];

const solutions = [
  { slug: 'absolute-value', code: 'print(abs(int(input())))' },
  { slug: 'minimum-of-two', code: 'print(min(map(int, input().split())))' },
  { slug: 'sum-of-two', code: 'print(sum(map(int, input().split())))' },
  { slug: 'maximum-of-two', code: 'print(max(map(int, input().split())))' },
  { slug: 'even-or-odd', code: 'print("even" if int(input()) % 2 == 0 else "odd")' },
];

function demoEmail(username: string) {
  return `${username}@ft-tra.example.test`;
}

function validatePassword(password: string | undefined, variable: string) {
  if (!password || password.length < 8 || password.length > 128) {
    throw new SeedError(`${variable} must contain a password of 8 to 128 characters.`);
  }
  return password;
}

function configuredPlayer(index: number): Player {
  const emailVariable = `DEV_SEED_USER_${index}_EMAIL`;
  const passwordVariable = `DEV_SEED_USER_${index}_PASSWORD`;
  const email = process.env[emailVariable]?.trim().toLowerCase();
  if (!email || email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new SeedError(`${emailVariable} must contain a valid email address.`);
  }

  return {
    name: `Dev Player ${index}`,
    username: `dev_player_${index}`,
    email,
    password: validatePassword(process.env[passwordVariable], passwordVariable),
    elo: 1000,
  };
}

async function seedPlayer(tx: Prisma.TransactionClient, player: Player) {
  const existing = await tx.user.findUnique({
    where: { email: player.email },
    select: { id: true },
  });
  if (existing && player.id && existing.id !== player.id) {
    throw new SeedError(`The reserved email for ${player.username} is already in use.`);
  }

  const userId = existing?.id ?? player.id ?? randomUUID();
  if (!existing) {
    const takenUsername = await tx.user.findUnique({
      where: { username: player.username },
      select: { id: true },
    });
    const username = takenUsername
      ? `${player.username.slice(0, 11)}_${randomUUID().slice(0, 8)}`
      : player.username;
    await tx.user.create({
      data: { id: userId, name: player.name, email: player.email, username },
    });
  }

  await tx.userProfile.upsert({
    where: { userId },
    create: { userId, elo: player.elo },
    update: {},
  });

  // An existing personal account keeps its original sign-in methods.
  if (player.password && (!existing || player.id)) {
    const credential = await tx.account.findFirst({
      where: { userId, providerId: 'credential' },
      select: { id: true },
    });
    if (!credential) {
      await tx.account.create({
        data: {
          id: randomUUID(),
          userId,
          accountId: userId,
          providerId: 'credential',
          password: await hashPassword(player.password),
        },
      });
    }
  }
  return userId;
}

async function makeFriends(tx: Prisma.TransactionClient, first: string, second: string) {
  const existing = await tx.friendship.findFirst({
    where: {
      OR: [
        { requesterId: first, addresseeId: second },
        { requesterId: second, addresseeId: first },
      ],
    },
  });
  if (!existing) {
    await tx.friendship.create({
      data: { requesterId: first, addresseeId: second, status: 'accepted' },
    });
  } else if (existing.status !== 'accepted') {
    await tx.friendship.update({ where: { id: existing.id }, data: { status: 'accepted' } });
  }
}

async function seedDevUsers() {
  const first = configuredPlayer(1);
  const second = configuredPlayer(2);
  if (first.email === second.email || friends.some(({ username }) =>
    [first.email, second.email].includes(demoEmail(username)))) {
    throw new SeedError('Use two distinct emails outside the reserved demo addresses.');
  }
  const fakePassword = process.env.DEV_SEED_FAKE_PASSWORD || undefined;
  if (fakePassword) validatePassword(fakePassword, 'DEV_SEED_FAKE_PASSWORD');

  const prisma = new PrismaClient({
    adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
  });
  try {
    await prisma.$transaction(async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext('ft_transcendence:dev-user-seed'))`;
      const problems = await tx.problem.findMany({
        where: { slug: { in: solutions.map(({ slug }) => slug) } },
        select: { id: true, slug: true },
      });
      const problemIds = new Map(problems.map(({ id, slug }) => [slug, id]));
      const solvedProblems = solutions.map(({ slug, code }) => {
        const problemId = problemIds.get(slug);
        if (problemId === undefined) throw new SeedError(`Seed the ${slug} challenge first.`);
        return { problemId, codeContent: code };
      });

      await seedLanguages(tx);
      const python = await tx.language.findUniqueOrThrow({ where: { name: 'python' } });

      const firstId = await seedPlayer(tx, first);
      const secondId = await seedPlayer(tx, second);
      await makeFriends(tx, firstId, secondId);

      for (const friend of friends) {
        const userId = await seedPlayer(tx, {
          ...friend,
          id: `dev-seed-${friend.username}`,
          email: demoEmail(friend.username),
          password: fakePassword,
        });
        await makeFriends(tx, firstId, userId);
        await makeFriends(tx, secondId, userId);

        if (friend.solved === 0) continue;
        const targetProblems = solvedProblems.slice(0, friend.solved);
        const accepted = await tx.submission.findMany({
          where: { userId, status: 'accepted', problemId: { in: targetProblems.map(({ problemId }) => problemId) } },
          select: { problemId: true },
        });
        const acceptedIds = new Set(accepted.map(({ problemId }) => problemId));
        const missing = targetProblems.filter(({ problemId }) => !acceptedIds.has(problemId));
        if (missing.length > 0) {
          await tx.submission.createMany({
            data: missing.map((problem) => ({
              ...problem,
              userId,
              languageId: python.id,
              status: 'accepted',
            })),
          });
        }
      }
    }, { timeout: 30_000 });
    console.log('Development accounts, friendships, and challenge progress are ready.');
  } finally {
    await prisma.$disconnect();
  }
}

if (process.env.NODE_ENV === 'development' && process.env.DEV_SEED_USERS === '1') {
  try {
    await seedDevUsers();
  } catch (error) {
    if (error instanceof SeedError) console.error(error.message);
    else if (error instanceof Prisma.PrismaClientKnownRequestError) {
      console.error(`Development user seed failed with Prisma error ${error.code}.`);
    } else console.error('Development user seed failed. Check the development database connection.');
    process.exitCode = 1;
  }
}
