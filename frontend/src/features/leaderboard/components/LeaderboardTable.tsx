import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import type { LeaderboardEntry } from "../types/leaderboard";
import LeaderboardPlayerRow from "./LeaderboardPlayerRow";

type LeaderboardResponse = {
  items: LeaderboardEntry[];
  page: number;
  limit: number;
  total: number;
};

type LoadState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; data: LeaderboardResponse };

export default function LeaderboardTable() {
  const [page, setPage] = useState(1);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<LoadState>({ status: "loading" });

  useEffect(() => {
    const controller = new AbortController();

    async function loadLeaderboard() {
      try {
        const response = await fetch(`/api/users/leaderboard?page=${page}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not load leaderboard");

        const data: LeaderboardResponse = await response.json();
        if (!controller.signal.aborted) {
          setResult({ status: "ready", data });
        }
      } catch {
        if (!controller.signal.aborted) {
          setResult({ status: "error" });
        }
      }
    }

    void loadLeaderboard();
    return () => controller.abort();
  }, [page, attempt]);

  function goToPage(nextPage: number) {
    setResult({ status: "loading" });
    setPage(nextPage);
  }

  const data = result.status === "ready" ? result.data : undefined;
  const pageCount = data ? Math.max(1, Math.ceil(data.total / data.limit)) : 1;

  return (
    <Card variant="solid" padding="none" className="overflow-hidden">
      {result.status === "loading" && (
        <div className="flex items-center justify-center gap-3 p-8 text-muted-foreground">
          <Spinner size="sm" label="Loading rankings" />
          <span aria-hidden="true">Loading rankings…</span>
        </div>
      )}

      {result.status === "error" && (
        <div className="flex flex-wrap items-center gap-4 p-gutter">
          <p role="alert">Unable to load the rankings.</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setResult({ status: "loading" });
              setAttempt((previous) => previous + 1);
            }}
          >
            Try again
          </Button>
        </div>
      )}

      {data && data.items.length === 0 && (
        <p className="p-gutter text-muted-foreground">
          {page === 1 ? "No ranked players yet." : "No players on this page."}
        </p>
      )}

      {data && data.items.length > 0 && (
        <table className="w-full table-fixed text-left text-sm">
          <caption className="sr-only">Global rankings by total XP</caption>
          <thead className="bg-secondary text-xs uppercase tracking-ui text-muted-foreground">
            <tr>
              <th scope="col" className="w-16 px-3 py-4 sm:w-24 sm:px-gutter">
                Rank
              </th>
              <th scope="col" className="px-2 py-4">
                Player
              </th>
              <th
                scope="col"
                className="w-28 px-3 py-4 text-right sm:w-32 sm:px-gutter"
              >
                Total XP
              </th>
            </tr>
          </thead>
          <tbody>
            {data.items.map((entry) => (
              <LeaderboardPlayerRow key={entry.id} entry={entry} />
            ))}
          </tbody>
        </table>
      )}

      {data && (pageCount > 1 || page > 1) && (
        <nav
          aria-label="Leaderboard pages"
          className="flex flex-wrap items-center justify-between gap-3 border-t border-border p-gutter"
        >
          <Button
            variant="outline"
            size="sm"
            disabled={page <= 1}
            onClick={() => goToPage(Math.min(page - 1, pageCount))}
          >
            Previous
          </Button>
          <span className="text-sm text-muted-foreground">
            Page {data.page} of {pageCount}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={page >= pageCount}
            onClick={() => goToPage(page + 1)}
          >
            Next
          </Button>
        </nav>
      )}
    </Card>
  );
}
