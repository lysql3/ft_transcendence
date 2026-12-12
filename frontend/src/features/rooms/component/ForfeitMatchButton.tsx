import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Popup } from "@/components/ui/Popup";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";

export function ForfeitMatchButton({ roomId }: { roomId: number }) {
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [isForfeiting, setIsForfeiting] = useState(false);
  const [error, setError] = useState("");

  async function handleForfeit() {
    if (isForfeiting) return;

    setError("");
    setIsForfeiting(true);

    try {
      const response = await fetch(`/api/room/${roomId}/leave`, {
        method: "POST",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(
          await readApiErrorMessage(response, "Could not forfeit the match."),
        );
      }

      navigate("/dashboard", { replace: true });
    } catch (failure) {
      setError(
        failure instanceof Error
          ? failure.message
          : "Could not forfeit the match.",
      );
    } finally {
      setIsForfeiting(false);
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
        Forfeit
      </Button>

      <Popup
        open={open}
        label="Forfeit match"
        onClose={() => {
          if (!isForfeiting) setOpen(false);
        }}
      >
        <Card variant="solid" className="flex flex-col gap-stack">
          <h2 className="text-lg font-bold tracking-ui">Forfeit this match?</h2>
          <p className="text-sm text-muted-foreground">
            You’ll leave the match and return to the dashboard.
          </p>

          {error && (
            <p role="alert" className="text-sm text-destructive">
              {error}
            </p>
          )}

          <div className="flex flex-wrap justify-end gap-inline">
            <Button
              variant="ghost"
              disabled={isForfeiting}
              onClick={() => setOpen(false)}
            >
              Cancel
            </Button>
            <Button
              variant="danger"
              loading={isForfeiting}
              onClick={() => void handleForfeit()}
            >
              Confirm forfeit
            </Button>
          </div>
        </Card>
      </Popup>
    </>
  );
}
