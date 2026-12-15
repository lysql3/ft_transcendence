import { ApiProperty } from '@nestjs/swagger';

class RecentMatchDto {
  @ApiProperty({ type: 'integer' }) id: number;
  @ApiProperty() puzzle: string;
  @ApiProperty({ format: 'date' }) date: string;
  @ApiProperty() difficulty: string;
  @ApiProperty({ enum: ['Win', 'Loss'] }) result: 'Win' | 'Loss';
  @ApiProperty({ type: 'integer', nullable: true, example: null }) xpGained: null;
}

export class PlayerAnalyticsDto {
  @ApiProperty({ type: 'integer' }) challengesSolved: number;
  @ApiProperty({ type: 'array', items: { type: 'integer' } }) solvedProblemIds: number[];
  @ApiProperty({ type: 'integer', description: 'Consecutive days with an accepted submission' })
  currentStreak: number;
  @ApiProperty({ type: 'integer' }) rank: number;
  @ApiProperty({ type: 'integer' }) wins: number;
  @ApiProperty({ type: [RecentMatchDto], maxItems: 4 }) matchHistory: RecentMatchDto[];
  @ApiProperty({ type: 'integer' }) totalXp: number;
  @ApiProperty({ type: 'integer' }) level: number;
  @ApiProperty({ type: 'integer', description: 'XP earned within the current level' }) xp: number;
  @ApiProperty({ type: 'integer', description: 'XP required per level' }) xpToNextLevel: number;
}
