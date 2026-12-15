import { getIdenticonUrl } from "@/lib/identicon";
import { Check } from "lucide-react";
import { useParams } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { authClient } from "@/features/auth/lib/authClient";
import { LevelProgressCard } from "../components/LevelProgressCard";
import { MatchHistoryCard } from "../components/MatchHistoryCard";
import { ProfileHeader } from "../components/ProfileHeader";
import { ProfileStatsGrid } from "../components/ProfileStatsGrid";
import { useProfileData, useProfileRequest } from "../hooks/useProfileData";
import { useProfileFriendship } from "../hooks/useProfileFriendship";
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
  profile: { bio: string | null; xp: number } | null;
  _count: { wonRooms: number };
};

export default function ProfilePage() {
  const { username } = useParams();
  const { data: session } = authClient.useSession();
  const publicUrl = `/api/users/${encodeURIComponent(username ?? "")}`;
  const publicProfile = useProfileRequest<PublicProfile>(publicUrl, username);
  const publicUser = publicProfile?.data;
  const user = username ? publicUser : session?.user;
  const { relationship, isSending, sendError, requestFriend, refresh } =
    useProfileFriendship(publicUser?.id, session?.user.id);
  const { details, stats = emptyStats, totalXp } = useProfileData(username ? undefined : user?.id);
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
            online={relationship?.status === "friend" ? relationship.online : undefined}
            friendAction={publicUser && (
              <div className="flex flex-col items-start gap-2 empty:hidden">
                {relationship?.status === "friend" && (
                  <p className="inline-flex items-center gap-1.5 rounded-ui border border-success/30 bg-success/10 px-2.5 py-1 text-xs font-semibold text-success">
                    <Check aria-hidden="true" className="size-3.5" />
                    Friends
                  </p>
                )}
                {relationship?.status === "available" && (
                  <>
                    <Button size="sm" variant="outline" loading={isSending} onClick={() => void requestFriend(publicUser.username)}>
                      Add Friend
                    </Button>
                    {sendError && <p role="alert" className="text-sm text-destructive">{sendError}</p>}
                  </>
                )}
                {relationship?.status === "outgoing" && (
                  <p role="status" className="text-sm text-muted-foreground">Request sent</p>
                )}
                {relationship?.status === "incoming" && (
                  <p className="text-sm text-muted-foreground">Friend request received</p>
                )}
                {relationship?.status === "error" && (
                  <>
                    <p role="alert" className="text-sm text-destructive">{relationship.message}</p>
                    <Button size="sm" variant="ghost" onClick={refresh}>Retry</Button>
                  </>
                )}
              </div>
            )}
            email={username ? undefined : session?.user.email || "example@example.com"}
            avatarUrl={user?.image}
            fallbackAvatarUrl={getIdenticonUrl(user?.username, user?.id)}
            bio={showBio ? bio?.trim() || "No bio yet." : ""}
            level={username ? undefined : stats.level}
            rank={username ? undefined : stats.rank || undefined}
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
            <ProfileStatsGrid stats={{ ...stats, totalXp }} />
          </>
        )}
        {publicUser && (
          <ProfileStatsGrid
            stats={{ totalXp: publicUser.profile?.xp, wins: publicUser._count.wonRooms }}
          />
        )}
        {!username && <MatchHistoryCard matches={sampleMatchHistory} />}
      </main>
    </ThemedBackground>
  );
}
