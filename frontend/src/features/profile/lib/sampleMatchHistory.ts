import type { ProfileMatch } from "../types/profile";

export const sampleMatchHistory: ProfileMatch[] = [
  {
    id: 1,
    puzzle: "Two Sum, One Arena",
    date: "2023-01-01",
    difficulty: "Easy",
    result: "Win",
    xpGained: 50,
  },
  {
    id: 2,
    puzzle: "The Vanishing Path",
    date: "2023-01-02",
    difficulty: "Medium",
    result: "Loss",
    xpGained: 20,
  },
  {
    id: 3,
    puzzle: "The Maze of Mirrors",
    date: "2023-01-03",
    difficulty: "Hard",
    result: "Win",
    xpGained: 100,
  },
  {
    id: 4,
    puzzle: "Binary Tree Patrol",
    date: "2023-01-04",
    difficulty: "Very Hard",
    result: "Win",
    xpGained: 200,
  },
];
