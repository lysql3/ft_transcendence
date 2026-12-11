import type { PrismaClient } from '../src/generated/prisma/client.js';

export async function seedLanguages(prisma: Pick<PrismaClient, 'language'>) {
  await prisma.language.createMany({
    data: ['python', 'cpp', 'javascript'].map((name) => ({ name })),
    skipDuplicates: true,
  });
}
