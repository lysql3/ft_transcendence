import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, MaxLength, MinLength } from 'class-validator';

export class RunCodeDto {
	@ApiProperty({ type: 'integer', description: 'ID from the language list', example: 2 })
	@IsInt()
	languageId: number;

	@ApiProperty({ minLength: 1, maxLength: 65536, description: 'Source code to execute' })
	@IsString()
	@MinLength(1)
	@MaxLength(65536)
	code: string;

	@ApiPropertyOptional({ maxLength: 10000, default: '', description: 'Standard input for the program' })
	@IsOptional()
	@IsString()
	@MaxLength(10000)
	stdin?: string;

	@ApiPropertyOptional({ description: 'Expected output for the development mock judge' })
	@IsOptional()
	@IsString()
	expectedOutput?: string;
}
