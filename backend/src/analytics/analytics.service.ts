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
          some: {
            userId,
            status: 'accepted',
          },
        },
      },
      select: { id: true },
      orderBy: { id: 'asc' },
    });

    const solvedProblemIds = solvedProblems.map(problem => problem.id);

    const acceptedSubmissions = await this.prisma.submission.findMany({
      where: {
        userId,
        status: 'accepted',
      },
      select: { createdAt: true },
      orderBy: { createdAt: 'desc' },
    });
    // ------------------------
    const solvedDays = new Set(
      acceptedSubmissions.map(submission =>
        submission.createdAt.toISOString().slice(0, 10),
      ),
    );
    // ------------------------
    let currentStreak = 0;
    const day = new Date();

    if (!solvedDays.has(day.toISOString().slice(0, 10)))
      day.setUTCDate(day.getUTCDate() - 1);

    while (solvedDays.has(day.toISOString().slice(0, 10))) {
      currentStreak++;
      day.setUTCDate(day.getUTCDate() - 1);
    }
    // ------------------------
    const profile = await this.prisma.userProfile.findUnique({     some: {
25
 
            userId,
26
 
            status: 'accepted',
27
 
          },
      where: { userId },
      select: { elo: true },
    });

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    const higherRankedPlayers = await this.prisma.userProfile.count({
      where: {
        elo: { gt: profile.elo },
      },
    });

    const rank = higherRankedPlayers + 1;
    // ------------------------
    const wins = await this.prisma.match.count({
      where: {
        winnerId: userId,
      },
    });
    // ------------------------
    const recentMatches = await this.prisma.match.findMany({
      where: {
        OR: [
          { player1Id: userId },
          { player2Id: userId },
        ],
        winnerId: { not: null },
      },
      orderBy: { createdAt: 'desc' },
      take: 4,
      select: {
        id: true,
        createdAt: true,
        winnerId: true,
        problem: {
          select: {
            title: true,
            difficulty: true,
          },
        },
      },
    });
    // ------------------------
    const difficultyNames: Record<string, string> = {
      easy: 'Easy',
      medium: 'Medium',
      hard: 'Hard',
    };

    const matchHistory = recentMatches.map(match => ({
      id: match.id,
      puzzle: match.problem.title,
      date: match.createdAt.toISOString().slice(0, 10),
      difficulty:
        difficultyNames[match.problem.difficulty] ?? match.problem.difficulty,
      result: match.winnerId === userId ? 'Win' : 'Loss',
      xpGained: null,
    }));
    // ------------------------
    const totalXp = solvedProblemIds.length * 100; // TODO: multiplied by difficulty of each problem
    // ------------------------
    const xpToNextLevel = 500;
    const level = Math.floor(totalXp / xpToNextLevel) + 1;
    const xp = totalXp % xpToNextLevel;
    // ------------------------
    // ------------------------
    // ------------------------
    // ------------------------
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
