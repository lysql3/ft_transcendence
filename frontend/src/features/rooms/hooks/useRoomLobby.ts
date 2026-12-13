import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
import { getSocket } from "@/lib/socket";
import type { RoomLobbyState, RoomMember } from "../types/room";

export function useRoomLobby(settings: RoomLobbyState | null, userId: string | undefined) {
  const [exitError, setExitError] = useState("");
  const [isExiting, setIsExiting] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const startRequest = useRef<AbortController | null>(null);
  const [startError, setStartError] = useState("");
  const navigate = useNavigate();
  const roomId = settings?.id;
  const roomCode = settings?.code;
  const [members, setMembers] = useState(() => settings?.members ?? []);

  const isHost = Boolean(
    settings?.creatorId && settings.creatorId === userId,
  );

  useEffect(() => {
    if (roomId == null) return;

    const socket = getSocket();
    let roomRequest: AbortController | undefined;
    let statusTimer: number | undefined;
    let disposed = false;

    async function refreshRoom() {
      if (!roomCode) return;

      window.clearTimeout(statusTimer);
      roomRequest?.abort();
      const controller = new AbortController();
      roomRequest = controller;
      const { signal } = controller;

      try {
        const response = await fetch(
          `/api/room/${encodeURIComponent(roomCode)}`,
          {
            credentials: "include",
            cache: "no-store",
            signal,
          },
        );

        if (!response.ok) return;

        const room: { members: RoomMember[]; status: string } =
          await response.json();

        if (signal.aborted) return;
        if (room.status === "in_progress") {
          navigate(`/room/${roomId}/match`, { replace: true });
          return;
        }
        setMembers(room.members);
      } catch {
        // Keep the current list if the request is cancelled or the network is down.
      } finally {
        if (!isHost && !signal.aborted) {
          statusTimer = window.setTimeout(() => void refreshRoom(), 5_000);
        }
      }
    }

    function subscribe() {
      socket.timeout(5_000).emit("room:subscribe", { roomId }, () => {
        if (!disposed) void refreshRoom();
      });
    }

    function handleRoomClosed(event: { roomId: number }) {
      if (event.roomId !== roomId) return;
      navigate("/dashboard", { replace: true });
    }

    function handleRoomStarted(event: { roomId: number }) {
      if (event.roomId !== roomId || isHost) return;
      navigate(`/room/${event.roomId}/match`, { replace: true });
    }

    function handleMemberJoined(event: { roomId: number; userId: string }) {
      if (event.roomId !== roomId) return;

      setMembers((current) => {
        if (current.some(({ userId }) => userId === event.userId))
          return current;
        return [...current, { userId: event.userId }];
      });
      void refreshRoom();
    }

    function handleMemberLeft(event: { roomId: number; userId: string }) {
      if (event.roomId !== roomId) return;

      setMembers((current) =>
        current.filter(({ userId }) => userId !== event.userId),
      );
      void refreshRoom();
    }

    socket.on("connect", subscribe);
    socket.on("room:closed", handleRoomClosed);
    socket.on("room:started", handleRoomStarted);
    socket.on("room:member_joined", handleMemberJoined);
    socket.on("room:member_left", handleMemberLeft);
    if (socket.connected) {
      subscribe();
    } else {
      void refreshRoom();
    }

    return () => {
      disposed = true;
      window.clearTimeout(statusTimer);
      roomRequest?.abort();
      startRequest.current?.abort();
      socket.off("connect", subscribe);
      socket.off("room:closed", handleRoomClosed);
      socket.off("room:member_joined", handleMemberJoined);
      socket.off("room:member_left", handleMemberLeft);
      socket.off("room:started", handleRoomStarted);
      if (socket.connected) {
        socket.emit("room:unsubscribe", { roomId });
      }
    };
  }, [roomId, roomCode, navigate, isHost]);

  async function handleExitRoom() {
    if (settings?.id == null || isExiting || isStarting) return;

    const roomUrl = `/api/room/${settings.id}`;
    setExitError("");
    setIsExiting(true);
    try {
      const response = await fetch(isHost ? roomUrl : `${roomUrl}/leave`, {
        method: isHost ? "DELETE" : "POST",
        credentials: "include",
      });

      if (!response.ok) {
        setExitError(
          await readApiErrorMessage(response, "Could not exit room."),
        );
        return;
      }

      navigate("/dashboard", { replace: true });
    } catch {
      setExitError(
        "Could not confirm that you exited the room. Please try again.",
      );
    } finally {
      setIsExiting(false);
    }
  }

  async function handleStartRoom() {
    if (
      roomId == null ||
      !isHost ||
      members.length < 2 ||
      isExiting ||
      startRequest.current
    )
      return;

    const controller = new AbortController();
    startRequest.current = controller;
    const { signal } = controller;
    setStartError("");
    setIsStarting(true);

    try {
      const response = await fetch(`/api/room/${roomId}/start`, {
        method: "POST",
        credentials: "include",
        signal,
      });

      if (!response.ok) {
        throw new Error(
          await readApiErrorMessage(response, "Could not start the room."),
        );
      }

      if (!signal.aborted) {
        navigate(`/room/${roomId}/match`, { replace: true });
      }
    } catch (error) {
      if (signal.aborted) return;
      setStartError(
        error instanceof Error ? error.message : "Could not start the room.",
      );
    } finally {
      startRequest.current = null;
      if (!signal.aborted) setIsStarting(false);
    }
  }

  return {
    members,
    isHost,
    isExiting,
    isStarting,
    exitError,
    startError,
    handleExitRoom,
    handleStartRoom,
  };
}
