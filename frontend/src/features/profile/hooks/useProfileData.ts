import { useEffect, useState } from "react";
import type { ProfileStats } from "../types/profile";

type ProfileDetails = {
  userId: string;
  bio: string | null;
  elo: number;
};

type ProfileResponse<T> = { userId: string; data: T };

function useProfileRequest<T>(url: string, userId: string | undefined) {
  const [response, setResponse] = useState<ProfileResponse<T>>();

  useEffect(() => {
    if (!userId) return;

    const controller = new AbortController();

    async function load(id: string) {
      try {
        const result = await fetch(url, {
          credentials: "include",
          signal: controller.signal,
        });

        if (result.ok) {
          const data: T = await result.json();
          if (!controller.signal.aborted) setResponse({ userId: id, data });
        }
      } catch {
        // The page keeps its existing fallback values when a request fails.
      }
    }

    void load(userId);
    return () => controller.abort();
  }, [url, userId]);

  return response && response.userId === userId ? response.data : undefined;
}

export function useProfileData(userId: string | undefined) {
  const details = useProfileRequest<ProfileDetails>("/api/users/me/profile", userId);
  const stats = useProfileRequest<ProfileStats>("/api/analytics/me", userId);

  return { details: details?.userId === userId ? details : undefined, stats };
}
