import { PrismaClient } from '../src/generated/prisma/client.js';
import { PrismaPg } from '@prisma/adapter-pg';
import { seedLanguages } from './seed-languages.js';

const prisma = new PrismaClient({
	adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

seedLanguages(prisma)
.then(() => console.log('Seed done'))
.catch((e) => {
	console.error('Seed failed:', e);
	process.exitCode = 1;
})
.finally(() => prisma.$disconnect());
