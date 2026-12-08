import { useCallback, useEffect, useRef, useState } from "react";
import { getSocket } from "@/lib/socket";
import type { ChatMessage } from "../lib/chatApi";

export function useUnreadChats() {
  const [unreadSenders, setUnreadSenders] = useState<ReadonlySet<string>>(
    () => new Set(),
  );
  const openFriendId = useRef<string | null>(null);

  useEffect(() => {
    const socket = getSocket();

    function onMessage({ senderId }: Pick<ChatMessage, "senderId">) {
      if (senderId === openFriendId.current) return;

      setUnreadSenders((current) =>
        current.has(senderId) ? current : new Set(current).add(senderId),
      );
    }

    socket.on("chat:message", onMessage);
    return () => {
      socket.off("chat:message", onMessage);
    };
  }, []);

  const setOpenFriend = useCallback((friendId: string | null) => {
    openFriendId.current = friendId;
    if (friendId === null) return;

    setUnreadSenders((current) => {
      if (!current.has(friendId)) return current;
      const next = new Set(current);
      next.delete(friendId);
      return next;
    });
  }, []);

  return { unreadSenders, setOpenFriend };
}
