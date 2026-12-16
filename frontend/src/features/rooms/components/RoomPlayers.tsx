import { Plus, Users } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { cn } from "@/lib/cn";
import { getIdenticonUrl } from "@/lib/identicon";
import type { RoomMember } from "../types/room";

type RoomPlayersProps = {
  members: RoomMember[];
  creatorId?: string;
  maxPlayers: number;
  viewer?: { id: string; username?: string | null; image?: string | null };
};

export function RoomPlayers({ members, creatorId, maxPlayers, viewer }: RoomPlayersProps) {
  const playerCount = members.length;
  const openSlots = Math.max(0, maxPlayers - playerCount);

  return (
    <section aria-labelledby="room-players" className="min-w-0">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2
          id="room-players"
          className="flex items-center gap-2 text-sm font-bold uppercase tracking-ui"
        >
          <Users aria-hidden="true" className="size-4 text-accent" />
          Players
        </h2>
        <span className="text-xs text-muted-foreground tabular-nums">
          {playerCount} / {maxPlayers}
        </span>
      </div>
      <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
        {members.map(({ userId, user }, index) => {
          const memberIsHost = userId === creatorId;
          const ownProfile =
            viewer?.id === userId ? viewer : undefined;
          const profile = user ?? ownProfile;
          const name =
            profile?.username ??
            (memberIsHost ? "Host" : `Player ${index + 1}`);

          return (
            <li
              key={userId}
              className={cn(
                "grid min-w-0 justify-items-center gap-2 rounded-ui border p-2",
                memberIsHost
                  ? "border-accent/30 bg-accent/5"
                  : "border-border bg-background/50",
              )}
            >
              <Avatar
                name={name}
                src={profile?.image}
                fallbackSrc={getIdenticonUrl(profile?.username, userId)}
                className="size-11"
              />
              <p className="max-w-full truncate text-xs" title={name}>
                {name}
                {memberIsHost && profile?.username && (
                  <span className="sr-only"> (host)</span>
                )}
              </p>
            </li>
          );
        })}
        {Array.from({ length: openSlots }, (_, index) => (
          <li
            key={index}
            className="grid min-w-0 justify-items-center gap-2 rounded-ui border border-dashed border-border p-2 text-muted-foreground"
          >
            <span className="grid size-11 place-items-center">
              <Plus aria-hidden="true" className="size-4" />
            </span>
            <span className="text-center text-xs">Open slot</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
