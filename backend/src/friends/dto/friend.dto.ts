import { ApiProperty } from '@nestjs/swagger';
import { FriendshipStatus } from '../../generated/prisma/enums.js';

class FriendProfileDto {
  @ApiProperty({ type: 'integer', example: 1200 }) xp: number;
}

export class FriendUserDto {
  @ApiProperty({ example: 'clx9a3...' }) id: string;
  @ApiProperty({ type: String, nullable: true, example: 'alice_42' }) username: string | null;
  @ApiProperty({ type: String, nullable: true }) image: string | null;
  @ApiProperty({ type: () => FriendProfileDto, nullable: true }) profile: FriendProfileDto | null;
}

export class FriendshipDto {
  @ApiProperty({ type: 'integer', example: 7 }) id: number;
  @ApiProperty({ enum: FriendshipStatus }) status: FriendshipStatus;
  @ApiProperty({ type: () => FriendUserDto }) user: FriendUserDto;
  @ApiProperty({ type: Date }) createdAt: Date;
}

export class AcceptedFriendshipDto extends FriendshipDto {
  @ApiProperty({ description: 'Whether the friend has a connected socket' }) online: boolean;
}

export class FriendshipRecordDto {
  @ApiProperty({ type: 'integer', example: 7 }) id: number;
  @ApiProperty() requesterId: string;
  @ApiProperty() addresseeId: string;
  @ApiProperty({ enum: FriendshipStatus }) status: FriendshipStatus;
  @ApiProperty({ type: Date }) createdAt: Date;
  @ApiProperty({ type: Date }) updatedAt: Date;
}

export class RemoveFriendshipResponseDto {
  @ApiProperty({ example: 'Friendship removed' }) message: string;
}
