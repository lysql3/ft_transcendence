import { ApiProperty } from '@nestjs/swagger';
import { IsString, Matches } from 'class-validator';

export class SendFriendRequestDto {
  @ApiProperty({ example: 'alice_42', description: 'Username of the player to add' })
  @IsString()
  @Matches(/^[a-zA-Z0-9_]{3,20}$/)
  username: string;
}
