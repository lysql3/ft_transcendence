import { readFile } from 'fs/promises';
import { PrismaService } from '../prisma/prisma.service.js';
import { ListProblemsQueryDto } from './dto/list-problems-query.dto.js';
import { Injectable, NotFoundException } from '@nestjs/common';
import { join } from 'path/posix';
import { Prisma, type Problem } from '../generated/prisma/client.js';
import { PROBLEM_DATA_DIR as DATA_DIR } from './create-problem.js';

type ProblemListItem = Pick<
  Problem,
  'id' | 'title' | 'slug' | 'difficulty' | 'tags' | 'createdAt'
> & {
  solvingPercentage: number | null;
  solved: boolean;
};

@Injectable()
export class ProblemService {
	constructor(private readonly prisma: PrismaService) {}

	async findAll(query: ListProblemsQueryDto, userId: string) {
	  const page = query.page ?? 1;
	  const limit = query.limit ?? 20;

	  const filters: Prisma.Sql[] = [];
	  if (query.difficulty) {
		filters.push(Prisma.sql`"difficulty" = ${query.difficulty}`);
	  }
	  if (query.tag) {
		filters.push(Prisma.sql`EXISTS (
		  SELECT 1 FROM unnest("tags") AS problem_tag(tag)
		  WHERE LOWER(problem_tag.tag) = LOWER(${query.tag})
		)`);
	  }

	  const search = query.search?.trim();
	  if (search) {
		filters.push(Prisma.sql`"title" ILIKE ${`%${search}%`}`);
	  }

	  const where = filters.length
		? Prisma.sql`WHERE ${Prisma.join(filters, ' AND ')}`
		: Prisma.empty;

	  const defaultOrder =
		query.sortBy === 'solveRate' || query.sortBy === 'status' ? 'desc' : 'asc';
	  const direction =
		(query.sortOrder ?? defaultOrder) === 'desc'
		  ? Prisma.sql`DESC`
		  : Prisma.sql`ASC`;

	  let orderBy = Prisma.sql`"createdAt" DESC, "id" DESC`;

	  if (query.sortBy === 'title') {
		orderBy = Prisma.sql`LOWER("title") ${direction}, "id" ASC`;
	  } else if (query.sortBy === 'difficulty') {
		orderBy = Prisma.sql`
		  CASE "difficulty" WHEN 'easy' THEN 1 WHEN 'medium' THEN 2 WHEN 'hard' THEN 3 END
		  ${direction} NULLS LAST, LOWER("title") ASC, "id" ASC
		`;
	  } else if (query.sortBy === 'solveRate') {
		orderBy = Prisma.sql`
		  "solvingPercentage" ${direction} NULLS LAST, LOWER("title") ASC, "id" ASC
		`;
	  } else if (query.sortBy === 'status') {
		orderBy = Prisma.sql`
		  "solved" ${direction} NULLS LAST, LOWER("title") ASC, "id" ASC
		`;
	  }

	  const [items, counts] = await this.prisma.$transaction([
		this.prisma.$queryRaw<ProblemListItem[]>`
		  SELECT p."id", p."title", p."slug", p."difficulty", p."tags", p."createdAt",
			stats."solvingPercentage", COALESCE(stats."solved", false) AS "solved"
		  FROM "Problem" AS p
		  LEFT JOIN (
			SELECT "problemId",
			  COUNT(DISTINCT "userId") FILTER (WHERE "status" = 'accepted')::double precision
				/ COUNT(DISTINCT "userId") AS "solvingPercentage",
			  BOOL_OR("status" = 'accepted' AND "userId" = ${userId}::text) AS "solved"
			FROM "Submission"
			GROUP BY "problemId"
		  ) AS stats ON stats."problemId" = p."id"
		  ${where}
		  ORDER BY ${orderBy}
		  LIMIT ${limit} OFFSET ${(page - 1) * limit}
		`,
		this.prisma.$queryRaw<{ total: bigint }[]>`
		  SELECT COUNT(*) AS total FROM "Problem" ${where}
		`,
	  ]);

	  return { items, total: Number(counts[0].total), page, limit };
	}
	async findOneBySlug(slug: string, userId?: string) {
		const problem = await this.prisma.problem.findUnique({
			where: { slug },
			include: { testCases: { orderBy: { id: 'asc' } } },
		});
		if (!problem) throw new NotFoundException(`Problem "${slug}" not found`);

		const { descriptionPath, testCases, ...meta } = problem;
		const visible = testCases.filter((tc) => !tc.isHidden);
		const accepted = userId === undefined ? null : await this.prisma.submission.findFirst({
			where: { problemId: problem.id, userId, status: 'accepted' },
			select: { id: true },
		});

		return {
			...meta,
			solved: userId === undefined ? null : accepted !== null,
			description: await readFile(join(DATA_DIR, descriptionPath), 'utf-8'),
			// only visible tests are exposed, hidden ones never leave the server
			visibleTestCases: await Promise.all(
				visible.map(async (tc) => ({
					id: tc.id,
					input: await readFile(join(DATA_DIR, tc.inputPath), 'utf-8'),
					expectedOutput: await readFile(join(DATA_DIR, tc.outputPath), 'utf-8'),
				})),
			),
			hiddenTestCount: testCases.length - visible.length,
		};
	}

	async loadAllTestCases(problemId: number) {
		const testCases = await this.prisma.testCase.findMany({
			where: { problemId },
			orderBy: { id: 'asc' },
		});

		return Promise.all(
			testCases.map(async (tc) => ({
				id: tc.id,
				isHidden: tc.isHidden,
				input: await readFile(join(DATA_DIR, tc.inputPath), 'utf-8'),
				expectedOutput: await readFile(join(DATA_DIR, tc.outputPath), 'utf-8'),
			})),
		);
	}
}
