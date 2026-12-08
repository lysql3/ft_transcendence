import { MessageSquare } from "lucide-react";

export function ChatIcon({ unread }: { unread: boolean }) {
  return (
    <span aria-hidden="true" className="relative inline-flex shrink-0">
      <MessageSquare className={unread ? "size-4 text-accent" : "size-4"} />
      {unread && (
        <span className="absolute -right-0.5 -top-0.5 size-2 rounded-full bg-accent ring-1 ring-popover" />
      )}
    </span>
  );
}
