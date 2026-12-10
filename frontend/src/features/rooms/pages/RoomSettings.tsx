import { Check, Code, Globe, Lock, Plus, Swords, X } from "lucide-react";
import type { SubmitEvent } from "react";
import { useNavigate } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";
import { Popup } from "@/components/ui/Popup";
import { useState, useEffect } from "react";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
import {
  listProblems,
  type ProblemPage,
} from "@/features/challenges/lib/problemApi";
import type { ChallengeSummary } from "@/features/challenges/types/challenge";
import { rememberActiveRoom } from "@/features/rooms/lib/activeRoom";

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

const challengeRowClass =
  "relative bg-background/50 transition-colors hover:bg-accent/5 has-checked:bg-accent/10 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-accent";

const challengeLabelClass =
  "flex cursor-pointer items-center gap-2 px-3 py-2 after:absolute after:inset-0";

const difficultyStyles: Record<ChallengeSummary["difficulty"], string> = {
  Easy: "border-success/25 bg-success/10 text-success",
  Medium: "border-warning/25 bg-warning/10 text-warning",
  Hard: "border-destructive/25 bg-destructive/10 text-destructive",
};

export function RoomSettings({ open, onClose }: RoomSettingsProps) {
  const [createError, setCreateError] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [challengePage, setChallengePage] = useState(1);
  const [problemPage, setProblemPage] = useState<ProblemPage | null>(null);
  const [selectedProblem, setSelectedProblem] =
    useState<ChallengeSummary | null>(null);
  const [problemsError, setProblemsError] = useState("");
  const problems = problemPage?.page === challengePage ? problemPage.items : [];
  const pageCount = problemPage
    ? Math.max(1, Math.ceil(problemPage.total / problemPage.limit))
    : 1;
  const isLoadingProblems =
    problemPage?.page !== challengePage && !problemsError;

  function goToChallengePage(page: number) {
    setProblemsError("");
    setChallengePage(page);
  }

  useEffect(() => {
    if (!open) return;

    const controller = new AbortController();

    void listProblems({ page: challengePage, limit: 10 }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        setProblemPage(result);
        setProblemsError("");
      })
      .catch(() => {
        if (controller.signal.aborted) return;
        setProblemsError(
          "Could not load challenges. You can still choose Random problem.",
        );
      });

    return () => controller.abort();
  }, [open, challengePage]);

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
      const settings: RoomPreviewSettings = {
        visibility: room.visibility,
        maxPlayers: room.maxPlayers,
        timeLimit: room.durationSeconds / 60,
      };

      onClose();
      rememberActiveRoom(room.code);
      navigate("/room", {
        state: {
          ...settings,
          code: room.code,
          id: room.id,
          creatorId: room.creatorId,
          members: room.members,
        },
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

            <section aria-label="Challenges" className="min-w-0">
              <h3 className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-ui">
                <Code aria-hidden="true" className="size-4 text-accent" />
                Challenges
              </h3>
              {selectedProblem &&
                !problems.some(({ id }) => id === selectedProblem.id) && (
                  <p className="mb-2 text-xs text-muted-foreground">
                    Selected challenge: {selectedProblem.title}
                  </p>
                )}
              {problemsError && (
                <p role="alert" className="mb-2 text-xs text-destructive">
                  {problemsError}
                </p>
              )}
              <div className="overflow-hidden rounded-ui border border-border">
                <div
                  key={challengePage}
                  role="region"
                  aria-label="Challenge list"
                  tabIndex={0}
                  className="max-h-52 overflow-y-auto focus-visible:-outline-offset-2"
                >
                  <table className="w-full border-separate border-spacing-0 text-left text-sm">
                    <caption className="sr-only">
                      Challenges and difficulties
                    </caption>
                    <thead className="sticky top-0 z-10 bg-secondary text-xs uppercase tracking-ui text-muted-foreground">
                      <tr>
                        <th scope="col" className="px-3 py-2">
                          Problem
                        </th>
                        <th scope="col" className="px-3 py-2 text-right">
                          Difficulty
                        </th>
                      </tr>
                    </thead>
                    <tbody className="[&_tr>*]:border-t [&_tr>*]:border-border">
                      <tr className={challengeRowClass}>
                        <td colSpan={2}>
                          <label className={challengeLabelClass}>
                            <input
                              type="radio"
                              name="problemId"
                              value=""
                              checked={selectedProblem === null}
                              onChange={() => setSelectedProblem(null)}
                              className="peer sr-only"
                            />
                            <Check
                              aria-hidden="true"
                              className="invisible size-4 shrink-0 text-accent peer-checked:visible"
                            />
                            <span className="peer-checked:text-accent">
                              Random problem
                            </span>
                          </label>
                        </td>
                      </tr>
                      {problems.map((problem) => (
                        <tr key={problem.id} className={challengeRowClass}>
                          <th scope="row" className="text-left font-medium">
                            <label className={challengeLabelClass}>
                              <input
                                type="radio"
                                name="problemId"
                                value={problem.id}
                                checked={selectedProblem?.id === problem.id}
                                onChange={() => setSelectedProblem(problem)}
                                className="peer sr-only"
                              />
                              <Check
                                aria-hidden="true"
                                className="invisible size-4 shrink-0 text-accent peer-checked:visible"
                              />
                              <span className="peer-checked:text-accent">
                                {problem.title}
                              </span>
                            </label>
                          </th>
                          <td className="px-3 py-2 text-right">
                            <span
                              className={`inline-block rounded-ui border px-1.5 py-0.5 text-xs ${difficultyStyles[problem.difficulty]}`}
                            >
                              {problem.difficulty}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {(pageCount > 1 || challengePage > 1 || isLoadingProblems) && (
                  <nav
                    aria-label="Challenge pages"
                    className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-background/50 p-2"
                  >
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={challengePage <= 1 || isLoadingProblems}
                      onClick={() => goToChallengePage(challengePage - 1)}
                    >
                      Previous
                    </Button>
                    <span
                      role="status"
                      className="text-xs text-muted-foreground"
                    >
                      {isLoadingProblems
                        ? "Loading challenges…"
                        : `Page ${challengePage} of ${pageCount}`}
                    </span>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={challengePage >= pageCount || isLoadingProblems}
                      onClick={() => goToChallengePage(challengePage + 1)}
                    >
                      Next
                    </Button>
                  </nav>
                )}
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
