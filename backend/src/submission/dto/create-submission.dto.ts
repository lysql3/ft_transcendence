import { IsInt, IsString, MinLength, IsOptional } from 'class-validator';

export class CreateSubmissionDto {
	@IsInt()
	problemId: number;

	@IsInt()
	languageId: number;

	@IsString()
	@MinLength(1)
	code: string;

	@IsOptional()
	@IsInt()
	roomId?: number;
}
