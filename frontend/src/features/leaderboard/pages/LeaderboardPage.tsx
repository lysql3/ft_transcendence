import { Trophy } from "lucide-react";
import leaderboardBackground from "@/assets/images/LeaderBoardBackground.jpeg";
import { ThemedBackground } from "@/components/ui/ThemedBackground";
import LeaderboardTable from "../components/LeaderboardTable";

export default function LeaderboardPage() {
  return (
    <ThemedBackground image={leaderboardBackground}>
      <main className="mx-auto flex w-full max-w-page flex-col gap-8 px-gutter py-8 sm:py-12">
        <header className="space-y-4 border-b border-border pb-8">
          <div className="flex items-center gap-3 text-accent">
            <Trophy aria-hidden="true" className="size-7 shrink-0 sm:size-10" />
            <h1 className="text-3xl font-extrabold uppercase tracking-ui sm:text-5xl">
              Leaderboard
            </h1>
          </div>
          <p className="text-sm text-muted-foreground sm:text-base">
            Global player rankings by Elo rating.
          </p>
        </header>

        <LeaderboardTable />
      </main>
    </ThemedBackground>
  );
}
