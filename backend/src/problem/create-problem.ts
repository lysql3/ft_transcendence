import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path/posix';
import type { PrismaClient } from '../generated/prisma/client.js';
import type { CreateProblemDto } from './dto/create-problem.dto.js';

export const PROBLEM_DATA_DIR = join(process.cwd(), 'data');

export function createProblem(prisma: PrismaClient, dto: CreateProblemDto) {
  const folder = join('problems', `${dto.slug}-${randomUUID()}`);
  const descriptionPath = join(folder, 'description.md');
  const testCases = dto.testCases.map(({ input, expectedOutput, isHidden }, index) => ({
    inputPath: join(folder, 'tests', `${index + 1}.in`),
    outputPath: join(folder, 'tests', `${index + 1}.out`),
    input,
    expectedOutput,
    isHidden: isHidden ?? true,
  }));

  return prisma.$transaction(async (tx) => {
    const problem = await tx.problem.create({
      data: {
        title: dto.title,
        slug: dto.slug,
        tags: dto.tags,
        difficulty: dto.difficulty,
        descriptionPath,
        testCases: {
          create: testCases.map(({ inputPath, outputPath, isHidden }) => ({
            inputPath,
            outputPath,
            isHidden,
          })),
        },
      },
      include: { testCases: true },
    });

    // Do not commit DB paths until all their files have been written.
    try {
      await mkdir(join(PROBLEM_DATA_DIR, folder, 'tests'), { recursive: true });
      await writeFile(join(PROBLEM_DATA_DIR, descriptionPath), dto.description, 'utf-8');
      for (const { inputPath, outputPath, input, expectedOutput } of testCases) {
        await writeFile(join(PROBLEM_DATA_DIR, inputPath), input, 'utf-8');
        await writeFile(join(PROBLEM_DATA_DIR, outputPath), expectedOutput, 'utf-8');
      }
    } catch (error) {
      await rm(join(PROBLEM_DATA_DIR, folder), { recursive: true, force: true });
      throw error;
    }

    return problem;
  });
}
