import { Check, Minus, Trophy, X } from "lucide-react";
import type { ReactNode } from "react";
import { Card } from "@/components/ui/Card";
import { challengeDifficulties, difficultyPresentation } from "@/features/challenges/lib/difficulty";
import { cn } from "@/lib/cn";
import type { ProfileMatch } from "../types/profile";

const resultStyles = {
  Win: {
    icon: Check,
    card: "border-success/35 to-success/10",
    badge: "border-success/40 bg-success/10 text-success",
  },
  Loss: {
    icon: X,
    card: "border-destructive/35 to-destructive/10",
    badge: "border-destructive/40 bg-destructive/10 text-destructive",
  },
  "No winner": {
    icon: Minus,
    card: "",
    badge: "border-border bg-secondary text-muted-foreground",
  },
};

type MatchResultCardProps = {
  match: ProfileMatch;
  userId: string;
  header?: ReactNode;
};

export function MatchResultCard({ match, userId, header }: MatchResultCardProps) {
  const winner = match.members.find(({ user }) => user.id === match.winnerId)?.user;
  const result = match.winnerId === null ? "No winner" : match.winnerId === userId ? "Win" : "Loss";
  const { icon: ResultIcon, card, badge } = resultStyles[result];
  const difficulty = challengeDifficulties.find(
    (label) => label.toLowerCase() === match.problem.difficulty,
  );

  return (
    <Card
      as={header ? "section" : "li"}
      variant="gradient"
      padding={header ? "md" : "sm"}
      className={cn("@container min-w-0 bg-linear-to-r", card)}
    >
      {header}
      <dl className={cn(
        "grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-4 gap-y-3 text-sm @2xl:grid-cols-[minmax(0,2fr)_6rem_minmax(0,1fr)_7rem]",
        header && "border-t border-border pt-4",
      )}>
        <div className="min-w-0">
          <dt className="sr-only">Problem</dt>
          <dd className="wrap-anywhere font-semibold text-foreground">{match.problem.title}</dd>
        </div>
        <div className="justify-self-end @2xl:justify-self-start">
          <dt className="sr-only">Difficulty</dt>
          <dd className={cn(
            "text-xs font-semibold uppercase tracking-ui",
            difficulty && difficultyPresentation[difficulty].textClassName,
          )}>
            {difficulty ?? match.problem.difficulty ?? "—"}
          </dd>
        </div>
        <div className="min-w-0">
          <dt className="sr-only">Winner</dt>
          <dd className="flex items-center gap-2 text-muted-foreground">
            {match.winnerId && <Trophy aria-hidden="true" className="size-4 shrink-0 text-warning" />}
            <span className="wrap-anywhere">
              {match.winnerId === null ? "—" : winner?.username ?? "Unknown player"}
            </span>
          </dd>
        </div>
        <div className="justify-self-end">
          <dt className="sr-only">Result</dt>
          <dd className={cn(
            "flex min-w-20 items-center justify-center gap-1.5 rounded-ui border px-2 py-1 text-xs font-bold uppercase tracking-ui",
            badge,
          )}>
            <ResultIcon aria-hidden="true" className="size-3.5" />
            {result}
          </dd>
        </div>
      </dl>
    </Card>
  );
}
