import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';

@Injectable()
export class AnalyticsService {
  constructor(private readonly prisma: PrismaService) {}
  
  async getByUsername(username: string) {
    const user = await this.prisma.user.findUnique({
      where: { username },
      select: { id: true },
    });

    if (!user) throw new NotFoundException('User not found');

    return this.getMyStats(user.id);
  }
  
  async getMyStats(userId: string) {
    const solvedProblems = await this.prisma.problem.findMany({
      where: {
        submissions: {
          some: { userId, status: 'accepted' },
        },
      },
      select: { id: true },
      orderBy: { id: 'asc' },
    });

    const solvedProblemIds = solvedProblems.map((problem) => problem.id);

    const acceptedSubmissions = await this.prisma.submission.findMany({
      where: { userId, status: 'accepted' },
      select: { createdAt: true },
      orderBy: { createdAt: 'desc' },
    });

    // ------------------------
    const solvedDays = new Set(
      acceptedSubmissions.map((submission) =>
        submission.createdAt.toISOString().slice(0, 10),
      ),
    );

    // ------------------------
    let currentStreak = 0;
    const day = new Date();

    if (!solvedDays.has(day.toISOString().slice(0, 10))) {
      day.setUTCDate(day.getUTCDate() - 1);
    }

    while (solvedDays.has(day.toISOString().slice(0, 10))) {
      currentStreak++;
      day.setUTCDate(day.getUTCDate() - 1);
    }

    // ------------------------
    const profile = await this.prisma.userProfile.findUnique({
      where: { userId },
      select: { elo: true },
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    const higherRankedPlayers = await this.prisma.userProfile.count({
      where: { elo: { gt: profile.elo } },
    });

    const rank = higherRankedPlayers + 1;

    // ------------------------
    const wins = await this.prisma.room.count({
      where: { winnerId: userId },
    });

    // ------------------------
    const recentRooms = await this.prisma.room.findMany({
      where: {
        members: { some: { userId } },
        status: 'finished',
      },
      orderBy: { endsAt: 'desc' },
      take: 4,
      select: {
        id: true,
        endsAt: true,
        createdAt: true,
        winnerId: true,
        problem: {
          select: { title: true, difficulty: true },
        },
      },
    });

    // ------------------------
    const difficultyNames: Record<string, string> = {
      easy: 'Easy',
      medium: 'Medium',
      hard: 'Hard',
    };

    const matchHistory = recentRooms.map((room) => ({
      id: room.id,
      puzzle: room.problem.title,
      date: (room.endsAt ?? room.createdAt).toISOString().slice(0, 10),
      difficulty:
        difficultyNames[room.problem.difficulty] ?? room.problem.difficulty,
      result: room.winnerId === userId ? 'Win' : 'Loss',
      xpGained: null,
    }));

    // ------------------------
    const totalXp = solvedProblemIds.length * 100;
    const xpToNextLevel = 500;
    const level = Math.floor(totalXp / xpToNextLevel) + 1;
    const xp = totalXp % xpToNextLevel;

    return {
      challengesSolved: solvedProblemIds.length,
      solvedProblemIds,
      currentStreak,
      rank,
      wins,
      matchHistory,
      totalXp,
      level,
      xp,
      xpToNextLevel,
    };
  }
}
