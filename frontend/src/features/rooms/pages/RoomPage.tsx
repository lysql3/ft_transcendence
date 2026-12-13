import { ArrowLeft, Clock3, Code, Copy, Globe, Lock, Swords } from "lucide-react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ThemedBackground } from "@/components/ui/ThemedBackground";
import { authClient } from "@/features/auth/lib/authClient";
import { RoomInvitePanel } from "../components/RoomInvitePanel";
import { RoomPlayers } from "../components/RoomPlayers";
import { useRoomLobby } from "../hooks/useRoomLobby";
import type { RoomLobbyState } from "../types/room";

export default function RoomPage() {
  const { state } = useLocation();
  const settings = state as RoomLobbyState | null;
  const { data: session } = authClient.useSession();
  const roomId = settings?.id;
  const {
    members,
    isHost,
    isExiting,
    isStarting,
    exitError,
    startError,
    handleExitRoom,
    handleStartRoom,
  } = useRoomLobby(settings, session?.user.id);

  if (!settings) return <Navigate to="/dashboard" replace />;
  if (settings.status === "in_progress" && roomId != null) {
    return <Navigate to={`/room/${roomId}/match`} replace />;
  }

  const VisibilityIcon = settings.visibility === "public" ? Globe : Lock;
  const playerCount = members.length;

  return (
    <ThemedBackground pattern="dashboard">
      <main className="mx-auto flex w-full max-w-page flex-col gap-stack p-gutter pb-20">
        <Link
          to="/dashboard"
          className="inline-flex w-fit items-center gap-2 rounded-ui text-sm text-muted-foreground hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to Arena
        </Link>

        <Card
          as="section"
          variant="gradient"
          padding="none"
          className="overflow-hidden"
        >
          <header className="flex flex-wrap items-center justify-between gap-gutter border-b border-border bg-linear-to-br from-accent/10 to-transparent p-gutter">
            <div className="flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-ui border border-accent/30 bg-accent/10 text-accent">
                <Swords aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h1 className="text-2xl font-bold uppercase tracking-ui">
                  Room Lobby
                </h1>
                <p className="text-xs text-muted-foreground">Room preview</p>
              </div>
            </div>

            <ul className="flex flex-wrap gap-2 text-xs">
              <li className="flex items-center gap-2 rounded-ui border border-border bg-background/60 px-3 py-2 capitalize">
                <VisibilityIcon
                  aria-hidden="true"
                  className="size-4 text-accent"
                />
                {settings.visibility}
              </li>
              <li className="flex items-center gap-2 rounded-ui border border-border bg-background/60 px-3 py-2">
                <Clock3 aria-hidden="true" className="size-4 text-accent" />
                {settings.timeLimit} min
              </li>
            </ul>
          </header>

          <div className="grid gap-gutter p-gutter md:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
            <RoomPlayers
              members={members}
              creatorId={settings.creatorId}
              maxPlayers={settings.maxPlayers}
              viewer={session?.user}
            />
            <RoomInvitePanel
              roomId={roomId}
              members={members}
              disabled={isStarting || isExiting}
            />
          </div>
          <footer className="flex flex-wrap items-center justify-center gap-3 border-t border-border bg-background/50 p-gutter">
            {settings.code && (
              <Button
                variant="outline"
                aria-label={`Copy room code ${settings.code}`}
                onClick={() => {
                  void navigator.clipboard
                    .writeText(settings.code ?? "")
                    .catch((error) => {
                      console.error("Could not copy room code:", error);
                    });
                }}
              >
                <span className="normal-case">{settings.code}</span>
                <Copy aria-hidden="true" className="size-4" />
              </Button>
            )}

            {isHost && (
              <Button
                className="w-full sm:w-auto"
                loading={isStarting}
                disabled={playerCount < 2 || isExiting}
                onClick={handleStartRoom}
              >
                <Code aria-hidden="true" className="size-4" />
                Start Coding
              </Button>
            )}
            {settings.id != null && settings.creatorId && session?.user.id && (
              <Button
                variant="outline"
                loading={isExiting}
                disabled={isStarting}
                onClick={handleExitRoom}
              >
                {isHost ? "Close Room" : "Leave Room"}
              </Button>
            )}
          </footer>
          {exitError && (
            <p
              role="alert"
              className="px-gutter pb-3 text-center text-sm text-destructive"
            >
              {exitError}
            </p>
          )}
          {startError && (
            <p
              role="alert"
              className="px-gutter pb-3 text-center text-sm text-destructive"
            >
              {startError}
            </p>
          )}
        </Card>
      </main>
    </ThemedBackground>
  );
}
