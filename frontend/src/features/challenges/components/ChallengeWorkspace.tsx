import { lazy, Suspense, useState, type CSSProperties } from "react";
import { authClient } from "@/features/auth/lib/authClient";
import { Card } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { ResizeHandle } from "@/components/ui/ResizeHandle";
import type { Challenge } from "../types/challenge";
import ChallengeProblemPanel from "./ChallengeProblemPanel";

const ChallengeEditor = lazy(() => import("./ChallengeEditor"));

// Shared coding surface. Solo and PvP pages own their routing and mode-specific UI.
type ChallengeWorkspaceProps = {
  challenge: Challenge;
  roomId?: number;
};

export default function ChallengeWorkspace({ challenge, roomId }: ChallengeWorkspaceProps) {
  const { data: session } = authClient.useSession();
  const [descriptionWidth, setDescriptionWidth] = useState(50);
  const [solvedDraftKey, setSolvedDraftKey] = useState<string>();

  if (!session) return <Spinner label="Loading editor session" />;
  const draftKey = `codearena:draft:${encodeURIComponent(session.user.id)}:${challenge.id}:${roomId ?? "practice"}`;

  function getDescriptionPixelsPerUnit(handle: HTMLButtonElement) {
    const container = handle.parentElement;
    if (!container) return 0;
    const styles = getComputedStyle(container);
    return (
      (container.clientWidth -
        parseFloat(styles.paddingLeft) -
        parseFloat(styles.paddingRight) -
        handle.offsetWidth) /
      100
    );
  }

  return (
    <Card
      variant="gradient"
      padding="none"
      className="grid w-full grid-cols-1 gap-gutter p-gutter [--panel-height:max(75dvh,32rem)] lg:grid-cols-[var(--split-columns)] lg:grid-rows-[var(--panel-height)] lg:gap-0"
      style={
        {
          "--split-columns": `minmax(0, ${descriptionWidth}fr) 1rem minmax(0, ${100 - descriptionWidth}fr)`,
        } as CSSProperties
      }
    >
      <ChallengeProblemPanel challenge={{
        ...challenge,
        solved: solvedDraftKey === draftKey || challenge.solved,
      }} />
      <ResizeHandle
        orientation="vertical"
        aria-label="Resize description and IDE panels"
        aria-valuetext={`${Math.round(descriptionWidth)}% description width`}
        value={descriptionWidth}
        min={30}
        max={70}
        step={2}
        onValueChange={setDescriptionWidth}
        getPixelsPerUnit={getDescriptionPixelsPerUnit}
        className="hidden lg:flex"
      />
      <Suspense
        fallback={
          <Card
            variant="solid"
            className="flex h-(--panel-height) min-h-0 min-w-0 items-center justify-center lg:h-auto"
          >
            <Spinner label="Loading coding workspace" />
          </Card>
        }
      >
        <ChallengeEditor
          key={draftKey}
          draftKey={draftKey}
          challenge={challenge}
          roomId={roomId}
          onSolved={() => setSolvedDraftKey(draftKey)}
        />
      </Suspense>
    </Card>
  );
}
