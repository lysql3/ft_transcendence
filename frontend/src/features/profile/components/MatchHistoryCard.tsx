import { Card, CardHeader } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { useProfileRequest } from "../hooks/useProfileData";
import type { ProfileMatch } from "../types/profile";
import { MatchResultCard } from "./MatchResultCard";

type MatchHistoryCardProps = {
  userId: string;
  username?: string;
};

export function MatchHistoryCard({ userId, username }: MatchHistoryCardProps) {
  const player = username ? encodeURIComponent(username) : "me";
  const history = useProfileRequest<ProfileMatch[]>(`/api/users/${player}/matches`, userId);
  const recentMatches = history?.data?.slice(0, 4);

  return (
    <Card variant="flat" padding="none">
      <CardHeader>
        <h2 className="font-semibold uppercase tracking-ui">
          MATCH <span className="text-accent">HISTORY</span>
        </h2>
      </CardHeader>

      {!history && <Spinner label="Loading match history" />}
      {history?.error && <p role="alert" className="text-sm text-destructive">{history.error}</p>}
      {recentMatches && (recentMatches.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {recentMatches.map((match) => (
            <MatchResultCard key={match.id} match={match} userId={userId} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No finished matches yet.</p>
      ))}
    </Card>
  );
}
