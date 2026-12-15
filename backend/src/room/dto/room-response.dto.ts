import { ApiProperty } from '@nestjs/swagger';

class RoomMemberProfileDto {
	@ApiProperty({ type: 'integer', example: 0 }) xp: number;
}

export class RoomMemberUserDto {
	@ApiProperty({ example: 'clx9a3...' }) id: string;
	@ApiProperty({ type: String, nullable: true, example: 'alice_50' }) username: string | null;
	@ApiProperty({ type: String, nullable: true, example: 'https://avatars.githubusercontent.com/u/1' })
	image: string | null;
	@ApiProperty({ type: () => RoomMemberProfileDto, nullable: true })
	profile: RoomMemberProfileDto | null;
}

class RoomMembershipDto {
	@ApiProperty() userId: string;
	@ApiProperty({ type: Date }) joinedAt: Date;
}

export class RoomMemberDto extends RoomMembershipDto {
	@ApiProperty({ type: () => RoomMemberUserDto }) user: RoomMemberUserDto;
}

export class RoomResponseDto {
	@ApiProperty({ type: 'integer' }) id: number;
	@ApiProperty() code: string;
	@ApiProperty({ enum: ['public', 'private'] }) visibility: 'public' | 'private';
	@ApiProperty({ enum: ['waiting', 'in_progress', 'finished'] })
	status: 'waiting' | 'in_progress' | 'finished';
	@ApiProperty({ type: 'integer' }) problemId: number;
	@ApiProperty() creatorId: string;
	@ApiProperty({ type: 'integer' }) maxPlayers: number;
	@ApiProperty({ type: 'integer' }) durationSeconds: number;
	@ApiProperty({ type: Date, nullable: true }) startedAt: Date | null;
	@ApiProperty({ type: Date, nullable: true }) endsAt: Date | null;
	@ApiProperty({ type: String, nullable: true }) winnerId: string | null;
	@ApiProperty({ type: Date }) createdAt: Date;
	@ApiProperty({ type: Date }) updatedAt: Date;
}

class CreatedRoomMemberDto extends RoomMembershipDto {
	@ApiProperty({ type: 'integer' }) roomId: number;
}

export class CreatedRoomDto extends RoomResponseDto {
	@ApiProperty({ type: [CreatedRoomMemberDto] }) members: CreatedRoomMemberDto[];
}

export class JoinedRoomDto extends RoomResponseDto {
	@ApiProperty({ type: [RoomMemberDto] }) members: RoomMemberDto[];
}

class RoomChallengeDto {
	@ApiProperty({ type: 'integer' }) id: number;
	@ApiProperty() title: string;
	@ApiProperty() slug: string;
	@ApiProperty() difficulty: string;
}

export class RoomDetailsDto extends JoinedRoomDto {
	@ApiProperty({ type: RoomChallengeDto }) problem: RoomChallengeDto;
}

class RoomMemberCountDto {
	@ApiProperty({ type: 'integer' }) members: number;
}

export class RoomListItemDto extends RoomResponseDto {
	@ApiProperty({ type: RoomMemberCountDto }) _count: RoomMemberCountDto;
}

export class RoomInvitationDto {
	@ApiProperty({ type: 'integer' }) id: number;
	@ApiProperty({ type: 'integer' }) roomId: number;
	@ApiProperty() inviterId: string;
	@ApiProperty() inviteeId: string;
	@ApiProperty({ enum: ['pending'] }) status: 'pending';
	@ApiProperty({ type: Date }) createdAt: Date;
}

export class RoomLeaveResultDto {
	@ApiProperty() message: string;
	@ApiProperty() forfeit: boolean;
	@ApiProperty() finished: boolean;
	@ApiProperty({ type: String, nullable: true }) winnerId: string | null;
}
