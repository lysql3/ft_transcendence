import 'reflect-metadata';
import { readdir, readFile } from 'node:fs/promises';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { Prisma, type PrismaClient } from '../src/generated/prisma/client.js';
import { createProblem } from '../src/problem/create-problem.js';
import { CreateProblemDto } from '../src/problem/dto/create-problem.dto.js';

const fixtureDirectory = new URL('../../scripts/problem-seeds/', import.meta.url);

async function readFixture(filename: string) {
  const input: unknown = JSON.parse(await readFile(new URL(filename, fixtureDirectory), 'utf-8'));
  if (!input || typeof input !== 'object' || Array.isArray(input)) {
    throw new Error(`Problem fixture ${filename} must contain an object.`);
  }

  const problem = plainToInstance(CreateProblemDto, input);
  const errors = await validate(problem, { whitelist: true, forbidNonWhitelisted: true });
  if (errors.length > 0 || filename !== `${problem.slug}.json`) {
    throw new Error(`Problem fixture ${filename} has invalid fields or a mismatched slug.`);
  }

  return problem;
}

export async function seedProblems(prisma: PrismaClient) {
  const filenames = (await readdir(fixtureDirectory)).filter((name) => name.endsWith('.json')).sort();
  if (filenames.length === 0) throw new Error('No bundled problem fixtures found.');

  const problems = await Promise.all(filenames.map(readFixture));
  for (const problem of problems) {
    const where = { slug: problem.slug };
    if (await prisma.problem.findUnique({ where, select: { id: true } })) continue;

    try {
      await createProblem(prisma, problem);
    } catch (error) {
      // Another startup can insert this fixture while we wait for the database.
      if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
        throw error;
      }
      if (!(await prisma.problem.findUnique({ where, select: { id: true } }))) throw error;
    }
  }

  return problems.length;
}
