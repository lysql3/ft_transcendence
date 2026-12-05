import { useEffect, useRef, useState } from "react";
import type { Challenge } from "../types/challenge";

type ChallengeExecutionOptions = {
  problemId: number;
  visibleTestCases: Challenge["visibleTestCases"];
  languageId: number | undefined;
  code: string;
};

function normalizeOutput(output: string) {
  return output
    .replace(/\r\n/g, "\n")
    .split("\n")
    .map((line) => line.trimEnd())
    .join("\n")
    .trimEnd();
}

export function useChallengeExecution({
  problemId,
  visibleTestCases,
  languageId,
  code,
}: ChallengeExecutionOptions) {
  const [isRunning, setIsRunning] = useState(false);
  const [customInput, setCustomInput] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const submissionRequestRef = useRef<AbortController | null>(null);
  const [runOutput, setRunOutput] = useState("");
  const actionsDisabled =
    languageId === undefined || !code.trim() || isRunning || isSubmitting;

  async function handleRun() {
    if (actionsDisabled) return;

    const hasCustomInput = customInput !== "";
    const testCases: { input: string; expectedOutput?: string }[] =
      hasCustomInput ? [{ input: customInput }] : visibleTestCases;

    if (testCases.length === 0) {
      setRunOutput("This challenge has no visible test cases.");
      return;
    }

    const reports: string[] = [];
    let passedCount = 0;

    setIsRunning(true);
    setRunOutput(
      hasCustomInput ? "Running custom input..." : "Running visible test cases...",
    );

    try {
      for (const [index, testCase] of testCases.entries()) {
        const caseLabel = hasCustomInput ? "Custom input" : `Test ${index + 1}`;

        const response = await fetch("/api/run", {
          method: "POST",
          credentials: "include",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            languageId,
            code,
            stdin: testCase.input,
          }),
        });

        if (!response.ok) {
          throw new Error(
            `${caseLabel}: Run request failed (${response.status}).`,
          );
        }

        const result: {
          status: string;
          stdout?: string | null;
          stderr?: string | null;
          compileOutput?: string | null;
        } = await response.json();

        const actualOutput = result.stdout ?? "";
        const { expectedOutput } = testCase;
        const diagnostics = [
          result.stderr && `Error: ${result.stderr}`,
          result.compileOutput && `Compiler output: ${result.compileOutput}`,
        ].filter(Boolean);

        if (expectedOutput === undefined) {
          const details = [
            `Custom input: ${result.status.replaceAll("_", " ")}`,
            `Output: ${actualOutput || "(empty)"}`,
            ...diagnostics,
          ];
          setRunOutput(details.join("\n"));
          return;
        }

        const passed =
          result.status === "accepted" &&
          normalizeOutput(actualOutput) === normalizeOutput(expectedOutput);

        if (passed) {
          passedCount += 1;
          reports.push(`${caseLabel}: Passed`);
          continue;
        }

        const status =
          result.status === "accepted" ? "Wrong answer" : result.status;

        const details = [
          `${caseLabel}: ${status}`,
          `Input: ${testCase.input}`,
          `Expected: ${expectedOutput}`,
          `Actual: ${actualOutput || "(empty)"}`,
          ...diagnostics,
        ];

        reports.push(details.join("\n"));
      }

      setRunOutput(
        [`${passedCount}/${testCases.length} tests passed`, ...reports].join(
          "\n\n",
        ),
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Unable to run code.";

      setRunOutput([...reports, message].join("\n\n"));
    } finally {
      setIsRunning(false);
    }
  }

  useEffect(() => {
    return () => submissionRequestRef.current?.abort();
  }, []);

  async function handleSubmit() {
    if (actionsDisabled || submissionRequestRef.current) return;

    const controller = new AbortController();
    submissionRequestRef.current = controller;
    let submissionId: number | undefined;

    setIsSubmitting(true);
    setRunOutput("Submitting code...");

    try {
      const response = await fetch("/api/submission", {
        method: "POST",
        credentials: "include",
        signal: controller.signal,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          problemId,
          languageId,
          code,
        }),
      });
      if (!response.ok) {
        throw new Error(`Submission request failed (${response.status}).`);
      }

      const submission: { id: number; status: string } = await response.json();
      submissionId = submission.id;
      let status = submission.status;

      if (controller.signal.aborted) return;
      const statusSignal = AbortSignal.any([
        controller.signal,
        AbortSignal.timeout(120_000),
      ]);

      if (status === "pending") {
        setRunOutput(`Submission #${submissionId}: Judging…`);
      }

      while (status === "pending") {
        await new Promise<void>((resolve) => window.setTimeout(resolve, 1_000));
        statusSignal.throwIfAborted();

        const statusResponse = await fetch(`/api/submission/${submissionId}`, {
          credentials: "include",
          signal: statusSignal,
        });
        if (!statusResponse.ok) {
          throw new Error(`Could not load the verdict (HTTP ${statusResponse.status}).`);
        }

        const result: { status: string } = await statusResponse.json();
        status = result.status;
      }

      if (!controller.signal.aborted) {
        setRunOutput(`Submission #${submissionId}: ${status.replaceAll("_", " ")}`);
      }
    } catch (error) {
      if (controller.signal.aborted) return;

      const message =
        error instanceof Error && error.name === "TimeoutError"
          ? "The verdict is still unavailable after two minutes."
          : error instanceof Error ? error.message : "Unable to submit code.";
      setRunOutput(submissionId === undefined ? message : `Submission #${submissionId}: ${message}`);
    } finally {
      submissionRequestRef.current = null;
      if (!controller.signal.aborted) {
        setIsSubmitting(false);
      }
    }
  }

  return {
    actionsDisabled,
    customInput,
    setCustomInput,
    isRunning,
    isSubmitting,
    runOutput,
    handleRun,
    handleSubmit,
  };
}
