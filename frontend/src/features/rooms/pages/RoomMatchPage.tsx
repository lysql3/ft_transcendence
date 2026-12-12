import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Spinner } from "@/components/ui/Spinner";
import { authClient } from "@/features/auth/lib/authClient";
import ChallengeWorkspace from "@/features/challenges/components/ChallengeWorkspace";
import { getProblem } from "@/features/challenges/lib/problemApi";
import type { Challenge } from "@/features/challenges/types/challenge";
import { getSocket } from "@/lib/socket";
import { MatchExitButton } from "../component/MatchExitButton";
import { MatchResultPopup } from "../component/MatchResultPopup";
import { MatchTimer } from "../component/MatchTimer";

type MatchMember = {
  userId: string;
  user: { username: string | null };
};

type MatchResult = {
  roomId: number;
  winnerId: string | null;
};

type ActiveMatch = {
  id: number;
  code: string;
  creatorId: string;
  members: MatchMember[];
  status: "waiting" | "in_progress";
  endsAt: string | null;
  problem: { slug: string } | null;
};

export default function RoomMatchPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const [match, setMatch] = useState<{
    id: number;
    code: string;
    creatorId: string;
    members: MatchMember[];
    challenge: Challenge;
    endsAt: number;
  } | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [error, setError] = useState("");
  const activeRoomId = match?.id;
  const activeRoomCode = match?.code;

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
        if (!signal.aborted) {
          setMatch({
            id: room.id,
            code: room.code,
            creatorId: room.creatorId,
            members: room.members,
            challenge,
            endsAt,
          });
        }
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

  useEffect(() => {
    if (activeRoomId == null || !activeRoomCode) return;

    const socket = getSocket();
    const controller = new AbortController();
    const { signal } = controller;
    const roomUrl = `/api/room/${encodeURIComponent(activeRoomCode)}`;

    function handleFinished(event: MatchResult) {
      if (!signal.aborted && event.roomId === activeRoomId) {
        setResult(event);
      }
    }

    async function checkResult() {
      try {
        const response = await fetch(roomUrl, {
          credentials: "include",
          cache: "no-store",
          signal,
        });
        if (!response.ok) return;

        const room: { id: number; status: string; winnerId: string | null } =
          await response.json();

        if (room.status === "finished") {
          handleFinished({ roomId: room.id, winnerId: room.winnerId });
        }
      } catch {
        // The socket can still deliver the result if the lookup fails.
      }
    }

    function subscribe() {
      socket.timeout(5_000).emit("room:subscribe", { roomId: activeRoomId }, () => {
        if (!signal.aborted) void checkResult();
      });
    }

    socket.on("room:finished", handleFinished);
    socket.on("connect", subscribe);
    if (socket.connected) {
      subscribe();
    } else {
      void checkResult();
    }

    return () => {
      controller.abort();
      socket.off("room:finished", handleFinished);
      socket.off("connect", subscribe);
      if (socket.connected) {
        socket.emit("room:unsubscribe", { roomId: activeRoomId });
      }
    };
  }, [activeRoomId, activeRoomCode]);

  if (error)
    return (
      <p role="alert" className="p-gutter">
        {error}
      </p>
    );
  if (!match) return <Spinner label="Loading match" />;

  const isHost = session?.user.id === match.creatorId;
  const winnerId = result?.winnerId;
  const winnerName = winnerId
    ? match.members.find((member) => member.userId === winnerId)?.user.username ||
      "Player"
    : null;
  const isWinner = Boolean(winnerId && winnerId === session?.user.id);

  return (
    <main className="p-gutter">
      <header className="mb-gutter flex flex-wrap items-center justify-between gap-inline">
        <h1 className="text-xl font-bold tracking-ui">Room Match</h1>
        {!result && (
          <div className="flex flex-wrap items-center gap-inline">
            <MatchTimer endsAt={match.endsAt} />
            {session?.user.id && (
              <MatchExitButton
                roomId={match.id}
                isHost={isHost}
                onSuccess={() => {
                  if (isHost) {
                    setResult((current) =>
                      current ?? { roomId: match.id, winnerId: null },
                    );
                  } else {
                    navigate("/dashboard", { replace: true });
                  }
                }}
              />
            )}
          </div>
        )}
      </header>

      {result ? (
        <MatchResultPopup
          winnerName={winnerName}
          isWinner={isWinner}
          onContinue={() => navigate("/dashboard", { replace: true })}
        />
      ) : (
        <ChallengeWorkspace challenge={match.challenge} />
      )}
    </main>
  );
}
