import { useEffect, useRef, useState } from "react";
import Editor from "@monaco-editor/react";
import { Card, CardTitle } from "@/components/ui/Card";
import { Popup } from "@/components/ui/Popup";
import { Spinner } from "@/components/ui/Spinner";
import { applyEditorTheme } from "../lib/monaco";
import ChallengeOutput from "./ChallengeOutput";
import { Button } from "@/components/ui/Button";
import { CircleCheck, Play, Send } from "lucide-react";
import { ResizeHandle } from "@/components/ui/ResizeHandle";
import { useChallengeExecution } from "../hooks/useChallengeExecution";
import type { Challenge } from "../types/challenge";

type AvailableLanguage = { id: number; name: string };

type ChallengeEditorProps = {
  draftKey: string;
  challenge: Challenge;
  roomId?: number;
  onSolved: () => void;
};

export default function ChallengeEditor({ draftKey, challenge, roomId, onSolved }: ChallengeEditorProps) {
  const [languages, setLanguages] = useState<AvailableLanguage[]>([]);
  const [language, setLanguage] = useState<string>();
  const [languageError, setLanguageError] = useState("");
  const [languageRequest, setLanguageRequest] = useState(0);
  const [outputHeight, setOutputHeight] = useState(160);
  const [showSolved, setShowSolved] = useState(false);
  const editorAreaRef = useRef<HTMLDivElement>(null);
  const [maxOutputHeight, setMaxOutputHeight] = useState(160);
  const [drafts, setDrafts] = useState<Record<string, string>>({});
  const [storageError, setStorageError] = useState(false);
  const selectedLanguage = languages.find(({ name }) => name === language);
  const code = language
    ? (drafts[language] ?? challenge.starterCode?.[language] ?? "")
    : "";
  const {
    actionsDisabled,
    customInput,
    setCustomInput,
    isRunning,
    isSubmitting,
    runOutput,
    handleRun,
    handleSubmit,
  } = useChallengeExecution({
    problemId: challenge.id,
    roomId,
    visibleTestCases: challenge.visibleTestCases,
    languageId: selectedLanguage?.id,
    code,
  });

  function selectLanguage(name: string) {
    setLanguage(name);
    try {
      localStorage.setItem(draftKey, name);
    } catch {
      setStorageError(true);
    }
  }

  function updateCurrentDraft(value: string) {
    if (!language) return;
    setDrafts((current) => ({ ...current, [language]: value }));
    try {
      localStorage.setItem(`${draftKey}:${language}`, value);
      localStorage.setItem(draftKey, language);
    } catch {
      setStorageError(true);
    }
  }

  async function submitSolution() {
    const accepted = await handleSubmit();
    if (!accepted) return;
    onSolved();
    if (roomId === undefined) setShowSolved(true);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function loadLanguages() {
      try {
        const response = await fetch("/api/language", {
          credentials: "include",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(
            `Could not load the language list (${response.status}).`,
          );
        }

        const records: AvailableLanguage[] = await response.json();

        if (controller.signal.aborted) return;
        if (records.length === 0) {
          setLanguageError("No languages are available from the server.");
          return;
        }

        const saved: Record<string, string> = {};
        let preferred: string | null = null;
        try {
          preferred = localStorage.getItem(draftKey);
          for (const { name } of records) {
            const draft = localStorage.getItem(`${draftKey}:${name}`);
            if (draft !== null) saved[name] = draft;
          }
        } catch {
          setStorageError(true);
        }

        setDrafts(saved);
        setLanguages(records);
        setLanguage(records.find(({ name }) => name === preferred)?.name ?? records[0].name);
      } catch (error) {
        if (!controller.signal.aborted) {
          setLanguageError(
            error instanceof Error
              ? error.message
              : "Could not load languages.",
          );
        }
      }
    }

    void loadLanguages();
    return () => controller.abort();
  }, [draftKey, languageRequest]);

  useEffect(() => {
    const root = document.documentElement;

    const observer = new MutationObserver(() => {
      applyEditorTheme();
    });

    observer.observe(root, {
      attributes: true,
      attributeFilter: ["data-theme", "class"],
    });

    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const area = editorAreaRef.current;
    if (!area) return;
    const observer = new ResizeObserver(() => {
      const limit = Math.max(96, outputHeight + area.clientHeight - 160);
      setMaxOutputHeight(limit);
      setOutputHeight((height) => Math.min(limit, Math.max(96, height)));
    });
    observer.observe(area);
    return () => observer.disconnect();
  }, [outputHeight]);

  return (
    <Card
      variant="solid"
      padding="none"
      className="flex h-(--panel-height) min-h-0 min-w-0 flex-col overflow-hidden lg:h-auto"
    >
      <header className="flex shrink-0 items-center justify-between gap-3 border-b border-border px-4 py-3">
        <span className="text-sm text-foreground">Solution</span>

        <select
          aria-label="Editor language"
          value={language ?? ""}
          disabled={!language || isRunning || isSubmitting}
          onChange={(event) => selectLanguage(event.target.value)}
          className="w-auto cursor-pointer rounded-ui border border-border bg-card px-3 py-1.5 text-xs text-foreground"
        >
          {!language && (
            <option value="">
              {languageError ? "Languages unavailable" : "Loading languages…"}
            </option>
          )}
          {languages.map(({ id, name }) => (
            <option key={id} value={name}>
              {name}
            </option>
          ))}
        </select>
      </header>

      {storageError && (
        <p role="alert" className="px-4 py-2 text-xs text-warning">
          Draft storage unavailable. Copy your code before leaving.
        </p>
      )}
      <div ref={editorAreaRef} className="min-h-0 flex-1">
        {languageError ? (
          <div className="flex h-full flex-col items-center justify-center gap-inline p-4">
            <p role="alert" className="text-sm text-destructive">
              {languageError}
            </p>
            <Button
              variant="outline"
              size="sm"
              onClick={() => {
                setLanguageError("");
                setLanguageRequest((request) => request + 1);
              }}
            >
              Retry
            </Button>
          </div>
        ) : language ? (
          <Editor
            height="100%"
            path={`/drafts/${draftKey}/${language}`}
            language={language}
            theme="codearena"
            beforeMount={applyEditorTheme}
            value={code}
            onChange={(value) => updateCurrentDraft(value ?? "")}
            loading={<Spinner label="Loading code editor" />}
            options={{
              automaticLayout: true,
              minimap: { enabled: false },
              fontSize: 14,
              fontFamily: '"JetBrains Mono", ui-monospace, monospace',
              ariaLabel: `${challenge.title} solution editor`,
              tabSize: 2,
              scrollBeyondLastLine: false,
            }}
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Spinner label="Loading editor languages" />
          </div>
        )}
      </div>
      <div
        role="group"
        aria-label="Code actions"
        className="flex shrink-0 flex-wrap items-center justify-end gap-inline border-t border-border bg-card px-4 py-3"
      >
        <textarea
          aria-label="Custom input"
          placeholder="Default: visible test cases"
          value={customInput}
          onChange={(event) => setCustomInput(event.target.value)}
          disabled={isRunning}
          maxLength={10000}
          rows={2}
          className="min-w-0 basis-full resize-y rounded-ui border border-input bg-background px-3 py-2 font-mono text-xs text-foreground placeholder:text-muted-foreground sm:flex-1 sm:basis-48"
        />
        <Button
          variant="outline"
          size="sm"
          onClick={handleRun}
          loading={isRunning}
          disabled={actionsDisabled}
        >
          <Play aria-hidden="true" className="size-4" />
          Run code
        </Button>

        <Button
          variant="solid"
          size="sm"
          onClick={submitSolution}
          loading={isSubmitting}
          disabled={actionsDisabled}
        >
          <Send aria-hidden="true" className="size-4" />
          Submit
        </Button>
      </div>
      <ResizeHandle
        orientation="horizontal"
        aria-label="Resize output panel"
        aria-valuetext={`${Math.round(outputHeight)} pixels output height`}
        value={outputHeight}
        min={96}
        max={maxOutputHeight}
        step={16}
        reverse
        onValueChange={setOutputHeight}
      />
      <ChallengeOutput height={outputHeight} output={runOutput} />
      <Popup
        open={showSolved}
        onClose={() => setShowSolved(false)}
        label="Solved"
      >
        <Card
          variant="gradient"
          className="flex flex-col items-center gap-inline text-center"
        >
          <CircleCheck aria-hidden="true" className="size-8 text-success" />
          <CardTitle>Solved</CardTitle>
          <p className="text-sm text-muted-foreground">{challenge.title}</p>
          <Button variant="outline" onClick={() => setShowSolved(false)}>
            Continue
          </Button>
        </Card>
      </Popup>
    </Card>
  );
}
