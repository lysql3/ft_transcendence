import {
  Activity,
  Braces,
  ChartNoAxesColumnIncreasing,
  ChevronUp,
  CircleUserRound,
  Code,
  Crosshair,
  Medal,
  Palette,
  Shield,
  SlidersHorizontal,
  Terminal,
  Trophy,
  Wrench,
  Zap,
  type LucideIcon,
} from "lucide-react";
import "./page-patterns.css";

const patternIcons = {
  dashboard: [Activity, Crosshair, Zap],
  challenges: [Braces, Terminal, Code],
  leaderboard: [Trophy, Medal, ChartNoAxesColumnIncreasing],
  profile: [CircleUserRound, Shield, ChevronUp],
  settings: [SlidersHorizontal, Palette, Wrench],
} satisfies Record<string, LucideIcon[]>;

export type PagePatternName = keyof typeof patternIcons;

export function PagePattern({ pattern }: { pattern: PagePatternName }) {
  return (
    <div className="page-pattern absolute inset-0" data-pattern={pattern}>
      {patternIcons[pattern].map((Icon, index) => (
        <span className="page-pattern-motif" key={index}>
          <Icon strokeWidth={1.15} />
        </span>
      ))}
    </div>
  );
}
