import { Sparkles } from "lucide-react";
import { Bar } from "@/components/ui/Bar";
import { Card } from "@/components/ui/Card";
import { numberFormat } from "../lib/format";

type LevelProgressCardProps = {
  level: number;
  /** XP earned in this level */
  value: number;
  /** XP needed to reach the next level */
  max: number;
};

export function LevelProgressCard({
  level,
  value,
  max,
}: LevelProgressCardProps) {
  const current = Math.min(Math.max(value, 0), max);
  const remaining = max - current;
  // floor, not round: 99.7% must not read as "100%" while XP is still missing
  const percent = max > 0 ? Math.floor((current / max) * 100) : 0;

  return (
    <Card
      variant="gradient"
      padding="lg"
      className="flex min-w-0 flex-col justify-center gap-stack sm:flex-row sm:items-center sm:gap-8"
    >
      <div className="flex shrink-0 flex-col gap-1">
        <div className="flex items-center gap-2">
          <Sparkles aria-hidden="true" className="size-4 text-accent" />
          <h2 className="text-xs font-semibold uppercase tracking-ui text-muted-foreground">
            Player progression
          </h2>
        </div>
        <p className="text-2xl font-bold tracking-ui text-foreground">
          LEVEL <span className="text-accent">{level}</span>
        </p>
      </div>

      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <Bar
          glow={false}
          size="lg"
          value={current}
          max={max}
          label="XP"
          valueText={`${numberFormat.format(current)} / ${numberFormat.format(max)}`}
        />

        <div className="flex items-center justify-between text-xs tracking-ui text-muted-foreground">
          <span>{percent}%</span>
          <span>
            {numberFormat.format(remaining)} XP to LEVEL {level + 1}
          </span>
        </div>
      </div>
    </Card>
  );
}
