import { useEffect, useState } from "react";

type PublicRoom = {
  id: number;
  code: string;
  maxPlayers: number;
  durationSeconds: number;
  _count: { members: number };
};

type LoadStatus = "loading" | "ready" | "error";

export function usePublicRooms() {
  const [rooms, setRooms] = useState<PublicRoom[]>([]);
  const [refreshCount, setRefreshCount] = useState(0);
  const [loadStatus, setLoadStatus] = useState<LoadStatus>("loading");

  function refreshRooms() {
    setLoadStatus("loading");
    setRefreshCount((count) => count + 1);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadPublicRooms() {
      try {
        const response = await fetch("/api/room", {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data: PublicRoom[] = await response.json();
        if (controller.signal.aborted) return;
        setRooms(data);
        setLoadStatus("ready");
      } catch {
        if (!controller.signal.aborted) setLoadStatus("error");
      }
    }
    void loadPublicRooms();
    return () => controller.abort();
  }, [refreshCount]);

  return { rooms, loadStatus, refreshRooms };
}
