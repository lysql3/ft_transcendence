import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Popup } from "@/components/ui/Popup";

type MatchResultPopupProps = {
  winnerName: string | null;
  isWinner: boolean;
  onContinue: () => void;
};

export function MatchResultPopup({
  winnerName,
  isWinner,
  onContinue,
}: MatchResultPopupProps) {
  return (
    <Popup open label="Match result" onClose={onContinue}>
      <Card variant="solid" className="flex flex-col gap-stack text-center">
        <h2 className="text-xl font-bold tracking-ui">
          {isWinner ? "You won!" : "Match finished"}
        </h2>
        <p className="text-sm text-muted-foreground">
          {winnerName ? `Winner: ${winnerName}` : "No winner was recorded."}
        </p>
        <Button onClick={onContinue}>Back to dashboard</Button>
      </Card>
    </Popup>
  );
}