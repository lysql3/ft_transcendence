import { Link } from "react-router-dom";
import { numberFormat } from "@/features/profile/lib/format";
import { Avatar } from "@/components/ui/Avatar";
import { getIdenticonUrl } from "@/lib/identicon";
import type { LeaderboardEntry } from "../types/leaderboard";

export default function LeaderboardPlayerRow({ entry }: { entry: LeaderboardEntry }) {
  return (
    <tr className="border-t border-border">
      <td className="px-3 py-3 tabular-nums sm:px-gutter">{entry.rank}</td>
      <th scope="row" className="px-2 py-3 font-medium">
        <Link
          to={`/profile/${encodeURIComponent(entry.username)}`}
          aria-label={`View profile for ${entry.username}`}
          className="flex w-fit max-w-full items-center gap-2 rounded-ui hover:text-accent hover:underline focus-visible:text-accent"
        >
          <Avatar
            src={entry.image}
            fallbackSrc={getIdenticonUrl(entry.username, entry.id)}
            name={entry.username}
          />
          <span className="min-w-0 break-all">{entry.username}</span>
        </Link>
      </th>
      <td className="px-3 py-3 text-right font-semibold tabular-nums text-accent sm:px-gutter">
        {entry.xp === undefined ? "—" : numberFormat.format(entry.xp)}
      </td>
    </tr>
  );
}
