import { Braces, Code, Flame, Trophy, type LucideIcon } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { numberFormat } from "../lib/format";
import type { ProfileStats } from "../types/profile";

type StatItem = {
  icon: LucideIcon;
  title: string;
  value?: number;
  unit: string;
};

const getStatItems = (stats: Partial<ProfileStats>): StatItem[] => [
  {
    icon: Code,
    title: "CHALLENGES SOLVED",
    value: stats.challengesSolved,
    unit: "Challenges",
  },
  { icon: Braces, title: "TOTAL XP", value: stats.totalXp, unit: "XP" },
  {
    icon: Flame,
    title: "CURRENT STREAK",
    value: stats.currentStreak,
    unit: "Days",
  },
  { icon: Trophy, title: "MATCH WINS", value: stats.wins, unit: "Wins" },
];

function StatCard({ icon: Icon, title, value, unit }: StatItem & { value: number }) {
  return (
    <Card variant="gradient" padding="sm">
      <div className="mb-3 flex items-center gap-2">
        <Icon aria-hidden="true" className="size-4 shrink-0 text-accent" />
        <h3 className="text-sm font-semibold uppercase tracking-ui text-muted-foreground">
          {title}
        </h3>
      </div>
      <p className="flex items-baseline gap-2">
        <span className="text-lg font-medium tracking-ui text-foreground">
          {numberFormat.format(value)}
        </span>
        <span className="text-sm tracking-ui text-muted-foreground">
          {unit}
        </span>
      </p>
    </Card>
  );
}

export function ProfileStatsGrid({ stats }: { stats: Partial<ProfileStats> }) {
  return (
    <section aria-labelledby="player-stats-title">
      <h2 id="player-stats-title" className="sr-only">
        Player stats
      </h2>
      <div className="grid grid-cols-2 gap-stack lg:grid-cols-4">
        {getStatItems(stats).map(({ value, ...stat }) =>
          value === undefined ? null : <StatCard key={stat.title} {...stat} value={value} />,
        )}
      </div>
    </section>
  );
}
