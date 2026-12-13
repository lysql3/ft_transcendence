import { useState, type SubmitEvent } from "react";
import { Send } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { sendFriendRequest } from "../lib/sendFriendRequest";

export function AddFriendForm({ visible }: { visible: boolean }) {
  const [username, setUsername] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sendSuccess, setSendSuccess] = useState("");

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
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
      await sendFriendRequest(targetUsername);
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
      onSubmit={handleSubmit}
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
