import { getIdenticonUrl } from "@/lib/identicon";
import { useParams } from "react-router-dom";
import { Spinner } from "@/components/ui/Spinner";
import { authClient } from "@/features/auth/lib/authClient";
import { LevelProgressCard } from "../components/LevelProgressCard";
import { MatchHistoryCard } from "../components/MatchHistoryCard";
import { ProfileHeader } from "../components/ProfileHeader";
import { ProfileStatsGrid } from "../components/ProfileStatsGrid";
import { useProfileData, useProfileRequest } from "../hooks/useProfileData";
import { useProfilePresence } from "../hooks/useProfilePresence";
import { sampleMatchHistory } from "../lib/sampleMatchHistory";
import type { ProfileStats } from "../types/profile";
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

type PublicProfile = {
  id: string;
  username: string;
  image: string | null;
  profile: { bio: string | null; elo: number } | null;
  _count: { wonRooms: number };
};

export default function ProfilePage() {
  const { username } = useParams();
  const { data: session } = authClient.useSession();
  const publicUrl = `/api/users/${encodeURIComponent(username ?? "")}`;
  const publicProfile = useProfileRequest<PublicProfile>(publicUrl, username);
  const publicUser = publicProfile?.data;
  const user = username ? publicUser : session?.user;
  const online = useProfilePresence(user?.id, session?.user.id);
  const { details, stats = emptyStats } = useProfileData(username ? undefined : user?.id);
  const bio = username ? publicUser?.profile?.bio : details?.bio;
  const showBio = Boolean(publicUser || details);

  return (
    <ThemedBackground pattern="profile">
      <main className="mx-auto flex w-full max-w-page flex-col gap-stack p-gutter">
        {username && !publicProfile && <Spinner label="Loading profile" />}
        {publicProfile?.error && <p role="alert">{publicProfile.error}</p>}
        {(!username || publicUser) && (
          <ProfileHeader
            name={user?.username || "Player"}
            online={online}
            email={username ? undefined : session?.user.email || "example@example.com"}
            avatarUrl={user?.image}
            fallbackAvatarUrl={getIdenticonUrl(user?.username, user?.id)}
            bio={showBio ? bio?.trim() || "No bio yet." : ""}
            level={username ? undefined : stats.level}
            elo={username ? publicUser?.profile?.elo : details?.elo}
            rank={username ? undefined : stats.rank}
          />
        )}
        {!username && (
          <>
            <hr className="border-border" />
            <LevelProgressCard
              level={stats.level}
              value={stats.xp}
              max={stats.xpToNextLevel}
            />
            <ProfileStatsGrid stats={stats} />
          </>
        )}
        {publicUser && <ProfileStatsGrid stats={{ wins: publicUser._count.wonRooms }} />}
        {!username && <MatchHistoryCard matches={sampleMatchHistory} />}
      </main>
    </ThemedBackground>
  );
}
