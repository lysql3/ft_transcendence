import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Popup } from "@/components/ui/Popup";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";

type MatchExitButtonProps = {
  roomId: number;
  isHost: boolean;
  onSuccess: () => void;
};

export function MatchExitButton({
  roomId,
  isHost,
  onSuccess,
}: MatchExitButtonProps) {
  const [open, setOpen] = useState(false);
  const [isPending, setIsPending] = useState(false);
  const [error, setError] = useState("");

  const action = isHost ? "end" : "leave";
  const label = isHost ? "End Match" : "Forfeit";
  const title = isHost ? "End this match?" : "Forfeit this match?";
  const description = isHost
    ? "This will end the match for everyone without declaring a winner."
    : "You’ll leave the match and return to the dashboard.";
  const failureMessage = isHost
    ? "Could not end the match."
    : "Could not forfeit the match.";

  async function handleConfirm() {
    if (isPending) return;

    setError("");
    setIsPending(true);

    try {
      const response = await fetch(`/api/room/${roomId}/${action}`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(await readApiErrorMessage(response, failureMessage));
      }

      setOpen(false);
      onSuccess();
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : failureMessage);
    } finally {
      setIsPending(false);
    }
  }

  return (
    <>
      <Button
        variant="outline"
        onClick={() => {
          setError("");
          setOpen(true);
        }}
      >
        {label}
      </Button>

      <Popup
        open={open}
        label={label}
        onClose={() => {
          if (!isPending) setOpen(false);
        }}
      >
        <Card variant="solid" className="flex flex-col gap-stack">
          <h2 className="text-lg font-bold tracking-ui">{title}</h2>
          <p className="text-sm text-muted-foreground">{description}</p>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-inline">
            <Button
              variant="ghost"
              disabled={isPending}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={isPending}
              onClick={() => void handleConfirm()}
            >
              {isHost ? "End match" : "Confirm forfeit"}
            </Button>
          </div>
        </Card>
      </Popup>
    </>
  );
}
