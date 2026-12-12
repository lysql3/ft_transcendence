import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import { Spinner } from "@/components/ui/Spinner";
import ChallengeWorkspace from "@/features/challenges/components/ChallengeWorkspace";
import { getProblem } from "@/features/challenges/lib/problemApi";
import type { Challenge } from "@/features/challenges/types/challenge";
import { MatchTimer } from "../component/MatchTimer";

type ActiveMatch = {
  id: number;
  status: "waiting" | "in_progress";
  endsAt: string | null;
  problem: { slug: string } | null;
};

export default function RoomMatchPage() {
  const { roomId } = useParams();
  const [match, setMatch] = useState<{
    challenge: Challenge;
    endsAt: number;
  } | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;

    async function loadMatch() {
      try {
        const response = await fetch("/api/room/active", {
          credentials: "include",
          cache: "no-store",
          signal,
        });

        if (!response.ok) {
          throw new Error("Could not load your active room.");
        }

        const body = await response.text();
        const room: ActiveMatch | null = body.trim() ? JSON.parse(body) : null;

        if (
          !room ||
          String(room.id) !== roomId ||
          room.status !== "in_progress" ||
          !room.problem ||
          !room.endsAt
        ) {
          throw new Error("This match is unavailable.");
        }

        const endsAt = Date.parse(room.endsAt);
        if (!Number.isFinite(endsAt)) {
          throw new Error("Could not read the match end time.");
        }

        const challenge = await getProblem(room.problem.slug, signal);
        if (!signal.aborted) setMatch({ challenge, endsAt });
      } catch (failure) {
        if (!signal.aborted) {
          setError(
            failure instanceof Error
              ? failure.message
              : "Could not load the match.",
          );
        }
      }
    }

    void loadMatch();
    return () => controller.abort();
  }, [roomId]);

  if (error)
    return (
      <p role="alert" className="p-gutter">
        {error}
      </p>
    );
  if (!match) return <Spinner label="Loading match" />;

  return (
    <main className="p-gutter">
      <header className="mb-gutter flex flex-wrap items-center justify-between gap-inline">
        <h1 className="text-xl font-bold tracking-ui">Room Match</h1>
        <MatchTimer endsAt={match.endsAt} />
      </header>

      <ChallengeWorkspace challenge={match.challenge} />
    </main>
  );
}
