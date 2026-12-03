import { getIdenticonUrl } from "@/lib/identicon";
import { authClient } from "@/features/auth/lib/authClient";
import { LevelProgressCard } from "../components/LevelProgressCard";
import { MatchHistoryCard } from "../components/MatchHistoryCard";
import { ProfileHeader } from "../components/ProfileHeader";
import { ProfileStatsGrid } from "../components/ProfileStatsGrid";
import { useProfileData } from "../hooks/useProfileData";
import { sampleMatchHistory } from "../lib/sampleMatchHistory";
import type { ProfileStats } from "../types/profile";
import backgroundImage from "@/assets/images/ProfileBackground.jpeg";
import { ThemedBackground } from "@/components/ui/ThemedBackground";

const emptyStats: ProfileStats = {
  level: 0,
  xp: 0,
  xpToNextLevel: 0,
  rank: 0,
  challengesSolved: 0,
  totalXp: 0,
  currentStreak: 0,
  wins: 0,
};

export default function ProfilePage() {
  const { data: session } = authClient.useSession();
  const user = session?.user;
  const { details, stats = emptyStats } = useProfileData(user?.id);

  return (
    <ThemedBackground image={backgroundImage}>
      <main className="mx-auto flex w-full max-w-page flex-col gap-stack p-gutter">
        <ProfileHeader
          name={user?.username || "Player"}
          email={user?.email || "example@example.com"}
          avatarUrl={user?.image}
          fallbackAvatarUrl={getIdenticonUrl(user?.username, user?.id)}
          bio={details ? details.bio?.trim() || "No bio yet." : ""}
          level={stats.level}
          elo={details?.elo}
          rank={stats.rank}
        />
        <hr className="border-border" />
        <LevelProgressCard
          level={stats.level}
          value={stats.xp}
          max={stats.xpToNextLevel}
        />
        <ProfileStatsGrid stats={stats} />
        <MatchHistoryCard matches={sampleMatchHistory} />
      </main>
    </ThemedBackground>
  );
}
