import { useEffect, useRef, useState } from "react";
import type { Challenge } from "../types/challenge";

import { getSocket } from "../../../lib/socket";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";

type SubmissionVerdict = {
  id: number;
  status: string;
  verdictDetail?: string | null;
};

async function fetchVerdict(id: number, signal: AbortSignal): Promise<SubmissionVerdict> {
  const response = await fetch(`/api/submission/${id}`, {
    credentials: "include",
    signal,
  });
  if (!response.ok) {
    throw new Error(`Could not load the verdict (HTTP ${response.status}).`);
  }
  return response.json();
}

function waitForVerdict(id: number, signal: AbortSignal): Promise<SubmissionVerdict> {
  const socket = getSocket();

  return new Promise<SubmissionVerdict>((resolve, reject) => {
    const request = new AbortController();
    let settled = false;
    let checking = false;
    let polling = !socket.connected;
    let pollTimer: number | undefined;

    function finish() {
      settled = true;
      socket.off("submission:updated", onUpdate);
      socket.off("disconnect", onDisconnect);
      signal.removeEventListener("abort", onAbort);
      window.clearTimeout(deadline);
      window.clearTimeout(pollTimer);
      request.abort();
    }

    function onUpdate(data: SubmissionVerdict) {
      if (settled || data.id !== id || data.status === "pending") return;
      finish();
      resolve(data);
    }

    function onAbort() {
      finish();
      reject(signal.reason);
    }

    async function checkVerdict() {
      if (settled || checking) return;
      checking = true;
      try {
        onUpdate(await fetchVerdict(id, request.signal));
      } catch (error) {
        if (settled) return;
        // A dropped network connection can also interrupt the HTTP request.
        if (!polling || !(error instanceof TypeError)) {
          finish();
          reject(error);
        }
      } finally {
        checking = false;
        if (polling && !settled) {
          pollTimer = window.setTimeout(checkVerdict, 1_000);
        }
      }
    }

    function onDisconnect() {
      polling = true;
      socket.off("submission:updated", onUpdate);
      socket.off("disconnect", onDisconnect);
      void checkVerdict();
    }

    const deadline = window.setTimeout(() => {
      finish();
      reject(new DOMException("Timed out", "TimeoutError"));
    }, 120_000);

    if (signal.aborted) {
      onAbort();
      return;
    }

    signal.addEventListener("abort", onAbort);
    if (!polling) {
      socket.on("submission:updated", onUpdate);
      socket.on("disconnect", onDisconnect);
    }
    void checkVerdict();
  });
}

type ChallengeExecutionOptions = {
  problemId: number;
  roomId?: number;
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
  roomId,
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
      hasCustomInput
        ? "Running custom input..."
        : "Running visible test cases...",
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
					expectedOutput: testCase.expectedOutput,
          }),
        });

        if (!response.ok) {
          const message = await readApiErrorMessage(
            response,
            `Run request failed (${response.status}).`,
          );
          throw new Error(`${caseLabel}: ${message}`);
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

  async function handleSubmit(): Promise<boolean | undefined> {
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
          roomId,
        }),
      });
      if (!response.ok) {
        throw new Error(
          await readApiErrorMessage(
            response,
            `Submission request failed (${response.status}).`,
          ),
        );
      }

      let verdict: SubmissionVerdict = await response.json();
      submissionId = verdict.id;

      if (controller.signal.aborted) return;
      if (verdict.status === "pending") {
        setRunOutput(`Submission #${submissionId}: Judging…`);
        verdict = await waitForVerdict(submissionId, controller.signal);
      }
      if (!controller.signal.aborted) {
        const status = verdict.status.replaceAll("_", " ");
        const summary = `Submission #${submissionId}: ${status}`;
        const detail = verdict.verdictDetail?.trim();
        setRunOutput(
          detail && detail.toLowerCase() !== status.toLowerCase()
            ? `${summary}\n\n${detail}`
            : summary,
        );
        return verdict.status === "accepted";
      }
    } catch (error) {
      if (controller.signal.aborted) return;

      const message =
        error instanceof Error && error.name === "TimeoutError"
          ? "The verdict is still unavailable after two minutes."
          : error instanceof Error
            ? error.message
            : "Unable to submit code.";
      setRunOutput(
        submissionId === undefined
          ? message
          : `Submission #${submissionId}: ${message}`,
      );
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
