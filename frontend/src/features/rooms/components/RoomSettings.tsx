import { Check, Globe, Lock, Plus, Swords, X } from "lucide-react";
import { useState, type SubmitEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Popup } from "@/components/ui/Popup";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
import type { ChallengeSummary } from "@/features/challenges/types/challenge";
import { roomLobbyState } from "../lib/roomLobbyState";
import { RoomProblemPicker } from "./RoomProblemPicker";

type RoomSettingsProps = {
  open: boolean;
  onClose: () => void;
};

const visibilityOptions = [
  {
    value: "public",
    label: "Public",
    description: "Listed in Public Rooms",
    icon: Globe,
  },
  {
    value: "private",
    label: "Private",
    description: "Share the code to invite players",
    icon: Lock,
  },
];

export function RoomSettings({ open, onClose }: RoomSettingsProps) {
  const [createError, setCreateError] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [selectedProblem, setSelectedProblem] =
    useState<ChallengeSummary | null>(null);

  const navigate = useNavigate();

  async function openRoomPreview(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isCreating) return;
    setCreateError("");
    const values = new FormData(event.currentTarget);
    const visibility = values.get("visibility");

    if (visibility !== "public" && visibility !== "private") {
      return;
    }
    const payload = {
      visibility,
      maxPlayers: Number(values.get("max-players")),
      durationSeconds: Number(values.get("time-limit")) * 60,
      problemId: selectedProblem?.id,
    };

    setIsCreating(true);
    try {
      const response = await fetch("/api/room", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        setCreateError(
          await readApiErrorMessage(response, "Could not create room."),
        );
        return;
      }

      const room = await response.json();

      onClose();
      navigate("/room", { state: roomLobbyState(room) });
    } catch {
      setCreateError("Could not confirm room creation. Please try again.");
    } finally {
      setIsCreating(false);
    }
  }

  return (
    <Popup
      open={open}
      onClose={onClose}
      label="Room Settings"
      className="max-w-xl"
    >
      <Card
        variant="solid"
        padding="none"
        className="overflow-hidden bg-popover"
      >
        <header className="flex items-center gap-3 border-b border-border bg-linear-to-br from-accent/15 via-popover to-popover p-gutter">
          <span className="grid size-12 shrink-0 place-items-center rounded-ui border border-accent/30 bg-accent/10 text-accent">
            <Swords aria-hidden="true" className="size-5" />
          </span>
          <h2 className="min-w-0 flex-1 text-xl font-bold uppercase tracking-ui">
            Room <span className="text-accent">Settings</span>
          </h2>
          <Button
            variant="ghost"
            size="sm"
            aria-label="Close room settings"
            onClick={onClose}
            className="shrink-0 px-1.5"
          >
            <X aria-hidden="true" className="size-5" />
          </Button>
        </header>

        <form onSubmit={openRoomPreview}>
          <div className="flex flex-col gap-gutter p-gutter">
            <fieldset className="min-w-0">
              <legend className="text-xs font-semibold uppercase tracking-ui">
                Visibility
              </legend>
              <div className="mt-2 grid gap-2 sm:grid-cols-2">
                {visibilityOptions.map(
                  ({ value, label, description, icon: Icon }) => (
                    <label
                      key={value}
                      className="flex cursor-pointer items-center gap-3 rounded-ui border border-border bg-background/50 p-3 transition-colors hover:border-accent/60 has-checked:border-accent has-checked:bg-accent/10 has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-accent"
                    >
                      <input
                        type="radio"
                        name="visibility"
                        value={value}
                        defaultChecked={value === "private"}
                        className="peer sr-only"
                      />
                      <span className="grid size-8 shrink-0 place-items-center rounded-ui border border-border bg-secondary text-muted-foreground peer-checked:border-accent/30 peer-checked:text-accent">
                        <Icon aria-hidden="true" className="size-4" />
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">
                          {label}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {description}
                        </span>
                      </span>
                      <Check
                        aria-hidden="true"
                        className="invisible size-4 shrink-0 text-accent peer-checked:visible"
                      />
                    </label>
                  ),
                )}
              </div>
            </fieldset>

            <div className="grid gap-3 rounded-ui border border-border bg-background/50 p-3 sm:grid-cols-2">
              <Input
                type="number"
                name="max-players"
                label="Max players"
                min={2}
                max={8}
                defaultValue={8}
                required
                hint="2–8 players"
              />
              <Input
                type="number"
                name="time-limit"
                label="Time limit (minutes)"
                min={1}
                max={120}
                defaultValue={15}
                required
                hint="1–120 minutes"
              />
            </div>

            <RoomProblemPicker
              open={open}
              selectedProblem={selectedProblem}
              onSelectProblem={setSelectedProblem}
            />
          </div>
          {createError && (
            <p role="alert" className="px-gutter pb-3 text-sm text-destructive">
              {createError}
            </p>
          )}
          <footer className="flex justify-center border-t border-border bg-background/50 p-gutter">
            <Button
              type="submit"
              loading={isCreating}
              className="w-full sm:w-auto"
            >
              <Plus aria-hidden="true" className="size-4" />
              Create Room
            </Button>
          </footer>
        </form>
      </Card>
    </Popup>
  );
}
