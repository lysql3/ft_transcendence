import { ApiProperty } from '@nestjs/swagger';

class ProblemMetadataDto {
	@ApiProperty({ type: 'integer', example: 1 })
	id: number;

	@ApiProperty({ example: 'Even or Odd' })
	title: string;

	@ApiProperty({ example: 'even-or-odd' })
	slug: string;

	@ApiProperty({ enum: ['easy', 'medium', 'hard'] })
	difficulty: string;

	@ApiProperty({ type: [String], example: ['math'] })
	tags: string[];

	@ApiProperty({ type: Date })
	createdAt: Date;
}

class ProblemListItemDto extends ProblemMetadataDto {
	@ApiProperty({ type: Number, nullable: true, minimum: 0, maximum: 1, example: 0.75 })
	solvingPercentage: number | null;

	@ApiProperty()
	solved: boolean;
}

class VisibleTestCaseDto {
	@ApiProperty({ type: 'integer' })
	id: number;

	@ApiProperty({ example: '-2\n' })
	input: string;

	@ApiProperty({ example: 'even\n' })
	expectedOutput: string;
}

export class ProblemDetailDto extends ProblemMetadataDto {
	@ApiProperty({ description: 'Problem statement in Markdown' })
	description: string;

	@ApiProperty({ type: [VisibleTestCaseDto] })
	visibleTestCases: VisibleTestCaseDto[];

	@ApiProperty({ type: 'integer', minimum: 0 })
	hiddenTestCount: number;
}

export class ProblemPageDto {
	@ApiProperty({ type: [ProblemListItemDto] })
	items: ProblemListItemDto[];

	@ApiProperty({ type: 'integer', minimum: 0 })
	total: number;

	@ApiProperty({ minimum: 1 })
	page: number;

	@ApiProperty({ minimum: 1, maximum: 100 })
	limit: number;
}
