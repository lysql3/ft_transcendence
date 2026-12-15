import { ApiProperty } from '@nestjs/swagger';
import { IsString, MaxLength, MinLength } from 'class-validator';

export class JoinRoomDto {
	@ApiProperty({
		minLength: 1,
		maxLength: 32,
		example: 'aZ3kP9xQ2mLr7sTb',
		description: 'Room code shared by the creator',
	})
	@IsString()
	@MinLength(1)
	@MaxLength(32)
	code: string;
}
