import { ApiProperty } from '@nestjs/swagger';

class PlayerIdentityDto {
  @ApiProperty() id: string;
  @ApiProperty({ type: String, nullable: true }) username: string | null;
}

export class UserAccountDto extends PlayerIdentityDto {
  @ApiProperty() name: string;
  @ApiProperty({ type: String, nullable: true }) image: string | null;
}

class PublicProfileDto {
  @ApiProperty({ type: String, nullable: true, maxLength: 280 }) bio: string | null;
  @ApiProperty({ type: 'integer' }) xp: number;
}

export class UserProfileResponseDto extends PublicProfileDto {
  @ApiProperty() userId: string;
}

class UserActivityCountsDto {
  @ApiProperty({ type: 'integer' }) roomMemberships: number;
  @ApiProperty({ type: 'integer' }) wonRooms: number;
  @ApiProperty({ type: 'integer' }) submissions: number;
}

export class PublicUserDto extends UserAccountDto {
  @ApiProperty({ type: Date }) createdAt: Date;
  @ApiProperty({ type: PublicProfileDto, nullable: true }) profile: PublicProfileDto | null;
  @ApiProperty({ type: UserActivityCountsDto }) _count: UserActivityCountsDto;
}

export class CurrentUserDto extends PublicUserDto {
  @ApiProperty({ format: 'email' }) email: string;
  @ApiProperty() emailVerified: boolean;
}

class LeaderboardPlayerDto {
  @ApiProperty() id: string;
  @ApiProperty() username: string;
  @ApiProperty({ type: String, nullable: true }) image: string | null;
  @ApiProperty({ type: 'integer' }) rank: number;
  @ApiProperty({ type: 'integer' }) xp: number;
}

export class LeaderboardPageDto {
  @ApiProperty({ type: [LeaderboardPlayerDto] }) items: LeaderboardPlayerDto[];
  @ApiProperty({ type: 'integer' }) page: number;
  @ApiProperty({ type: 'integer' }) limit: number;
  @ApiProperty({ type: 'integer' }) total: number;
}

class MatchChallengeDto {
  @ApiProperty() title: string;
  @ApiProperty() slug: string;
}

class MatchParticipantDto {
  @ApiProperty({ type: PlayerIdentityDto }) user: PlayerIdentityDto;
}

export class UserMatchDto {
  @ApiProperty({ type: 'integer' }) id: number;
  @ApiProperty({ enum: ['finished'] }) status: 'finished';
  @ApiProperty({ type: String, nullable: true }) winnerId: string | null;
  @ApiProperty({ type: Date, nullable: true }) startedAt: Date | null;
  @ApiProperty({ type: Date, nullable: true }) endsAt: Date | null;
  @ApiProperty({ type: Date }) createdAt: Date;
  @ApiProperty({ type: MatchChallengeDto }) problem: MatchChallengeDto;
  @ApiProperty({ type: PlayerIdentityDto }) creator: PlayerIdentityDto;
  @ApiProperty({ type: [MatchParticipantDto] }) members: MatchParticipantDto[];
}
