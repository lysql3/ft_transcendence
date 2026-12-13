import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class InviteToRoomDto {
	@ApiProperty({ description: 'User ID of the friend to invite' })
	@IsString()
	@Matches(/\S/, { message: 'friendId must not be blank' })
	friendId: string;
}
