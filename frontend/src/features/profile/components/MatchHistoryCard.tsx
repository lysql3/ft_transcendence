import { SquareCheck, SquareX } from "lucide-react";
import { Card, CardHeader } from "@/components/ui/Card";
import { numberFormat } from "../lib/format";
import type { ProfileMatch } from "../types/profile";

const dateFormat = new Intl.DateTimeFormat("en", {
  year: "numeric",
  month: "short",
  day: "numeric",
});

const difficultyColor: Record<ProfileMatch["difficulty"], string> = {
  Easy: "text-success",
  Medium: "text-warning",
  Hard: "text-destructive",
  "Very Hard": "text-destructive",
};

function MatchRow({ match }: { match: ProfileMatch }) {
  const didWin = match.result === "Win";
  const ResultIcon = didWin ? SquareCheck : SquareX;
  const resultColor = didWin ? "text-success" : "text-destructive";

  return (
    <Card
      as="li"
      variant="gradient"
      padding="sm"
      className="grid grid-cols-[auto_minmax(0,1fr)_auto_auto] items-center gap-inline"
    >
      <ResultIcon aria-hidden="true" className={`size-5 ${resultColor}`} />

      <div className="min-w-0">
        <h3 className="truncate text-sm font-semibold text-foreground">
          {match.puzzle}
        </h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {dateFormat.format(new Date(`${match.date}T00:00:00`))}
        </p>
      </div>

      <span
        className={`px-2 py-1 text-xs font-semibold ${difficultyColor[match.difficulty]}`}
      >
        {match.difficulty}
      </span>

      <div className="min-w-16 text-right">
        <p
          className={`text-xs font-semibold uppercase tracking-ui ${resultColor}`}
        >
          {match.result}
        </p>
        <p className="mt-1 text-xs text-muted-foreground">
          {match.xpGained !== null && (
            <span>+{numberFormat.format(match.xpGained)} XP</span>
          )}
        </p>
      </div>
    </Card>
  );
}

export function MatchHistoryCard({ matches }: { matches: readonly ProfileMatch[] }) {
  const recentMatches = [...matches]
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 4);

  return (
    <Card variant="flat" padding="none">
      <CardHeader>
        <h2 className="font-semibold uppercase tracking-ui">
          MATCH <span className="text-accent">HISTORY</span>
        </h2>
      </CardHeader>

      {recentMatches.length > 0 ? (
        <ul className="flex flex-col gap-2">
          {recentMatches.map((match) => (
            <MatchRow key={match.id} match={match} />
          ))}
        </ul>
      ) : (
        <p className="text-sm text-muted-foreground">
          No match history available.
        </p>
      )}
    </Card>
  );
}
