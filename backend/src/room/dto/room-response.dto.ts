import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class RoomMemberUserDto {
	@ApiProperty({ example: 'clx9a3...' }) id: string;
	@ApiProperty({ example: 'alice_50' }) username: string | null;
	@ApiPropertyOptional({ nullable: true, example: 'https://avatars.githubusercontent.com/u/1' })
	image: string | null;
	@ApiProperty({ example: 1000 }) elo: number;
}

export class RoomMemberDto {
	@ApiProperty() userId: string;
	@ApiProperty() joinedAt: Date;
	@ApiProperty({ type: () => RoomMemberUserDto }) user: RoomMemberUserDto;
}
