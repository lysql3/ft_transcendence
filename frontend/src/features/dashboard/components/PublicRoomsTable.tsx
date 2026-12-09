import { Clock3, Globe, RefreshCw } from "lucide-react";
import { Bar } from "@/components/ui/Bar";
import { Button } from "@/components/ui/Button";
import { usePublicRooms } from "../hooks/usePublicRooms";

type PublicRoomsTableProps = {
  onJoinRoom: (code: string) => Promise<void>;
  isJoining: boolean;
  joinError?: string;
};

export function PublicRoomsTable({
  onJoinRoom,
  isJoining,
  joinError,
}: PublicRoomsTableProps) {
  const { rooms, loadStatus, refreshRooms } = usePublicRooms();

  return (
    <div className="min-w-0 border-t border-border pt-gutter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-ui border border-accent/30 bg-accent/10 text-accent">
            <Globe aria-hidden="true" className="size-4" />
          </span>
          <h3 className="text-sm font-bold uppercase tracking-ui text-foreground">
            Public Rooms
          </h3>
        </div>
        <Button
          variant="outline"
          size="sm"
          disabled={loadStatus === "loading"}
          onClick={refreshRooms}
        >
          <RefreshCw aria-hidden="true" className="size-3.5" />
          {loadStatus === "loading" ? "Refreshing…" : "Refresh"}
        </Button>
      </div>
      {loadStatus === "error" && (
        <p role="alert" className="mt-3 text-sm text-destructive">
          Could not load public rooms. Use Refresh to try again.
        </p>
      )}
      <div className="mt-3 overflow-hidden rounded-ui border border-border">
        <div
          role="region"
          aria-label="Public rooms table"
          tabIndex={0}
          className="max-h-[calc(2.25rem+5*2.75rem)] overflow-auto focus-visible:outline-offset-[-2px]"
        >
          <table className="w-full border-separate border-spacing-0 text-left text-xs whitespace-nowrap">
            <caption className="sr-only">Public rooms waiting for players</caption>
            <thead className="sticky top-0 z-10 bg-secondary uppercase tracking-ui text-muted-foreground">
              <tr className="h-9 [&>*]:border-b [&>*]:border-accent/30">
                <th scope="col" className="px-3">
                  Room code
                </th>
                <th scope="col" className="px-3 text-right">
                  Players
                </th>
                <th scope="col" className="px-3 text-right">
                  Time limit
                </th>
                <th scope="col" className="px-3 text-right">
                  Action
                </th>
              </tr>
            </thead>
            <tbody className="bg-card">
              {rooms.length === 0 && loadStatus !== "error" && (
                <tr>
                  <td colSpan={4} className="px-3 py-4 text-center whitespace-normal text-muted-foreground">
                    <span role="status">
                      {loadStatus === "loading"
                        ? "Loading public rooms…"
                        : "No public rooms waiting for players."}
                    </span>
                  </td>
                </tr>
              )}
              {rooms.map(({ code, _count, maxPlayers, durationSeconds }) => (
                <tr
                  key={code}
                  className="h-11 even:bg-background/30 [&:not(:last-child)>*]:border-b [&>*]:border-border"
                >
                  <th scope="row" className="px-3 font-medium">
                    <span className="inline-block rounded-ui border border-accent/20 bg-accent/5 px-1.5 py-0.5 text-accent">
                      {code}
                    </span>
                  </th>
                  <td className="px-3 text-right tabular-nums">
                    <div className="flex items-center justify-end gap-2">
                      <div
                        aria-hidden="true"
                        className="hidden w-10 shrink-0 @sm:block"
                      >
                        <Bar
                          value={_count.members}
                          max={maxPlayers}
                          size="sm"
                          glow={false}
                        />
                      </div>
                      <span>
                        <span className="font-semibold">{_count.members}</span>
                        <span className="text-muted-foreground">
                          /{maxPlayers}
                        </span>
                      </span>
                    </div>
                  </td>
                  <td className="px-3 text-right text-muted-foreground tabular-nums">
                    <span className="inline-flex items-center gap-1.5">
                      <Clock3
                        aria-hidden="true"
                        className="hidden size-3 @sm:block"
                      />
                      {durationSeconds / 60} min
                    </span>
                  </td>
                  <td className="px-3 text-right">
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isJoining || _count.members >= maxPlayers}
                      aria-label={`Join room ${code}`}
                      onClick={() => void onJoinRoom(code)}
                    >
                      {_count.members >= maxPlayers ? "Full" : "Join"}
                    </Button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      {joinError && (
        <p role="alert" className="mt-2 text-sm text-destructive">
          {joinError}
        </p>
      )}
    </div>
  );
}
