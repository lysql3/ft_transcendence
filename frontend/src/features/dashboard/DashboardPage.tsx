import { PlayerSummaryCard } from "./components/PlayerSummaryCard";
import { authClient } from "@/features/auth/lib/authClient";
import { useProfileData } from "@/features/profile/hooks/useProfileData";
import type { ProfileStats } from "../profile/types/profile";
import { getIdenticonUrl } from "@/lib/identicon";
import { ArenaMatchCard } from "./components/ArenaMatchCard";
import { ChallengePracticeCard } from "./components/ChallengePracticeCard";
import { RecentResultCard } from "./components/RecentResultCard";
import { DashboardFriendsList } from "./components/DashboardFriendsList";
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

export default function DashboardPage() {
  const { data: session } = authClient.useSession();
  const user = session?.user;
  const { details, stats = emptyStats } = useProfileData(user?.id);

  return (
    <ThemedBackground pattern="dashboard">
      <main className="mx-auto flex w-full max-w-page flex-col gap-stack p-gutter pb-20">
        <PlayerSummaryCard
          name={user?.username ?? "Player"}
          avatarUrl={user?.image}
          fallbackAvatarUrl={getIdenticonUrl(user?.username, user?.id)}
          elo={details?.elo}
          rank={stats.rank}
          level={stats.level}
          xp={stats.xp}
          xpToNextLevel={stats.xpToNextLevel}
        />
        <div className="grid gap-stack lg:grid-cols-3">
          <div className="grid min-w-0 lg:col-span-2">
            <ArenaMatchCard />
          </div>
          <div className="grid min-w-0 gap-stack">
            <ChallengePracticeCard />
            <RecentResultCard />
          </div>
        </div>
        <DashboardFriendsList />
      </main>
    </ThemedBackground>
  );
}
