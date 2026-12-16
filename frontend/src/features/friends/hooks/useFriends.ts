import { useEffect, useRef, useState } from "react";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
import { getSocket } from "@/lib/socket";

type Friendship = {
  id: number;
  user: {
    id: string;
    username: string | null;
    image: string | null;
  };
};

type Friend = Friendship & { online: boolean };

export function useFriends() {
  const [isOpen, setIsOpen] = useState(false);
  const [friends, setFriends] = useState<Friend[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [requests, setRequests] = useState<Friendship[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState("");
  const [busyRequestId, setBusyRequestId] = useState<number | null>(null);
  const [requestActionError, setRequestActionError] = useState("");
  const [friendsRevision, setFriendsRevision] = useState(0);
  const [requestsRevision, setRequestsRevision] = useState(0);
  const [friendToRemove, setFriendToRemove] = useState<Friend | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");
  const presenceUpdates = useRef(new Map<string, boolean>());

  async function removeFriend() {
    if (!friendToRemove || isRemoving) return;

    const { id } = friendToRemove;
    setIsRemoving(true);
    setRemoveError("");

    try {
      const response = await fetch(`/api/friends/${id }`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        setRemoveError(await readApiErrorMessage(response, "Could not remove friend."));
        return;
      }

      setFriends((current) => current.filter((friend) => friend.id !== id));
      setFriendsRevision((revision) => revision + 1);
      setFriendToRemove(null);
    } catch {
      setRemoveError("Could not remove friend.");
    } finally {
      setIsRemoving(false);
    }
  }

  function closeRemovePopup() {
    if (!isRemoving) setFriendToRemove(null);
  }

  async function respondToRequest(id: number, action: "accept" | "decline") {
    if (busyRequestId !== null) return;

    setBusyRequestId(id);
    setRequestActionError("");

    const accepting = action === "accept";
    const url = accepting
      ? `/api/friends/requests/${id}/accept`
      : `/api/friends/${id}`;

    try {
      const response = await fetch(url, {
        method: accepting ? "POST" : "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`Could not ${action} request (${response.status}).`);
      }

      setRequests((current) => current.filter((request) => request.id !== id));
      setRequestsRevision((revision) => revision + 1);
      if (accepting) setFriendsRevision((revision) => revision + 1);
    } catch (error) {
      setRequestActionError(
        error instanceof Error
          ? error.message
          : "Could not update the request.",
      );
    } finally {
      setBusyRequestId(null);
    }
  }

  useEffect(() => {
    if (!isOpen) return;

    const socket = getSocket();

    function refreshLists() {
      setRequestsRevision((revision) => revision + 1);
      setFriendsRevision((revision) => revision + 1);
    }

    function onNotification({ type }: { type: string }) {
      if (type === "friend_request") {
        setRequestsRevision((revision) => revision + 1);
      } else if (type === "friend_accepted") {
        setFriendsRevision((revision) => revision + 1);
      }
    }

    function onPresence({ userId, online }: { userId: string; online: boolean }) {
      presenceUpdates.current.set(userId, online);
      setFriends((current) =>
        current.map((friend) =>
          friend.user.id === userId && friend.online !== online
            ? { ...friend, online }
            : friend,
        ),
      );
    }

    socket.on("notification:new", onNotification);
    socket.on("connect", refreshLists);
    socket.on("friend:presence", onPresence);
    const refreshTimer = window.setInterval(refreshLists, 5_000);

    return () => {
      window.clearInterval(refreshTimer);
      socket.off("connect", refreshLists);
      socket.off("notification:new", onNotification);
      socket.off("friend:presence", onPresence);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const controller = new AbortController();

    async function loadRequests() {
      try {
        const response = await fetch(
          "/api/friends/requests?direction=incoming",
          {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error(`Could not load requests (${response.status}).`);
        }

        const data: Friendship[] = await response.json();
        if (!controller.signal.aborted) {
          setRequests(data);
          setRequestsError("");
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setRequestsError(
          error instanceof Error ? error.message : "Could not load requests.",
        );
      } finally {
        if (!controller.signal.aborted) setRequestsLoading(false);
      }
    }

    void loadRequests();
    return () => controller.abort();
  }, [isOpen, requestsRevision]);

  useEffect(() => {
    if (!isOpen) return;

    const controller = new AbortController();
    const updatesWhileLoading = new Map<string, boolean>();
    presenceUpdates.current = updatesWhileLoading;

    async function loadFriends() {
      try {
        const response = await fetch("/api/friends", {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Could not load friends (${response.status}).`);
        }

        const data: Friend[] = await response.json();
        if (!controller.signal.aborted) {
          setFriends(
            data.map((friend) => ({
              ...friend,
              online: updatesWhileLoading.get(friend.user.id) ?? friend.online,
            })),
          );
          setError("");
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setError(
          error instanceof Error ? error.message : "Could not load friends.",
        );
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadFriends();
    return () => controller.abort();
  }, [isOpen, friendsRevision]);

  function changeOpen(open: boolean) {
    if (open) {
      setRequestsLoading(true);
      setRequestsError("");
      setIsLoading(true);
      setError("");
    }
    setIsOpen(open);
  }

  function promptRemoval(friend: Friend) {
    setRemoveError("");
    setFriendToRemove(friend);
  }

  return {
    isOpen,
    friends,
    isLoading,
    error,
    requests,
    requestsLoading,
    requestsError,
    busyRequestId,
    requestActionError,
    friendToRemove,
    isRemoving,
    removeError,
    changeOpen,
    promptRemoval,
    removeFriend,
    closeRemovePopup,
    respondToRequest,
  };
}
