import { useEffect, useState } from "react";
import { getProblem } from "@/features/challenges/lib/problemApi";
import type { Challenge } from "@/features/challenges/types/challenge";
import { getSocket } from "@/lib/socket";
import type { ActiveRoom, RoomMember } from "../types/room";

type MatchResult = {
  roomId: number;
  winnerId: string | null;
};

const RESULT_POLL_INTERVAL_MS = 5_000;

export function useRoomMatch(roomId: string | undefined) {
  const [match, setMatch] = useState<{
    id: number;
    code: string;
    creatorId: string;
    members: RoomMember[];
    challenge: Challenge;
    endsAt: number;
  } | null>(null);
  const [result, setResult] = useState<MatchResult | null>(null);
  const [error, setError] = useState("");
  const activeRoomId = match?.id;
  const activeRoomCode = match?.code;
  const hasResult = result !== null && result.roomId === activeRoomId;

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
        const room: ActiveRoom | null = body.trim() ? JSON.parse(body) : null;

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
    if (activeRoomId == null || !activeRoomCode || hasResult) return;

    const socket = getSocket();
    const controller = new AbortController();
    const { signal } = controller;
    const roomUrl = `/api/room/${encodeURIComponent(activeRoomCode)}`;
    let pollTimer: number | undefined;
    let checking = false;
    let checkAfterSubscribe = false;

    function stopPolling() {
      window.clearInterval(pollTimer);
      pollTimer = undefined;
    }

    function handleFinished(event: MatchResult) {
      if (!signal.aborted && event.roomId === activeRoomId) {
        stopPolling();
        setResult(event);
      }
    }

    async function checkResult() {
      if (signal.aborted || checking) return;
      checking = true;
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
        // A later poll or socket event can still deliver the result.
      } finally {
        checking = false;
        if (checkAfterSubscribe) {
          checkAfterSubscribe = false;
          void checkResult();
        }
      }
    }

    function startPolling() {
      if (pollTimer === undefined) {
        pollTimer = window.setInterval(checkResult, RESULT_POLL_INTERVAL_MS);
      }
    }

    function onDisconnect() {
      startPolling();
      void checkResult();
    }

    function subscribe() {
      startPolling();
      socket.timeout(5_000).emit("room:subscribe", { roomId: activeRoomId }, (
        error: Error | null,
        acknowledgement?: { ok: boolean },
      ) => {
        if (signal.aborted) return;
        if (!error && acknowledgement?.ok && socket.connected) stopPolling();
        if (checking) {
          checkAfterSubscribe = true;
        } else {
          void checkResult();
        }
      });
    }

    socket.on("room:finished", handleFinished);
    socket.on("connect", subscribe);
    socket.on("disconnect", onDisconnect);
    if (socket.connected) {
      subscribe();
    } else {
      onDisconnect();
    }

    return () => {
      controller.abort();
      stopPolling();
      socket.off("room:finished", handleFinished);
      socket.off("connect", subscribe);
      socket.off("disconnect", onDisconnect);
      if (socket.connected) {
        socket.emit("room:unsubscribe", { roomId: activeRoomId });
      }
    };
  }, [activeRoomId, activeRoomCode, hasResult]);

  return { match, result, error, setResult };
}
