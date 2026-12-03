type Difficulty = "Easy" | "Medium" | "Hard" | "Very Hard";
type MatchResult = "Win" | "Loss";

export type ProfileMatch = {
  id: number;
  puzzle: string;
  /** ISO date, e.g. 2023-01-31 */
  date: string;
  difficulty: Difficulty;
  result: MatchResult;
  xpGained: number | null;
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
