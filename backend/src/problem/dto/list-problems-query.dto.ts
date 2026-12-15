import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsOptional, IsString, Max, Min } from 'class-validator';

export class ListProblemsQueryDto {
	@ApiPropertyOptional({ description: 'Case-insensitive title search', example: 'Even or Odd' })
	@IsOptional()
	@IsString()
	search?: string;

	@ApiPropertyOptional({ enum: ['title', 'difficulty', 'solveRate', 'status'] })
	@IsOptional()
	@IsIn(['title', 'difficulty', 'solveRate', 'status'])
	sortBy?: 'title' | 'difficulty' | 'solveRate' | 'status';

	@ApiPropertyOptional({
		enum: ['asc', 'desc'],
		description: 'Defaults to descending for solve rate and status and ascending for title and difficulty',
	})
	@IsOptional()
	@IsIn(['asc', 'desc'])
	sortOrder?: 'asc' | 'desc';

	@ApiPropertyOptional({ enum: ['easy', 'medium', 'hard'] })
	@IsOptional()
	@IsIn(['easy', 'medium', 'hard'])
	difficulty?: string;

	@ApiPropertyOptional({ description: 'Case-insensitive tag filter', example: 'math' })
	@IsOptional()
	@IsString()
	tag?: string;

	@ApiPropertyOptional({ minimum: 1, default: 1 })
	@IsOptional()
	@Type(() => Number)
	@Min(1)
	page?: number = 1;

	@ApiPropertyOptional({ minimum: 1, maximum: 100, default: 20 })
	@IsOptional()
	@Type(() => Number)
	@Min(1)
	@Max(100)
	limit?: number = 20;
}
