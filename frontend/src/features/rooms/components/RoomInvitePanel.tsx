import { UserPlus, Users } from "lucide-react";
import { useEffect, useState } from "react";
import { Card } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { getSocket } from "@/lib/socket";
import type { RoomMember } from "../types/room";
import { RoomInviteFriend, type RoomInviteFriendUser } from "./RoomInviteFriend";

type LobbyFriend = {
  user: RoomInviteFriendUser;
  online: boolean;
};

type RoomInvitePanelProps = {
  roomId: number | undefined;
  members: RoomMember[];
  disabled: boolean;
};

export function RoomInvitePanel({ roomId, members, disabled }: RoomInvitePanelProps) {
  const [friends, setFriends] = useState<LobbyFriend[]>([]);
  const [friendsStatus, setFriendsStatus] = useState<
    "loading" | "ready" | "error"
  >("loading");

  useEffect(() => {
    const socket = getSocket();
    let request: AbortController | undefined;
    let presenceUpdates = new Map<string, boolean>();

    function onPresence({ userId, online }: { userId: string; online: boolean }) {
      presenceUpdates.set(userId, online);
      setFriends((current) =>
        current.map((friend) =>
          friend.user.id === userId ? { ...friend, online } : friend,
        ),
      );
    }

    async function loadFriends() {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      const { signal } = controller;
      const updatesWhileLoading = new Map<string, boolean>();
      presenceUpdates = updatesWhileLoading;

      try {
        const response = await fetch("/api/friends", {
          credentials: "include",
          cache: "no-store",
          signal,
        });

        if (!response.ok) throw new Error(`HTTP ${response.status}`);

        const data: LobbyFriend[] = await response.json();
        if (signal.aborted) return;
        setFriends(data.map((friend) => ({
          ...friend,
          online: updatesWhileLoading.get(friend.user.id) ?? friend.online,
        })));
        setFriendsStatus("ready");
      } catch {
        if (!signal.aborted) {
          setFriendsStatus((status) => status === "ready" ? status : "error");
        }
      } finally {
        if (request === controller) request = undefined;
      }
    }

    function onNotification({ type }: { type: string }) {
      if (type === "friend_accepted") void loadFriends();
    }

    function refreshWhenVisible() {
      if (!document.hidden && !request) void loadFriends();
    }

    socket.on("friend:presence", onPresence);
    socket.on("notification:new", onNotification);
    socket.on("connect", loadFriends);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    const refreshTimer = window.setInterval(refreshWhenVisible, 10_000);
    void loadFriends();
    return () => {
      window.clearInterval(refreshTimer);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
      request?.abort();
      socket.off("friend:presence", onPresence);
      socket.off("notification:new", onNotification);
      socket.off("connect", loadFriends);
    };
  }, []);

  const availableFriends = friends.filter(
    ({ online, user }) => online && !members.some(({ userId }) => userId === user.id),
  );

  return (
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
        {availableFriends.map(({ user }) => (
          <RoomInviteFriend
            key={`${roomId}:${user.id}`}
            roomId={roomId}
            friend={user}
            disabled={disabled}
          />
        ))}
      </ul>
      {friendsStatus === "ready" && friends.length > 0 && availableFriends.length === 0 && (
        <div
          role="status"
          className="mt-3 grid justify-items-center gap-2 rounded-ui border border-dashed border-border bg-background/50 px-3 py-4 text-center"
        >
          <span className="grid size-8 place-items-center rounded-ui bg-accent/10 text-accent">
            <Users aria-hidden="true" className="size-4" />
          </span>
          <p className="text-xs leading-relaxed text-muted-foreground">
            No online friends available to invite.
          </p>
        </div>
      )}
    </Card>
  );
}
