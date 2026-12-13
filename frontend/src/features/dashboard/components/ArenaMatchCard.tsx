import { useState, type SubmitEvent } from "react";
import { LogIn, Plus, Swords } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { RoomSettings } from "@/features/rooms/components/RoomSettings";
import { PublicRoomsTable } from "./PublicRoomsTable";
import { useJoinRoom } from "../hooks/useJoinRoom";

export function ArenaMatchCard() {
  const [isRoomSettingsOpen, setIsRoomSettingsOpen] = useState(false);
  const { joinRoom, isJoining, joinError } = useJoinRoom();

  function handleJoinRoom(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    const values = new FormData(event.currentTarget);
    const code = String(values.get("code") ?? "").trim();

    void joinRoom(code, "form");
  }

  return (
    <Card
      as="section"
      variant="gradient"
      padding="none"
      className="@container min-w-0 overflow-hidden"
    >
      <CardHeader className="mb-0 flex flex-wrap items-center justify-between gap-gutter space-y-0 border-b border-border bg-linear-to-br from-accent/10 to-transparent p-gutter">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-ui border border-accent/30 bg-accent/10 text-accent">
            <Swords aria-hidden="true" className="size-5" />
          </span>
          <h2 className="text-2xl font-bold uppercase leading-tight tracking-ui text-foreground">
            The <span className="text-accent">Arena</span>
          </h2>
        </div>
        <Button
          aria-haspopup="dialog"
          className="w-full @sm:w-auto"
          onClick={() => setIsRoomSettingsOpen(true)}
        >
          <Plus aria-hidden="true" className="size-4" />
          Create Room
        </Button>
      </CardHeader>

      <CardContent className="flex flex-col gap-gutter p-gutter">
        <div className="min-w-0 space-y-3 rounded-ui border border-border bg-background/50 p-4">
          <h3 className="flex items-center gap-2 text-sm font-bold uppercase tracking-ui text-foreground">
            <LogIn aria-hidden="true" className="size-4 text-accent" />
            Join Room
          </h3>
          <form
            onSubmit={handleJoinRoom}
            className="grid w-full gap-2 @sm:grid-cols-[minmax(0,1fr)_auto] @sm:items-end"
          >
            <Input
              name="code"
              label="Room code"
              placeholder="Enter room code"
              autoComplete="off"
              required
            />
            <Button type="submit" variant="outline" disabled={isJoining}>
              Join Room
            </Button>
          </form>
          {joinError?.source === "form" && (
            <p role="alert" className="text-sm text-destructive">
              {joinError.message}
            </p>
          )}
        </div>
        <PublicRoomsTable
          onJoinRoom={(code) => joinRoom(code, "table")}
          isJoining={isJoining}
          joinError={joinError?.source === "table" ? joinError.message : undefined}
        />
      </CardContent>

      <RoomSettings
        open={isRoomSettingsOpen}
        onClose={() => setIsRoomSettingsOpen(false)}
      />
    </Card>
  );
}
