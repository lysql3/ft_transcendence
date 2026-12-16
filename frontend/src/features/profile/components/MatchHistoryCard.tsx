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
  const [expanded, setExpanded] = useState(false);
  const listId = useId();
  const player = username ? encodeURIComponent(username) : "me";
  const history = useProfileRequest<ProfileMatch[]>(`/api/users/${player}/matches`, userId);
  const matches = history?.data;
  const visibleMatches = expanded ? matches : matches?.slice(0, 4);

  return (
    <Card variant="flat" padding="none">
      <CardHeader className="flex flex-wrap items-center justify-between gap-inline space-y-0">
        <h2 className="font-semibold uppercase tracking-ui">
          MATCH <span className="text-accent">HISTORY</span>
        </h2>
        {matches && matches.length > 4 && (
          <Button
            size="sm"
            variant="outline"
            aria-controls={listId}
            aria-expanded={expanded}
            onClick={() => setExpanded((current) => !current)}
          >
            {expanded ? "Show recent matches" : `Show all ${matches.length} matches`}
          </Button>
        )}
      </CardHeader>

      {!history && <Spinner label="Loading match history" />}
      {history?.error && <p role="alert" className="text-sm text-destructive">{history.error}</p>}
      {visibleMatches && (visibleMatches.length > 0 ? (
        <ul id={listId} className="flex flex-col gap-2">
          {visibleMatches.map((match) => (
            <MatchResultCard key={match.id} match={match} userId={userId} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">No finished matches yet.</p>
      ))}
    </Card>
  );
}
import { useId, useState } from "react";
import { Button } from "@/components/ui/Button";
