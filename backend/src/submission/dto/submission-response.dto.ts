import { ApiProperty } from '@nestjs/swagger';

export class SubmissionResponseDto {
	@ApiProperty({ type: 'integer' })
	id: number;

	@ApiProperty({ type: 'integer', nullable: true })
	roomId: number | null;

	@ApiProperty()
	userId: string;

	@ApiProperty({ type: 'integer' })
	problemId: number;

	@ApiProperty({ type: 'integer' })
	languageId: number;

	@ApiProperty({ description: 'The submitted source code' })
	codeContent: string;

	@ApiProperty({ type: String, nullable: true })
	verdictDetail: string | null;

	@ApiProperty({
		enum: ['pending', 'accepted', 'wrong_answer', 'time_limit_exceeded', 'compilation_error', 'runtime_error', 'internal_error'],
	})
	status: string;

	@ApiProperty({ type: Date })
	createdAt: Date;
}
