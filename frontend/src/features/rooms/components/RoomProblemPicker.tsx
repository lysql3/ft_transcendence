import { Check, Code } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "@/components/ui/Button";
import { listProblems, type ProblemPage } from "@/features/challenges/lib/problemApi";
import type { ChallengeSummary } from "@/features/challenges/types/challenge";

type RoomProblemPickerProps = {
  open: boolean;
  selectedProblem: ChallengeSummary | null;
  onSelectProblem: (problem: ChallengeSummary | null) => void;
};

const challengeRowClass =
  "relative bg-background/50 transition-colors hover:bg-accent/5 has-checked:bg-accent/10 has-[:focus-visible]:outline-2 has-[:focus-visible]:-outline-offset-2 has-[:focus-visible]:outline-accent";

const challengeLabelClass =
  "flex cursor-pointer items-center gap-2 px-3 py-2 after:absolute after:inset-0";

const difficultyStyles: Record<ChallengeSummary["difficulty"], string> = {
  Easy: "border-success/25 bg-success/10 text-success",
  Medium: "border-warning/25 bg-warning/10 text-warning",
  Hard: "border-destructive/25 bg-destructive/10 text-destructive",
};

export function RoomProblemPicker({
  open,
  selectedProblem,
  onSelectProblem,
}: RoomProblemPickerProps) {
  const [challengePage, setChallengePage] = useState(1);
  const [problemPage, setProblemPage] = useState<ProblemPage | null>(null);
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

  return (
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
                      onChange={() => onSelectProblem(null)}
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
                        onChange={() => onSelectProblem(problem)}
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
  );
}
