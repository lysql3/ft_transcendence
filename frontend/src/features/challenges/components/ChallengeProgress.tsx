import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Spinner } from "@/components/ui/Spinner";
import { authClient } from "@/features/auth/lib/authClient";
import { useProfileRequest } from "@/features/profile/hooks/useProfileData";
import { Card, CardHeader, CardContent } from "@/components/ui/Card";
import { Bar } from "@/components/ui/Bar";
import { cn } from "@/lib/cn";
import type { ChallengeDifficulty } from "../types/challenge";
import { challengeDifficulties, difficultyPresentation } from "../lib/difficulty";

type ProgressCounts = { total: number; solved: number };

type ProgressResponse = {
  progress: Record<Lowercase<ChallengeDifficulty>, ProgressCounts>;
};

type DifficultyProgressCardProps = ProgressCounts & {
  difficulty: ChallengeDifficulty;
};

function DifficultyProgressCard({
  difficulty,
  total,
  solved,
}: DifficultyProgressCardProps) {
  const { icon: Icon, textClassName, cardClassName, progressVariant } =
    difficultyPresentation[difficulty];
  const percent = total > 0 ? Math.floor((solved / total) * 100) : 0;

  return (
    <Card variant="gradient" className={cn("min-w-0 bg-card", cardClassName)}>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2 space-y-0">
        <div className="flex items-center gap-2">
          <Icon aria-hidden="true" className={`size-5 shrink-0 ${textClassName}`} />
          <h3
            className={`text-sm font-semibold uppercase tracking-ui ${textClassName}`}
          >
            {difficulty}
          </h3>
        </div>
        <span className="text-xs text-muted-foreground tabular-nums">
          {total} {total === 1 ? "challenge" : "challenges"}
        </span>
      </CardHeader>

      <CardContent className="space-y-4">
        <p className="flex items-baseline gap-2">
          <span className="text-3xl font-bold tabular-nums">{solved}</span>
          <span className="text-xs text-muted-foreground">solved</span>
        </p>
        <Bar
          value={solved}
          max={total || 1}
          size="sm"
          variant={progressVariant}
          glow={false}
          label="Progress"
          aria-label={`${difficulty} challenges solved`}
          valueText={`${solved} / ${total}`}
        />
        <p className="text-xs text-muted-foreground tabular-nums">
          {total === 0 ? "No challenges available yet" : `${percent}% complete`}
        </p>
      </CardContent>
    </Card>
  );
}

export default function ChallengeProgress() {
  const { data: session } = authClient.useSession();
  const [attempt, setAttempt] = useState(0);
  const analytics = useProfileRequest<ProgressResponse>(
    "/api/analytics/me",
    session ? `${session.user.id}:${attempt}` : undefined,
  );
  const progress = analytics?.data?.progress;

  return (
    <section aria-labelledby="challenge-progress-title" className="space-y-4">
      <h2 id="challenge-progress-title" className="text-lg font-semibold uppercase tracking-ui">
        Your progress
      </h2>
      {!analytics ? (
        <Spinner label="Loading challenge progress" />
      ) : progress ? (
        <div className="grid grid-cols-1 gap-stack sm:grid-cols-3">
          {challengeDifficulties.map((difficulty) => (
            <DifficultyProgressCard
              key={difficulty}
              difficulty={difficulty}
              {...progress[difficulty.toLowerCase() as keyof typeof progress]}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-wrap items-center gap-inline">
          <p role="alert" className="text-sm text-destructive">
            {analytics.error || "Challenge progress is unavailable."}
          </p>
          <Button size="sm" variant="outline" onClick={() => setAttempt((value) => value + 1)}>
            Try again
          </Button>
        </div>
      )}
    </section>
  );
}
