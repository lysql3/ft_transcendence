import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import {
  forgetActiveRoom,
  getRememberedRoomCode,
} from "../lib/activeRoom";

type ActiveRoom = {
  id: number;
  code: string;
  creatorId: string;
  visibility: "public" | "private";
  maxPlayers: number;
  durationSeconds: number;
  status: string;
  members: { userId: string }[];
};

export function ActiveRoomCard({ userId }: { userId: string }) {
  const navigate = useNavigate();
  const [room, setRoom] = useState<ActiveRoom | null>(null);

  useEffect(() => {
    const code = getRememberedRoomCode();
    if (!code) return;

    const controller = new AbortController();
    const { signal } = controller;
    let timer: number | undefined;

    async function checkRoom(roomCode: string) {
      try {
        const response = await fetch(
          `/api/room/${encodeURIComponent(roomCode)}`,
          { credentials: "include", cache: "no-store", signal },
        );

        if (signal.aborted) return;

        if (response.status === 404) {
          forgetActiveRoom(roomCode);
          setRoom(null);
          return;
        }

        if (response.ok) {
          const current: ActiveRoom = await response.json();
          if (signal.aborted) return;

          const isActive =
            current.status === "waiting" || current.status === "in_progress";
          const belongsToUser =
            current.creatorId === userId ||
            current.members.some((member) => member.userId === userId);

          if (!isActive || !belongsToUser) {
            forgetActiveRoom(roomCode);
            setRoom(null);
            return;
          }

          setRoom(current);
        }
      } catch {
        // A network error leaves the saved code available for the next check.
      }

      if (!signal.aborted) {
        timer = window.setTimeout(() => void checkRoom(roomCode), 5_000);
      }
    }

    void checkRoom(code);

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, [userId]);

  if (!room) return null;

  function returnToRoom(activeRoom: ActiveRoom) {
    navigate("/room", {
      state: {
        id: activeRoom.id,
        code: activeRoom.code,
        creatorId: activeRoom.creatorId,
        visibility: activeRoom.visibility,
        maxPlayers: activeRoom.maxPlayers,
        timeLimit: activeRoom.durationSeconds / 60,
        members: activeRoom.members,
      },
    });
  }

  return (
    <aside
      aria-label="Active room"
      className="fixed right-gutter top-20 z-20 max-w-[calc(100%-2rem)]"
    >
      <Card variant="solid" padding="none" className="p-2 sm:p-3">
        <p className="mb-2 hidden items-center gap-2 text-xs text-muted-foreground sm:flex">
          <Users aria-hidden="true" className="size-4 text-accent" />
          {room.status === "waiting"
            ? `${room.members.length}/${room.maxPlayers} players`
            : "Room in progress"}
        </p>
        <Button size="sm" variant="outline" onClick={() => returnToRoom(room)}>
          Return to room
          <ArrowRight aria-hidden="true" className="size-4" />
        </Button>
      </Card>
    </aside>
  );
}