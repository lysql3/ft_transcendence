import { Send, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { UpwardPopover } from "@/components/ui/UpwardPopover";
import { getIdenticonUrl } from "@/lib/identicon";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { useFriendChat } from "../hooks/useFriendChat";
import { ChatIcon } from "./ChatIcon";

type FriendChatPopoverProps = {
  friend: {
    id: string;
    username: string | null;
    image: string | null;
  };
  open: boolean;
  unread: boolean;
  onOpenChange: (open: boolean) => void;
  onClose: () => void;
};

export function FriendChatPopover({
  friend,
  open,
  unread,
  onOpenChange,
  onClose,
}: FriendChatPopoverProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  const name = friend.username || "Player";

  useEffect(() => {
    if (open) heading.current?.focus({ preventScroll: true });
  }, [open]);

  const [draft, setDraft] = useState("");
  const {
    conversationId,
    messages,
    isLoading,
    historyError,
    isConnected,
    isSending,
    sendError,
    sendMessage,
  } = useFriendChat(friend.id, open);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (await sendMessage(draft)) {
      setDraft("");
    }
  }
  return (
    <UpwardPopover
      open={open}
      onOpenChange={onOpenChange}
      className="pointer-events-auto min-w-0 max-w-sm max-sm:static"
      trigger={
        <span className="flex min-w-0 items-center gap-2">
          <ChatIcon unread={unread} />
          <span className="truncate">{name}</span>
          {unread && <span className="sr-only">Unread messages</span>}
        </span>
      }
    >
      <div className="flex items-center gap-2 border-b border-border pb-3">
        <Avatar
          src={friend.image}
          fallbackSrc={getIdenticonUrl(friend.username, friend.id)}
          name={name}
        />
        <h2
          ref={heading}
          tabIndex={-1}
          className="min-w-0 flex-1 break-words text-sm font-semibold"
        >
          <span className="sr-only">Chat with </span>
          {name}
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
      <div className="min-h-28 space-y-2 py-3">
        {isLoading && <p role="status">Loading messages…</p>}
        {historyError && <p role="alert">{historyError}</p>}

        {!isLoading && !historyError && messages.length === 0 && (
          <p className="text-center text-sm text-muted-foreground">
            No messages yet.
          </p>
        )}

        <ol aria-label={`Messages with ${name}`} className="space-y-2">
          {messages.map((message) => {
            const fromFriend = message.senderId === friend.id;

            return (
              <li
                key={message.id}
                className={`flex ${fromFriend ? "justify-start" : "justify-end"}`}
              >
                <div className="max-w-[85%] rounded-ui border border-border bg-secondary px-3 py-2">
                  <p className="text-xs text-muted-foreground">
                    {fromFriend ? name : "You"}
                  </p>
                  <p className="whitespace-pre-wrap wrap-anywhere text-sm">
                    {message.content}
                  </p>
                </div>
              </li>
            );
          })}
        </ol>
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-2 border-t border-border pt-3"
      >
        {!isConnected && (
          <p role="status" className="text-xs text-muted-foreground">
            Chat is offline.
          </p>
        )}
        {sendError && (
          <p role="alert" className="text-sm text-destructive">
            {sendError}
          </p>
        )}

        <div className="flex items-center gap-2">
          <Input
            aria-label="Message"
            placeholder="Write a message"
            wrapperClassName="min-w-0 flex-1"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={2_000}
            readOnly={isSending}
          />
          <Button
            type="submit"
            aria-label="Send message"
            loading={isSending}
            disabled={conversationId === null || !isConnected || !draft.trim()}
          >
            <Send aria-hidden="true" className="size-4" />
          </Button>
        </div>
      </form>
    </UpwardPopover>
  );
}
