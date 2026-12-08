import { Send, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Spinner } from "@/components/ui/Spinner";
import { UpwardPopover } from "@/components/ui/UpwardPopover";
import { cn } from "@/lib/cn";
import { getIdenticonUrl } from "@/lib/identicon";
import { useEffect, useRef, useState, type SubmitEvent } from "react";
import { useFriendChat } from "../hooks/useFriendChat";
import { ChatIcon } from "./ChatIcon";

const messageTime = new Intl.DateTimeFormat(undefined, {
  hour: "numeric",
  minute: "2-digit",
});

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
  const transcript = useRef<HTMLDivElement>(null);
  const followMessages = useRef(true);
  const name = friend.username || "Player";

  useEffect(() => {
    if (open) {
      followMessages.current = true;
      heading.current?.focus({ preventScroll: true });
    }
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

  useEffect(() => {
    const list = transcript.current;
    if (open && list && followMessages.current) {
      list.scrollTop = list.scrollHeight;
    }
  }, [open, messages]);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();

    if (await sendMessage(draft)) {
      setDraft("");
      const list = transcript.current;
      followMessages.current = true;
      if (list) list.scrollTop = list.scrollHeight;
    }
  }
  return (
    <UpwardPopover
      open={open}
      onOpenChange={onOpenChange}
      className="pointer-events-auto min-w-0 max-w-sm max-sm:static"
      cardClassName="grid h-[min(26rem,65dvh)] max-h-none grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden border-accent/35 p-0"
      trigger={
        <span className="flex min-w-0 items-center gap-2">
          <ChatIcon unread={unread} />
          <span className="truncate">{name}</span>
          {unread && <span className="sr-only">Unread messages</span>}
        </span>
      }
    >
      <div className="flex items-center gap-3 border-b border-border bg-secondary/45 px-3 py-2.5">
        <Avatar
          src={friend.image}
          fallbackSrc={getIdenticonUrl(friend.username, friend.id)}
          name={name}
          className="size-9"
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
      <div
        ref={transcript}
        tabIndex={0}
        role="region"
        aria-label={`Conversation with ${name}`}
        onScroll={(event) => {
          const list = event.currentTarget;
          followMessages.current = list.scrollHeight - list.clientHeight - list.scrollTop < 48;
        }}
        className="flex min-h-0 flex-col gap-3 overflow-y-auto overscroll-contain bg-background/50 px-3 py-3 focus-visible:outline-offset-[-2px]"
      >
        {isLoading && (
          <p role="status" className="flex items-center justify-center gap-2 py-2 text-xs text-muted-foreground">
            <Spinner size="sm" aria-hidden="true" />
            Loading messages…
          </p>
        )}
        {historyError && <p role="alert" className="text-xs text-destructive">{historyError}</p>}

        {!isLoading && !historyError && messages.length === 0 && (
          <div className="m-auto grid justify-items-center gap-3 text-center text-xs text-muted-foreground">
            <span className="grid size-10 place-items-center rounded-ui border border-accent/25 bg-accent/10 text-accent">
              <ChatIcon unread={false} />
            </span>
            <p>No messages yet.</p>
          </div>
        )}

        {messages.length > 0 && (
          <ol aria-label={`Messages with ${name}`} className="mt-auto shrink-0 space-y-2.5">
            {messages.map((message) => {
              const fromFriend = message.senderId === friend.id;

              return (
                <li
                  key={message.id}
                  className={`flex ${fromFriend ? "justify-start" : "justify-end"}`}
                >
                  <div className={cn(
                    "min-w-0 max-w-[88%] rounded-ui border px-3 py-2",
                    fromFriend ? "border-border bg-secondary/65" : "border-accent/35 bg-accent/10",
                  )}>
                    <span className="sr-only">{fromFriend ? name : "You"}</span>
                    <p className="whitespace-pre-wrap wrap-anywhere text-sm leading-relaxed">
                      {message.content}
                    </p>
                    <time
                      dateTime={message.createdAt}
                      className="mt-1 block text-right text-xs tabular-nums text-muted-foreground"
                    >
                      {messageTime.format(new Date(message.createdAt))}
                    </time>
                  </div>
                </li>
              );
            })}
          </ol>
        )}
      </div>

      <form
        onSubmit={handleSubmit}
        className="space-y-2 border-t border-border bg-popover px-3 py-2.5"
      >
        {!isConnected && (
          <p role="status" className="flex items-center gap-2 text-xs text-muted-foreground">
            <span aria-hidden="true" className="size-1.5 rounded-full bg-warning" />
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
            className="h-9"
            value={draft}
            onChange={(event) => setDraft(event.target.value)}
            maxLength={2_000}
            readOnly={isSending}
          />
          <Button
            type="submit"
            aria-label="Send message"
            className="h-9 min-w-10 shrink-0 px-2"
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
