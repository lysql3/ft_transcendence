import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsString, MinLength, IsOptional } from 'class-validator';

export class CreateSubmissionDto {
	@ApiProperty({ type: 'integer', example: 1 })
	@IsInt()
	problemId: number;

	@ApiProperty({ type: 'integer', description: 'ID from the language list', example: 2 })
	@IsInt()
	languageId: number;

	@ApiProperty({ minLength: 1, description: 'Source code to judge' })
	@IsString()
	@MinLength(1)
	code: string;

	@ApiPropertyOptional({ type: 'integer', description: 'Active match room ID. Omit for solo practice.' })
	@IsOptional()
	@IsInt()
	roomId?: number;
}
