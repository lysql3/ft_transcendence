import { SquareCheck } from "lucide-react";
import { Card, CardDescription, CardHeader } from "@/components/ui/Card";

const lastMatch = {
  challenge: "Two Sum",
  opponent: "bytefox",
  xpGained: 120,
};

export function RecentResultCard() {
  return (
    <Card as="section" variant="gradient" className="min-w-0">
      <CardHeader>
        <h2 className="text-2xl font-bold uppercase leading-tight tracking-ui text-foreground">
          Recent <span className="text-accent">result</span>
        </h2>
        <CardDescription>Last match · Sample data</CardDescription>
      </CardHeader>

      <div className="flex flex-wrap items-center justify-between gap-inline border-t border-border pt-4">
        <div className="flex min-w-0 items-center gap-inline">
          <SquareCheck aria-hidden="true" className="size-5 shrink-0 text-success" />
          <div className="min-w-0">
            <h3 className="break-words text-sm font-semibold text-foreground">
              {lastMatch.challenge}
            </h3>
            <p className="text-xs text-muted-foreground">vs. {lastMatch.opponent}</p>
          </div>
        </div>
        <div className="text-xs tracking-ui">
          <p className="font-semibold uppercase text-success">Win</p>
          <p className="text-muted-foreground tabular-nums">+{lastMatch.xpGained} XP</p>
        </div>
      </div>
    </Card>
  );
}
