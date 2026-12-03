import { Avatar } from "@/components/ui/Avatar";
import { getIdenticonUrl } from "@/lib/identicon";
import type { LeaderboardEntry } from "../types/leaderboard";

export default function LeaderboardPlayerRow({ entry }: { entry: LeaderboardEntry }) {
  return (
    <tr className="border-t border-border">
      <td className="px-3 py-3 tabular-nums sm:px-gutter">{entry.rank}</td>
      <th scope="row" className="px-2 py-3 font-medium">
        <div className="flex items-center gap-2">
          <Avatar
            src={entry.image}
            fallbackSrc={getIdenticonUrl(entry.username, entry.id)}
            name={entry.username}
          />
          <span className="break-all">{entry.username}</span>
        </div>
      </th>
      <td className="px-3 py-3 text-right font-semibold tabular-nums text-accent sm:px-gutter">
        {entry.elo}
      </td>
    </tr>
  );
}
