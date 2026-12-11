import { ApiProperty } from '@nestjs/swagger';

export class FriendUserDto {
  @ApiProperty({ example: 'clx9a3...' }) id: string;
  @ApiProperty({ example: 'alice_42' }) username: string;
  @ApiProperty({ required: false, nullable: true }) image: string | null;
  @ApiProperty({ example: 1200 }) elo: number;
}

export class FriendshipDto {
  @ApiProperty({ example: 7 }) id: number;
  @ApiProperty({ enum: ['pending', 'accepted'] }) status: string;
  @ApiProperty({ type: () => FriendUserDto }) user: FriendUserDto;
  @ApiProperty() createdAt: Date;
}

export class AcceptedFriendshipDto extends FriendshipDto {
  @ApiProperty({ description: 'Whether the friend has a connected session' }) online: boolean;
}
