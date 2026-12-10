import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
import { rememberActiveRoom } from "@/features/rooms/lib/activeRoom";

type JoinSource = "form" | "table";

type JoinError = {
  source: JoinSource;
  message: string;
};

export function useJoinRoom() {
  const [joinError, setJoinError] = useState<JoinError | null>(null);
  const [isJoining, setIsJoining] = useState(false);
  const navigate = useNavigate();

  async function joinRoom(code: string, source: JoinSource) {
    if (!code || isJoining) return;
    setJoinError(null);
    setIsJoining(true);

    try {
      const response = await fetch("/api/room/join", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code }),
      });

      if (!response.ok) {
        const message = await readApiErrorMessage(response, "Could not join room.");
        setJoinError({ source, message });
        return;
      }

      const room = await response.json();
      rememberActiveRoom(room.code);
      navigate("/room", {
        state: {
          id: room.id,
          code: room.code,
          visibility: room.visibility,
          maxPlayers: room.maxPlayers,
          timeLimit: room.durationSeconds / 60,
          creatorId: room.creatorId,
          members: room.members,
        },
      });
    } catch {
      setJoinError({
        source,
        message: "Could not confirm that you joined the room.",
      });
    } finally {
      setIsJoining(false);
    }
  }

  return { joinRoom, isJoining, joinError };
}
