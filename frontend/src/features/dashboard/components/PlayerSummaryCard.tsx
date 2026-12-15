import { Award } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Bar } from "@/components/ui/Bar";
import { Card } from "@/components/ui/Card";
import { numberFormat } from "@/features/profile/lib/format";

type PlayerSummaryCardProps = {
  name: string;
  avatarUrl?: string | null;
  fallbackAvatarUrl: string;
  totalXp: number | undefined;
  rank: number;
  level: number;
  xp: number;
  xpToNextLevel: number;
};

export function PlayerSummaryCard({
  name,
  avatarUrl,
  fallbackAvatarUrl,
  totalXp,
  rank,
  level,
  xp,
  xpToNextLevel,
}: PlayerSummaryCardProps) {
  const hasXpTarget = Number.isFinite(xpToNextLevel) && xpToNextLevel > 0;
  const currentXp = hasXpTarget
    ? Math.min(Math.max(Number.isFinite(xp) ? xp : 0, 0), xpToNextLevel)
    : 0;

  return (
    <Card
      as="section"
      variant="gradient"
      className="grid min-w-0 gap-gutter lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)_auto_auto] lg:items-center"
    >
      <div className="flex min-w-0 items-center gap-inline">
        <Avatar
          src={avatarUrl}
          fallbackSrc={fallbackAvatarUrl}
          name={name}
          className="size-14 text-xl"
        />
        <h1 className="min-w-0 break-words text-2xl font-bold uppercase leading-tight tracking-ui text-foreground">
          {name}
        </h1>
      </div>

      <div className="flex min-w-0 flex-col gap-2">
        <p className="text-lg font-bold uppercase tracking-ui text-foreground">
          Level{" "}
          <span className="text-accent">{numberFormat.format(level)}</span>
        </p>
        {hasXpTarget ? (
          <Bar
            size="sm"
            glow={false}
            value={currentXp}
            max={xpToNextLevel}
            label="XP"
            valueText={`${numberFormat.format(currentXp)} / ${numberFormat.format(xpToNextLevel)}`}
          />
        ) : (
          <p className="text-xs text-muted-foreground">
            XP progress unavailable
          </p>
        )}
      </div>

      <div className="flex flex-col gap-2">
        <p className="text-xs font-semibold uppercase tracking-ui text-muted-foreground">
          Total XP
        </p>
        <p className="text-lg font-medium tracking-ui text-accent tabular-nums">
          {totalXp === undefined ? "—" : numberFormat.format(totalXp)}
        </p>
      </div>

      <div className="flex flex-col gap-2 lg:items-end">
        <div className="flex items-center gap-2">
          <p className="text-xs font-semibold uppercase tracking-ui text-muted-foreground">
            Global rank
          </p>
        </div>
        <div className="flex items-center gap-2">
          <p className="text-lg font-medium tracking-ui text-accent tabular-nums">
            {rank > 0 ? `#${numberFormat.format(rank)}` : "Unranked"}
          </p>
          <Award aria-hidden="true" className="size-4 text-accent" />
        </div>
      </div>
    </Card>
  );
}
