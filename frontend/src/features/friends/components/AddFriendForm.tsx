import { useState, type SubmitEvent } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";

export function AddFriendForm({ visible }: { visible: boolean }) {
  const [username, setUsername] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sendSuccess, setSendSuccess] = useState("");

  async function sendFriendRequest(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;

    const targetUsername = username.trim();
    setSendError("");
    setSendSuccess("");

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(targetUsername)) {
      setSendError("Enter 3–20 letters, numbers, or underscores.");
      return;
    }

    setIsSending(true);

    try {
      const response = await fetch("/api/friends/requests", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: targetUsername }),
      });

      if (!response.ok) {
        throw new Error(
          await readApiErrorMessage(
            response,
            `Could not send the request (${response.status}).`,
          ),
        );
      }

      setUsername("");
      setSendSuccess(`Friend request sent to ${targetUsername}.`);
    } catch (error) {
      setSendError(
        error instanceof Error ? error.message : "Could not send the request.",
      );
    } finally {
      setIsSending(false);
    }
  }

  if (!visible) return null;

  return (
    <form
      onSubmit={sendFriendRequest}
      className="flex flex-col items-start gap-inline"
    >
      <Input
        label="Username"
        placeholder="Enter a username"
        wrapperClassName="w-full"
        value={username}
        onChange={(event) => setUsername(event.target.value)}
        disabled={isSending}
      />

      <Button
        type="submit"
        size="sm"
        loading={isSending}
        disabled={!username.trim()}
      >
        <Send aria-hidden="true" className="size-4" />
        Send request
      </Button>

      {sendError && (
        <p role="alert" className="text-sm text-destructive">
          {sendError}
        </p>
      )}
      {sendSuccess && (
        <p role="status" className="text-sm text-success">
          {sendSuccess}
        </p>
      )}
    </form>
  );
}
