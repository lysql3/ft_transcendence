import { Users } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { UpwardPopover } from "@/components/ui/UpwardPopover";
import { cn } from "@/lib/cn";

const friends = [
  { name: "bytefox", online: true },
  { name: "nullshift", online: true },
  { name: "stackcat", online: false },
  { name: "bytefox", online: true },
  { name: "nullshift", online: true },
  { name: "stackcat", online: false },
  { name: "bytefox", online: true },
  { name: "nullshift", online: true },
  { name: "stackcat", online: false },
  { name: "bytefox", online: true },
  { name: "nullshift", online: true },
  { name: "stackcat", online: false },
  { name: "bytefox", online: true },
  { name: "nullshift", online: true },
  { name: "stackcat", online: false },
];

export function DashboardFriendsList() {
  const onlineCount = friends.filter((friend) => friend.online).length;

  return (
    <UpwardPopover
      className="fixed inset-x-gutter bottom-gutter z-30 ml-auto w-auto"
      trigger={
        <span className="flex items-center gap-2">
          <Users aria-hidden="true" className="size-4" />
          Friends
        </span>
      }
    >
      <p className="mb-2 text-xs font-semibold uppercase tracking-ui text-muted-foreground">
        {onlineCount} online · Sample data
      </p>
      <ul className="divide-y divide-border">
        {friends.map((friend) => (
          <li key={friend.name} className="flex items-center gap-2 py-2">
            <Avatar name={friend.name} />
            <span className="min-w-0 flex-1 break-words text-sm font-semibold">
              {friend.name}
            </span>
            <span
              className={cn(
                "text-xs",
                friend.online ? "text-success" : "text-muted-foreground",
              )}
            >
              {friend.online ? "Online" : "Offline"}
            </span>
          </li>
        ))}
      </ul>
    </UpwardPopover>
  );
}
