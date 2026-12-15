import { useEffect, useState } from "react";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
import type { ProfileStats } from "../types/profile";

type ProfileDetails = {
  userId: string;
  bio: string | null;
  xp: number;
};

type ProfileResponse<T> = { key: string; data: T; error?: never } |
  { key: string; data?: never; error: string };

export function useProfileRequest<T>(url: string, key: string | undefined) {
  const [response, setResponse] = useState<ProfileResponse<T>>();

  useEffect(() => {
    if (!key) return;

    const controller = new AbortController();

    async function load(requestKey: string) {
      try {
        const result = await fetch(url, {
          credentials: "include",
          signal: controller.signal,
        });

        if (!result.ok) {
          throw new Error(await readApiErrorMessage(result, "Could not load this data."));
        }
        const data: T = await result.json();
        if (!controller.signal.aborted) setResponse({ key: requestKey, data });
      } catch (error) {
        if (!controller.signal.aborted) {
          setResponse({
            key: requestKey,
            error: error instanceof Error ? error.message : "Could not load this data.",
          });
        }
      }
    }

    void load(key);
    return () => controller.abort();
  }, [url, key]);

  return response?.key === key ? response : undefined;
}

export function useProfileData(userId: string | undefined) {
  const details = useProfileRequest<ProfileDetails>("/api/users/me/profile", userId)?.data;
  const stats = useProfileRequest<ProfileStats>("/api/analytics/me", userId)?.data;

  const profile = details?.userId === userId ? details : undefined;
  return { details: profile, stats, totalXp: profile?.xp ?? stats?.totalXp };
}
