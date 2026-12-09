import { Clock3, Globe, RefreshCw } from "lucide-react";
import { Bar } from "@/components/ui/Bar";
import { Button } from "@/components/ui/Button";
import { useEffect, useState } from "react";

type PublicRoom = {
  id: number;
  code: string;
  maxPlayers: number;
  durationSeconds: number;
  _count: { members: number };
};

export function PublicRoomsTable() {
  const [rooms, setRooms] = useState<PublicRoom[]>([]);

  useEffect(() => {
    const controller = new AbortController();

    async function loadPublicRooms() {
      try {
        const response = await fetch("/api/room", {
          credentials: "include",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(`HTTP ${response.status}`);
        }
        const data: PublicRoom[] = await response.json();
        if (!controller.signal.aborted) setRooms(data);
      } catch (error) {
        if (!controller.signal.aborted) {
          console.error("Could not load public rooms:", error);
        }
      }
    }
    void loadPublicRooms();
    return () => controller.abort();
  }, []);

  return (
    <div className="min-w-0 border-t border-border pt-gutter">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <span className="grid size-9 shrink-0 place-items-center rounded-ui border border-accent/30 bg-accent/10 text-accent">
            <Globe aria-hidden="true" className="size-4" />
          </span>
          <div>
            <h3 className="text-sm font-bold uppercase tracking-ui text-foreground">
              Public Rooms
            </h3>
            <p className="text-xs text-muted-foreground">Sample rooms</p>
          </div>
        </div>
        <Button variant="outline" size="sm" disabled>
          <RefreshCw aria-hidden="true" className="size-3.5" />
          Refresh
        </Button>
      </div>
      <div className="mt-3 overflow-hidden rounded-ui border border-border">
        <div
          role="region"
          aria-label="Public rooms table"
          tabIndex={0}
          className="max-h-[calc(2.25rem+5*2.75rem)] overflow-auto focus-visible:outline-offset-[-2px]"
        >
          <table className="w-full border-separate border-spacing-0 text-left text-xs whitespace-nowrap">
            <caption className="sr-only">Sample public rooms</caption>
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
              </tr>
            </thead>
            <tbody className="bg-card">
              {rooms.map(
                ({ code, _count, maxPlayers, durationSeconds }) => (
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
                          <span className="font-semibold">
                            {_count.members}
                          </span>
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
                  </tr>
                ),
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
