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
      select: { id: true, difficulty: true },
      orderBy: { id: 'asc' },
    });

    const solvedProblemIds = solvedProblems.map((problem) => problem.id);

    const totals = await this.prisma.problem.groupBy({
      by: ['difficulty'],
      _count: { _all: true },
    });

    const progressFor = (difficulty: string) => ({
      solved: solvedProblems.filter((problem) => problem.difficulty === difficulty).length,
      total: totals.find((group) => group.difficulty === difficulty)?._count._all ?? 0,
    });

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
      select: { xp: true },
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    const higherRankedPlayers = await this.prisma.userProfile.count({
      where: { xp: { gt: profile.xp } },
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
    const totalXp = profile.xp;
    const xpToNextLevel = 500;
    const level = Math.floor(totalXp / xpToNextLevel) + 1;
    const xp = totalXp % xpToNextLevel;

    return {
      challengesSolved: solvedProblemIds.length,
      solvedProblemIds,
      progress: {
        easy: progressFor('easy'),
        medium: progressFor('medium'),
        hard: progressFor('hard'),
      },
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
