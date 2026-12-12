import {
  ArrowLeft,
  Clock3,
  Code,
  Copy,
  Globe,
  Lock,
  Plus,
  Swords,
  UserPlus,
  Users,
} from "lucide-react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ThemedBackground } from "@/components/ui/ThemedBackground";
import { authClient } from "@/features/auth/lib/authClient";
import { cn } from "@/lib/cn";
import { getIdenticonUrl } from "@/lib/identicon";
import type { RoomPreviewSettings } from "./RoomSettings";
import { useEffect, useRef, useState } from "react";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
import { getSocket } from "@/lib/socket";

type LobbyFriend = {
  user: {
    id: string;
    username: string | null;
    image: string | null;
  };
};

type RoomMember = {
  userId: string;
  user?: {
    username: string | null;
    image: string | null;
  };
};

export default function RoomPage() {
  const { state } = useLocation();
  const settings = state as
    | (RoomPreviewSettings & {
        code?: string;
        id?: number;
        creatorId?: string;
        members?: RoomMember[];
        status?: "waiting" | "in_progress";
      })
    | null;
  const [friends, setFriends] = useState<LobbyFriend[]>([]);
  const [friendsStatus, setFriendsStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");
  const [exitError, setExitError] = useState("");
  const [isExiting, setIsExiting] = useState(false);
  const [isStarting, setIsStarting] = useState(false);
  const startRequest = useRef<AbortController | null>(null);
  const [startError, setStartError] = useState("");
  const { data: session } = authClient.useSession();
  const navigate = useNavigate();
  const roomId = settings?.id;
  const roomCode = settings?.code;
  const [members, setMembers] = useState(() => settings?.members ?? []);

  const isHost = Boolean(
    settings?.creatorId && settings.creatorId === session?.user.id,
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

  useEffect(() => {
    const controller = new AbortController();

    async function loadFriends() {
      try {
        const response = await fetch("/api/friends", {
          credentials: "include",
          signal: controller.signal,
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data: LobbyFriend[] = await response.json();
        if (controller.signal.aborted) return;
        setFriends(data);
        setFriendsStatus("ready");
      } catch {
        if (!controller.signal.aborted) setFriendsStatus("error");
      }
    }

    void loadFriends();
    return () => controller.abort();
  }, []);

  if (!settings) return <Navigate to="/dashboard" replace />;
  if (settings.status === "in_progress" && roomId != null) {
    return <Navigate to={`/room/${roomId}/match`} replace />;
  }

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

  const VisibilityIcon = settings.visibility === "public" ? Globe : Lock;
  const playerCount = members.length;
  const availableFriends = friends.filter(
    ({ user }) => !members.some(({ userId }) => userId === user.id),
  );
  const openSlots = Math.max(0, settings.maxPlayers - playerCount);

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
            <section aria-labelledby="room-players" className="min-w-0">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2
                  id="room-players"
                  className="flex items-center gap-2 text-sm font-bold uppercase tracking-ui"
                >
                  <Users aria-hidden="true" className="size-4 text-accent" />
                  Players
                </h2>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {playerCount} / {settings.maxPlayers}
                </span>
              </div>
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                {members.map(({ userId, user }, index) => {
                  const memberIsHost = userId === settings.creatorId;
                  const ownProfile =
                    session?.user.id === userId ? session.user : undefined;
                  const profile = user ?? ownProfile;
                  const name =
                    profile?.username ??
                    (memberIsHost ? "Host" : `Player ${index + 1}`);

                  return (
                    <li
                      key={userId}
                      className={cn(
                        "grid min-w-0 justify-items-center gap-2 rounded-ui border p-2",
                        memberIsHost
                          ? "border-accent/30 bg-accent/5"
                          : "border-border bg-background/50",
                      )}
                    >
                      <Avatar
                        name={name}
                        src={profile?.image}
                        fallbackSrc={getIdenticonUrl(profile?.username, userId)}
                        className="size-11"
                      />
                      <p className="max-w-full truncate text-xs" title={name}>
                        {name}
                        {memberIsHost && profile?.username && (
                          <span className="sr-only"> (host)</span>
                        )}
                      </p>
                    </li>
                  );
                })}
                {Array.from({ length: openSlots }, (_, index) => (
                  <li
                    key={index}
                    className="grid min-w-0 justify-items-center gap-2 rounded-ui border border-dashed border-border p-2 text-muted-foreground"
                  >
                    <span className="grid size-11 place-items-center">
                      <Plus aria-hidden="true" className="size-4" />
                    </span>
                    <span className="text-center text-xs">Open slot</span>
                  </li>
                ))}
              </ul>
            </section>

            <Card
              as="section"
              aria-labelledby="room-invites"
              variant="outline"
              padding="none"
              className="w-full max-w-64 min-w-0 self-start bg-background/50 p-3"
            >
              <h2
                id="room-invites"
                className="flex items-center gap-2 text-sm font-bold uppercase tracking-ui"
              >
                <UserPlus aria-hidden="true" className="size-4 text-accent" />
                Invite Friends
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Invites unavailable for now.
              </p>
              {(friendsStatus !== "ready" || friends.length === 0) && (
                <p
                  role={friendsStatus === "error" ? "alert" : "status"}
                  className={cn(
                    "mt-3 rounded-ui border border-dashed border-border px-3 py-4 text-center text-xs",
                    friendsStatus === "error"
                      ? "text-destructive"
                      : "text-muted-foreground",
                  )}
                >
                  {friendsStatus === "loading" && "Loading friends…"}
                  {friendsStatus === "error" && "Could not load friends."}
                  {friendsStatus === "ready" && "No accepted friends yet."}
                </p>
              )}
              <ul className="mt-3 grid grid-cols-2 gap-2 empty:hidden">
                {availableFriends.map(({ user }) => {
                  const friend = user.username ?? "Player";

                  return (
                    <li
                      key={user.id}
                      className="grid min-w-0 justify-items-center gap-1.5 rounded-ui border border-border bg-background/50 p-2"
                    >
                      <div className="relative">
                        <Avatar
                          name={friend}
                          src={user.image}
                          fallbackSrc={getIdenticonUrl(user.username, user.id)}
                          className="size-10"
                        />
                        <button
                          type="button"
                          disabled
                          aria-label={`Invite ${friend}`}
                          className="absolute -right-1 -bottom-1 grid size-5 cursor-not-allowed place-items-center rounded-ui border border-border bg-popover text-muted-foreground"
                        >
                          <Plus aria-hidden="true" className="size-3.5" />
                        </button>
                      </div>
                      <p className="max-w-full truncate text-xs" title={friend}>
                        {friend}
                      </p>
                    </li>
                  );
                })}
              </ul>
              {friends.length > 0 && availableFriends.length === 0 && (
                <div
                  role="status"
                  className="mt-3 grid justify-items-center gap-2 rounded-ui border border-dashed border-border bg-background/50 px-3 py-4 text-center"
                >
                  <span className="grid size-8 place-items-center rounded-ui bg-accent/10 text-accent">
                    <Users aria-hidden="true" className="size-4" />
                  </span>
                  <p className="text-xs leading-relaxed text-muted-foreground">
                    All your friends are already in the room.
                  </p>
                </div>
              )}
            </Card>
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
