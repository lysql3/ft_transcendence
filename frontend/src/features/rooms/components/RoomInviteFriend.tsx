import { Check, Plus } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { getIdenticonUrl } from "@/lib/identicon";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";

export type RoomInviteFriendUser = {
  id: string;
  username: string | null;
  image: string | null;
};

type RoomInviteFriendProps = {
  roomId: number | undefined;
  friend: RoomInviteFriendUser;
  disabled: boolean;
};

export function RoomInviteFriend({ roomId, friend, disabled }: RoomInviteFriendProps) {
  const [status, setStatus] = useState<"idle" | "sending" | "sent">("idle");
  const [error, setError] = useState("");
  const request = useRef<AbortController | null>(null);
  const name = friend.username ?? "Player";
  const isSending = status === "sending";
  const isSent = status === "sent";
  const InviteIcon = isSent ? Check : Plus;

  useEffect(() => () => request.current?.abort(), []);

  async function sendInvite() {
    if (roomId == null || disabled || isSent || request.current) return;

    const controller = new AbortController();
    request.current = controller;
    const { signal } = controller;
    setError("");
    setStatus("sending");

    try {
      const response = await fetch(`/api/room/${roomId}/invite`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ friendId: friend.id }),
        signal,
      });

      if (!response.ok) {
        throw new Error(await readApiErrorMessage(response, "Could not send the invitation."));
      }

      if (!signal.aborted) setStatus("sent");
    } catch (failure) {
      if (signal.aborted) return;
      setError(failure instanceof Error ? failure.message : "Could not send the invitation.");
      setStatus("idle");
    } finally {
      request.current = null;
    }
  }

  return (
    <li className="grid min-w-0 justify-items-center gap-1.5 rounded-ui border border-border bg-background/50 p-2">
      <div className="relative">
        <Avatar
          name={name}
          src={friend.image}
          fallbackSrc={getIdenticonUrl(friend.username, friend.id)}
          className="size-10"
        />
        <Button
          size="sm"
          variant="outline"
          className="absolute -right-1 -bottom-1 size-6 border-border bg-popover p-0"
          aria-label={isSent ? `Invitation sent to ${name}` : `Invite ${name}`}
          disabled={roomId == null || disabled || isSent}
          loading={isSending}
          onClick={() => void sendInvite()}
        >
          {!isSending && <InviteIcon aria-hidden="true" className="size-3.5" />}
        </Button>
      </div>
      <p className="max-w-full truncate text-xs" title={name}>{name}</p>
      {isSent && <p role="status" className="text-xs text-success">Invite sent</p>}
      {error && <p role="alert" className="max-w-full wrap-anywhere text-center text-xs text-destructive">{error}</p>}
    </li>
  );
}
