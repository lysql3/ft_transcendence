import { mkdir, readFile, writeFile, rm } from 'fs/promises';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateProblemDto } from './dto/create-problem.dto.js';
import { ListProblemsQueryDto } from './dto/list-problems-query.dto.js';
import { UpdateProblemFieldsDto } from './dto/update-problem.dto.js';
import { TestCaseFieldsDto } from './dto/create-problem.dto.js';
import {
	ConflictException,
	NotFoundException,
	BadRequestException,
	Injectable
} from '@nestjs/common';
import { basename, dirname, join } from 'path/posix';
import { Prisma, type Problem } from '../generated/prisma/client.js';
import { createProblem, PROBLEM_DATA_DIR as DATA_DIR } from './create-problem.js';

type ProblemListItem = Pick<
  Problem,
  'id' | 'title' | 'slug' | 'difficulty' | 'tags' | 'createdAt'
> & {
  solvingPercentage: number | null;
  solved: boolean | null;
};

@Injectable()
export class ProblemService {
	constructor(private readonly prisma: PrismaService) {}

	async create(dto: CreateProblemDto) {
		try {
			return await createProblem(this.prisma, dto);
		} catch (error) {
			if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
				throw new BadRequestException(`Slug "${dto.slug}" already exists`);
			}
			throw error;
		}
	}

	async findAll(query: ListProblemsQueryDto, userId?: string) {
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

	  const solved = userId === undefined
		? Prisma.sql`NULL::boolean`
		: Prisma.sql`COALESCE(stats."solved", false)`;

	  const [items, counts] = await this.prisma.$transaction([
		this.prisma.$queryRaw<ProblemListItem[]>`
		  SELECT p."id", p."title", p."slug", p."difficulty", p."tags", p."createdAt",
			stats."solvingPercentage", ${solved} AS "solved"
		  FROM "Problem" AS p
		  LEFT JOIN (
			SELECT "problemId",
			  COUNT(DISTINCT "userId") FILTER (WHERE "status" = 'accepted')::double precision
				/ COUNT(DISTINCT "userId") AS "solvingPercentage",
			  BOOL_OR("status" = 'accepted' AND "userId" = ${userId ?? null}::text) AS "solved"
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

	async update(id: number, dto: UpdateProblemFieldsDto) {
		const problem = await this.findById(id);

		const data: Prisma.ProblemUpdateInput = {};
		if (dto.title !== undefined) data.title = dto.title;
		if (dto.difficulty !== undefined) data.difficulty = dto.difficulty;
		if (dto.tags !== undefined) data.tags = dto.tags;

		if (dto.description !== undefined) {
			await writeFile(join(DATA_DIR, problem.descriptionPath), dto.description, 'utf-8');
		}

		return this.prisma.problem.update({
			where: { id },
			data,
			include: { testCases: true },
		});
	}

	async remove(id: number) {
		const problem = await this.prisma.problem.findUnique({
			where: { id },
			include: { _count: { select: { submissions: true, rooms: true } } },
		});
		if (!problem) throw new NotFoundException(`Problem ${id} not found`);

		if (problem._count.submissions > 0 || problem._count.rooms > 0) {
			throw new ConflictException(
				`Problem ${id} is used by submissions or matches and cannot be deleted`,
			);
		}

		await this.prisma.problem.delete({ where: { id } });
		await rm(join(DATA_DIR, dirname(problem.descriptionPath)), { recursive: true, force: true });

		return { message: `Problem ${id} deleted` };
	}

	async addTestCase(problemId: number, dto: TestCaseFieldsDto) {
		const problem = await this.findById(problemId);
		const folder = dirname(problem.descriptionPath);

		const existing = await this.prisma.testCase.findMany({
			where: { problemId },
			select: { inputPath: true },
		});
		const next =
			Math.max(0, ...existing.map((tc) => Number(basename(tc.inputPath, '.in')))) + 1;

		const inputPath = `${folder}/tests/${next}.in`;
		const outputPath = `${folder}/tests/${next}.out`;

		await mkdir(join(DATA_DIR, folder, 'tests'), { recursive: true });
		await writeFile(join(DATA_DIR, inputPath), dto.input, 'utf-8');
		await writeFile(join(DATA_DIR, outputPath), dto.expectedOutput, 'utf-8');

		return this.prisma.testCase.create({
			data: {
				problemId,
				inputPath,
				outputPath,
				isHidden: dto.isHidden ?? true,
			},
		});
	}

	async removeTestCase(problemId: number, testCaseId: number) {
		await this.findById(problemId);

		const testCase = await this.prisma.testCase.findFirst({
			where: { id: testCaseId, problemId },
		});
		if (!testCase) throw new NotFoundException(`Test case ${testCaseId} not found`);

		const count = await this.prisma.testCase.count({ where: { problemId } });
		if (count <= 1) {
			throw new BadRequestException('A problem must keep at least one test case');
		}

		await this.prisma.testCase.delete({ where: { id: testCaseId } });
		await rm(join(DATA_DIR, testCase.inputPath), { force: true });
		await rm(join(DATA_DIR, testCase.outputPath), { force: true });

		return { message: `Test case ${testCaseId} deleted` };
	}

	private async findById(id: number) {
		const problem = await this.prisma.problem.findUnique({ where: { id } });
		if (!problem) throw new NotFoundException(`Problem ${id} not found`);
		return problem;
	}
}
