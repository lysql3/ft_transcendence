import type { PrismaClient } from '../src/generated/prisma/client.js';

export async function seedLanguages(prisma: Pick<PrismaClient, 'language'>) {
  for (const name of ['python', 'cpp', 'javascript']) {
    await prisma.language.upsert({
      where: { name },
      update: {},
      create: { name },
    });
    console.log(`Language "${name}" ready`);
  }
}
