import { useEffect, useRef } from "react";
import { MessageSquare, Send, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { UpwardPopover } from "@/components/ui/UpwardPopover";
import { getIdenticonUrl } from "@/lib/identicon";

type FriendChatPopoverProps = {
  friend: {
    id: string;
    username: string | null;
    image: string | null;
  };
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onClose: () => void;
};

export function FriendChatPopover({ friend, open, onOpenChange, onClose }: FriendChatPopoverProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const name = friend.username || "Player";

  useEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true });
  }, [open]);

  return (
    <UpwardPopover
      open={open}
      onOpenChange={onOpenChange}
      className="pointer-events-auto min-w-0 max-w-sm max-sm:static"
      trigger={
        <span className="flex min-w-0 items-center gap-2">
          <MessageSquare aria-hidden="true" className="size-4 shrink-0" />
          <span className="truncate">{name}</span>
        </span>
      }
    >
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <Avatar
          src={friend.image}
          fallbackSrc={getIdenticonUrl(friend.username, friend.id)}
          name={name}
        />
        <h2 ref={heading} tabIndex={-1} className="min-w-0 flex-1 break-words text-sm font-semibold">
          <span className="sr-only">Chat with </span>{name}
        </h2>
        <Button
          variant="ghost"
          size="sm"
          className="size-8 shrink-0 p-0"
          aria-label="Close chat"
          onClick={onClose}
        >
          <X aria-hidden="true" className="size-4" />
        </Button>
      </div>
      <p className="grid min-h-28 place-items-center px-2 py-4 text-center text-sm text-muted-foreground">
        No messages yet.
      </p>
      <div className="flex items-center gap-2 border-t border-border pt-3">
        <Input
          aria-label="Message"
          placeholder="Write a message"
          wrapperClassName="min-w-0 flex-1"
        />
        <Button aria-label="Send message" title="Messaging is coming soon" disabled>
          <Send aria-hidden="true" className="size-4" />
        </Button>
      </div>
    </UpwardPopover>
  );
}
