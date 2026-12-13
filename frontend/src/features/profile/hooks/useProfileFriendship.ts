import { useEffect, useRef, useState } from "react";
import { sendFriendRequest } from "@/features/friends/lib/sendFriendRequest";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
import { getSocket } from "@/lib/socket";

type FriendEntry = {
  user: { id: string };
  online?: boolean;
};

type Relationship =
  | { status: "friend"; online: boolean }
  | { status: "available" | "outgoing" | "incoming" }
  | { status: "error"; message: string };

type ProfileFriendship = {
  viewerId: string;
  userId: string;
  relationship: Relationship;
};

async function loadFriendEntries(url: string, signal: AbortSignal): Promise<FriendEntry[]> {
  const response = await fetch(url, {
    credentials: "include",
    cache: "no-store",
    signal,
  });

  if (!response.ok) {
    throw new Error(await readApiErrorMessage(response, "Could not check friendship status."));
  }

  return response.json();
}

export function useProfileFriendship(userId?: string, viewerId?: string) {
  const targetId = userId === viewerId ? undefined : userId;
  const [snapshot, setSnapshot] = useState<ProfileFriendship | null>(null);
  const [sendError, setSendError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [revision, setRevision] = useState(0);
  const sendRequest = useRef<AbortController | null>(null);
  const relationship = snapshot?.userId === targetId && snapshot?.viewerId === viewerId
    ? snapshot?.relationship
    : undefined;

  function refresh() {
    setRevision((current) => current + 1);
  }

  useEffect(() => {
    if (!targetId || !viewerId) return;

    const profile = { userId: targetId, viewerId };
    const socket = getSocket();
    let request: AbortController | undefined;
    let latestOnline: boolean | undefined;

    function onPresence(event: { userId: string; online: boolean }) {
      if (event.userId !== profile.userId) return;
      latestOnline = event.online;
      setSnapshot((current) =>
        current?.userId === profile.userId &&
        current.viewerId === profile.viewerId &&
        current.relationship.status === "friend"
          ? { ...current, relationship: { status: "friend", online: event.online } }
          : current,
      );
    }

    async function loadRelationship() {
      request?.abort();
      const controller = new AbortController();
      request = controller;
      const { signal } = controller;
      latestOnline = undefined;

      try {
        const friends = await loadFriendEntries("/api/friends", signal);
        const friend = friends.find(({ user }) => user.id === profile.userId);
        if (signal.aborted) return;

        if (friend) {
          setSnapshot({
            ...profile,
            relationship: { status: "friend", online: latestOnline ?? friend.online ?? false },
          });
          return;
        }

        const [incoming, outgoing] = await Promise.all([
          loadFriendEntries("/api/friends/requests?direction=incoming", signal),
          loadFriendEntries("/api/friends/requests?direction=outgoing", signal),
        ]);
        if (signal.aborted) return;

        const isTarget = ({ user }: FriendEntry) => user.id === profile.userId;
        const status = incoming.some(isTarget) ? "incoming"
          : outgoing.some(isTarget) ? "outgoing"
          : "available";
        setSnapshot({ ...profile, relationship: { status } });
      } catch (error) {
        if (!signal.aborted) {
          const message = error instanceof Error ? error.message : "Could not check friendship status.";
          setSnapshot((current) =>
            current?.userId === profile.userId && current.viewerId === profile.viewerId
              ? current
              : { ...profile, relationship: { status: "error", message } },
          );
        }
      }
    }

    function onNotification({ type }: { type: string }) {
      if (type === "friend_request" || type === "friend_accepted") {
        void loadRelationship();
      }
    }

    socket.on("friend:presence", onPresence);
    socket.on("notification:new", onNotification);
    socket.on("connect", loadRelationship);
    void loadRelationship();

    return () => {
      request?.abort();
      socket.off("friend:presence", onPresence);
      socket.off("notification:new", onNotification);
      socket.off("connect", loadRelationship);
    };
  }, [targetId, viewerId, revision]);

  useEffect(() => () => sendRequest.current?.abort(), [targetId, viewerId]);

  async function requestFriend(username: string) {
    if (!targetId || !viewerId || relationship?.status !== "available" || sendRequest.current) return;

    const controller = new AbortController();
    sendRequest.current = controller;
    const { signal } = controller;
    setSendError("");
    setIsSending(true);

    try {
      await sendFriendRequest(username, signal);
      if (!signal.aborted) {
        setSnapshot({ viewerId, userId: targetId, relationship: { status: "outgoing" } });
        refresh();
      }
    } catch (error) {
      if (!signal.aborted) {
        setSendError(error instanceof Error ? error.message : "Could not send the request.");
        refresh();
      }
    } finally {
      sendRequest.current = null;
      if (!signal.aborted) setIsSending(false);
    }
  }

  return { relationship, isSending, sendError, requestFriend, refresh };
}
