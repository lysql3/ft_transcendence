import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsInt, IsOptional, Max, Min } from 'class-validator';

export class CreateRoomDto {
	@ApiProperty({ enum: ['public', 'private'], example: 'public' })
	@IsIn(['public', 'private'])
	visibility: 'public' | 'private';

	@ApiPropertyOptional({ type: 'integer', minimum: 1, example: 1, description: 'Omit to draw a random problem' })
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(1)
	problemId?: number;

	@ApiPropertyOptional({ type: 'integer', minimum: 2, maximum: 8, default: 8 })
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(2)
	@Max(8)
	maxPlayers?: number;

	@ApiPropertyOptional({
		type: 'integer',
		description: 'Countdown in seconds',
		minimum: 60,
		maximum: 7200,
		default: 900,
	})
	@IsOptional()
	@Type(() => Number)
	@IsInt()
	@Min(60)
	@Max(7200)
	durationSeconds?: number;
}
