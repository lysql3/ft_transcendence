import { useNavigate, useParams } from "react-router-dom";
import { Spinner } from "@/components/ui/Spinner";
import { authClient } from "@/features/auth/lib/authClient";
import ChallengeWorkspace from "@/features/challenges/components/ChallengeWorkspace";
import { MatchExitButton } from "../components/MatchExitButton";
import { MatchResultPopup } from "../components/MatchResultPopup";
import { MatchTimer } from "../components/MatchTimer";

import { useRoomMatch } from "../hooks/useRoomMatch";

export default function RoomMatchPage() {
  const { roomId } = useParams();
  const navigate = useNavigate();
  const { data: session } = authClient.useSession();
  const { match, result, error, setResult } = useRoomMatch(roomId);

  if (error)
    return (
      <p role="alert" className="p-gutter">
        {error}
      </p>
    );
  if (!match) return <Spinner label="Loading match" />;

  const isHost = session?.user.id === match.creatorId;
  const winnerId = result?.winnerId;
  const winnerName = winnerId
    ? match.members.find((member) => member.userId === winnerId)?.user?.username ||
      "Player"
    : null;
  const isWinner = Boolean(winnerId && winnerId === session?.user.id);

  return (
    <main className="p-gutter">
      <header className="mb-gutter flex flex-wrap items-center justify-between gap-inline">
        <h1 className="text-xl font-bold tracking-ui">Room Match</h1>
        {!result && (
          <div className="flex flex-wrap items-center gap-inline">
            <MatchTimer endsAt={match.endsAt} />
            {session?.user.id && (
              <MatchExitButton
                roomId={match.id}
                isHost={isHost}
                onSuccess={() => {
                  if (isHost) {
                    setResult((current) =>
                      current ?? { roomId: match.id, winnerId: null },
                    );
                  } else {
                    navigate("/dashboard", { replace: true });
                  }
                }}
              />
            )}
          </div>
        )}
      </header>

      {result ? (
        <MatchResultPopup
          winnerName={winnerName}
          isWinner={isWinner}
          onContinue={() => navigate("/dashboard", { replace: true })}
        />
      ) : (
        <ChallengeWorkspace challenge={match.challenge} roomId={match.id} />
      )}
    </main>
  );
}
