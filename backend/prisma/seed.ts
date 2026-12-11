import { config } from 'dotenv';
import { fileURLToPath } from 'node:url';
import { Prisma, PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import { seedLanguages } from './seed-languages.js';
import { seedProblems } from './seed-problems.js';
import { seedUsers } from './seed-users.js';

config({ path: fileURLToPath(new URL('../../.env', import.meta.url)), quiet: true });

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

try {
  await seedLanguages(prisma);
  const problemCount = await seedProblems(prisma);
  const createdUsers = await seedUsers(prisma);
  console.log(`Seed complete. ${problemCount} bundled problems available, ${createdUsers} users created.`);
} catch (error) {
  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    console.error(`Seed failed with database error ${error.code}.`);
  } else if (error instanceof Error && !error.name.startsWith('PrismaClient')) {
    console.error(`Seed failed. ${error.message}`);
  } else {
    console.error('Seed failed. Check the database and seed configuration.');
  }
  process.exitCode = 1;
} finally {
  await prisma.$disconnect();
}
