import { useEffect, useState } from "react";
import { getSocket } from "@/lib/socket";

type FriendPresence = {
  user: { id: string };
  online: boolean;
};

type ProfilePresence = {
  viewerId: string;
  userId: string;
  online: boolean;
};

export function useProfilePresence(userId?: string, viewerId?: string) {
  const friendId = userId === viewerId ? undefined : userId;
  const [presence, setPresence] = useState<ProfilePresence | null>(null);

  useEffect(() => {
    if (!friendId || !viewerId) return;

    const currentViewerId = viewerId;
    const socket = getSocket();
    let request: AbortController | undefined;
    let latestOnline: boolean | undefined;

    function onPresence(event: { userId: string; online: boolean }) {
      if (event.userId !== friendId) return;
      latestOnline = event.online;
      setPresence((current) =>
        current?.userId === friendId && current.viewerId === currentViewerId
          ? { ...current, online: event.online }
          : current,
      );
    }

    async function loadPresence() {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      const { signal } = controller;
      latestOnline = undefined;

      try {
        const response = await fetch("/api/friends", {
          credentials: "include",
          cache: "no-store",
          signal,
        });
        if (!response.ok) return;

        const friends: FriendPresence[] = await response.json();
        if (signal.aborted) return;

        const friend = friends.find(({ user }) => user.id === friendId);
        setPresence(friend
          ? { viewerId: currentViewerId, userId: friend.user.id, online: latestOnline ?? friend.online }
          : null);
      } catch {
        // Keep the last known status if the friends request fails.
      }
    }

    socket.on("friend:presence", onPresence);
    socket.on("connect", loadPresence);
    void loadPresence();

    return () => {
      request?.abort();
      socket.off("friend:presence", onPresence);
      socket.off("connect", loadPresence);
    };
  }, [friendId, viewerId]);

  return presence && presence.userId === friendId && presence.viewerId === viewerId
    ? presence.online
    : undefined;
}
