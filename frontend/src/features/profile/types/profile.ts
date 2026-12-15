export type ProfileMatch = {
  id: number;
  winnerId: string | null;
  members: { user: { id: string; username: string } }[];
  problem: { title: string; difficulty: string };
};

export type ProfileStats = {
  level: number;
  xp: number;
  xpToNextLevel: number;
  rank: number;
  challengesSolved: number;
  totalXp: number;
  currentStreak: number;
  wins: number;
};
