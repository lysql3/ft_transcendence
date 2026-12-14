import { useEffect, useState } from "react";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
import { getSocket } from "@/lib/socket";

type Notification = {
  id: number;
  type: string;
  createdAt: string;
  readAt: string | null;
  payload?: unknown;
};

const endpoint = "/api/notifications";

export function useNotifications() {
  const [notifications, setNotifications] = useState<Notification[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [isMarkingRead, setIsMarkingRead] = useState(false);
  const [markReadError, setMarkReadError] = useState("");
  const [revision, setRevision] = useState(0);

  function refresh() {
    setRevision((current) => current + 1);
  }

  useEffect(() => {
    const socket = getSocket();

    function invalidate() {
      setRevision((current) => current + 1);
    }

    socket.on("notification:new", invalidate);
    socket.on("connect", invalidate);
    return () => {
      socket.off("notification:new", invalidate);
      socket.off("connect", invalidate);
    };
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    async function loadNotifications() {
      try {
        const response = await fetch(endpoint, {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(await readApiErrorMessage(response, "Could not load notifications."));
        }

        const data: Notification[] = await response.json();
        if (controller.signal.aborted) return;
        setNotifications(data);
        setLoadError("");
      } catch (error) {
        if (controller.signal.aborted) return;
        setLoadError(error instanceof Error ? error.message : "Could not load notifications.");
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadNotifications();
    return () => controller.abort();
  }, [revision]);

  async function markAllRead() {
    if (isMarkingRead || notifications.length === 0) return;

    setIsMarkingRead(true);
    setMarkReadError("");

    try {
      const response = await fetch(`${endpoint}/read-all`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(await readApiErrorMessage(response, "Could not mark notifications as read."));
      }

      refresh();
    } catch (error) {
      setMarkReadError(error instanceof Error ? error.message : "Could not mark notifications as read.");
    } finally {
      setIsMarkingRead(false);
    }
  }

  async function markRead(id: number) {
    try {
      const response = await fetch(`${endpoint}/${id}/read`, {
        method: "PATCH",
        credentials: "include",
      });
      if (response.ok) refresh();
    } catch {
      // The next notification refresh can reconcile the read status.
    }
  }

  return { notifications, isLoading, loadError, isMarkingRead, markReadError, refresh, markAllRead, markRead };
}
