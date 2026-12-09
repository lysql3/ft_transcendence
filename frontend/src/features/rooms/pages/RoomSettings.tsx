import { Globe, Lock, Plus, Swords, X } from "lucide-react";
import type { SubmitEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Popup } from "@/components/ui/Popup";
import { useState, useEffect } from "react";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
import { listProblems } from "@/features/challenges/lib/problemApi";
import type { ChallengeSummary } from "@/features/challenges/types/challenge";

type RoomSettingsProps = {
  open: boolean;
  onClose: () => void;
};

export type RoomPreviewSettings = {
  visibility: "public" | "private";
  maxPlayers: number;
  timeLimit: number;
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
  const [problems, setProblems] = useState<ChallengeSummary[]>([]);
  const [problemsError, setProblemsError] = useState("");

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();

    void listProblems({ page: 1, limit: 10 }, controller.signal)
      .then(({ items }) => {
        if (controller.signal.aborted) return;
        setProblems(items);
        setProblemsError("");
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setProblemsError(
          "Could not load challenges. You can still choose Random problem.",
        );
      });

    return () => controller.abort();
  }, [open]);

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
    const selectedProblemId = values.get("problemId");
    const payload = {
      visibility,
      maxPlayers: Number(values.get("max-players")),
      durationSeconds: Number(values.get("time-limit")) * 60,
      problemId: selectedProblemId ? Number(selectedProblemId) : undefined,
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
      const settings: RoomPreviewSettings = {
        visibility: room.visibility,
        maxPlayers: room.maxPlayers,
        timeLimit: room.durationSeconds / 60,
      };

      onClose();
      navigate("/room", {
        state: { ...settings, code: room.code, id: room.id },
      });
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
        <header className="flex items-center gap-3 border-b border-border bg-linear-to-br from-accent/10 to-transparent p-gutter">
          <span className="grid size-10 shrink-0 place-items-center rounded-ui border border-accent/30 bg-accent/10 text-accent">
            <Swords aria-hidden="true" className="size-5" />
          </span>
          <h2 className="min-w-0 flex-1 text-lg font-bold uppercase tracking-ui">
            Room Settings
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
                      className="flex cursor-pointer items-center gap-3 rounded-ui border border-border bg-background/50 p-3 hover:border-accent/60 has-checked:border-accent has-checked:bg-accent/10"
                    >
                      <input
                        type="radio"
                        name="visibility"
                        value={value}
                        defaultChecked={value === "private"}
                        className="size-4 shrink-0 accent-accent"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-semibold">
                          {label}
                        </span>
                        <span className="block text-xs text-muted-foreground">
                          {description}
                        </span>
                      </span>
                      <Icon
                        aria-hidden="true"
                        className="size-4 shrink-0 text-accent"
                      />
                    </label>
                  ),
                )}
              </div>
            </fieldset>

            <div className="grid gap-3 sm:grid-cols-2">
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

            <section aria-label="Challenges" className="min-w-0">
              <h3 className="mb-2 text-xs font-semibold uppercase tracking-ui">
                Challenges
              </h3>
              {problemsError && (
                <p role="alert" className="mb-2 text-xs text-destructive">
                  {problemsError}
                </p>
              )}
              <div className="overflow-hidden rounded-ui border border-border">
                <table className="w-full text-left text-sm">
                  <caption className="sr-only">
                    Challenges and difficulties
                  </caption>
                  <thead className="bg-secondary text-xs uppercase tracking-ui text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-3 py-2">
                        Problem
                      </th>
                      <th scope="col" className="px-3 py-2 text-right">
                        Difficulty
                      </th>
                    </tr>
                  </thead>
                  <tbody>
                    <tr>
                      <td colSpan={2} className="px-3 py-2">
                        <label className="flex cursor-pointer items-center gap-2">
                          <input
                            type="radio"
                            name="problemId"
                            value=""
                            defaultChecked
                            className="accent-accent"
                          />
                          <span>Random problem</span>
                        </label>
                      </td>
                    </tr>
                    {problems.map((problem) => (
                      <tr key={problem.id}>
                        <th
                          scope="row"
                          className="px-3 py-2 text-left font-medium"
                        >
                          <label className="flex cursor-pointer items-center gap-2">
                            <input
                              type="radio"
                              name="problemId"
                              value={problem.id}
                              className="accent-accent"
                            />
                            <span>{problem.title}</span>
                          </label>
                        </th>
                        <td className="px-3 py-2 text-right text-xs text-muted-foreground">
                          {problem.difficulty}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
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
