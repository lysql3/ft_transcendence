import { readApiErrorMessage } from "@/lib/readApiErrorMessage";

export async function sendFriendRequest(username: string, signal?: AbortSignal) {
  const response = await fetch("/api/friends/requests", {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ username }),
    signal,
  });

  if (!response.ok) {
    throw new Error(
      await readApiErrorMessage(
        response,
        `Could not send the request (${response.status}).`,
      ),
    );
  }
}
