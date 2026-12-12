import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ArrowRight, Users } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";

type ActiveRoom = {
  id: number;
  code: string;
  creatorId: string;
  visibility: "public" | "private";
  maxPlayers: number;
  durationSeconds: number;
  status: "waiting" | "in_progress";
  startedAt: string | null;
  endsAt: string | null;
  members: { userId: string }[];
};

export function ActiveRoomCard() {
  const navigate = useNavigate();
  const [room, setRoom] = useState<ActiveRoom | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let timer: number | undefined;

    async function checkRoom() {
      try {
        const response = await fetch("/api/room/active", {
          credentials: "include",
          cache: "no-store",
          signal,
        });

        if (signal.aborted) return;
        if (response.status === 401 || response.status === 404) {
          setRoom(null);
          return;
        }
        if (!response.ok) return;

        const body = await response.text();
        const activeRoom: ActiveRoom | null = body.trim()
          ? JSON.parse(body)
          : null;

        if (!signal.aborted) setRoom(activeRoom);
      } catch {
        // Keep the last result and retry after a temporary failure.
      } finally {
        if (!signal.aborted) {
          timer = window.setTimeout(() => void checkRoom(), 5_000);
        }
      }
    }

    void checkRoom();

    return () => {
      controller.abort();
      window.clearTimeout(timer);
    };
  }, []);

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
        status: activeRoom.status,
        startedAt: activeRoom.startedAt,
        endsAt: activeRoom.endsAt,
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
