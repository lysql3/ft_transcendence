import { useEffect, useId, useRef, useState } from "react";
import { Bell, Check, MessageSquare, Swords, Trophy, UserPlus } from "lucide-react";
import { Card } from "@/components/ui/Card";
import { useNotifications } from "../hooks/useNotifications";

const notificationLabels = new Map([
  ["friend_request", { title: "New friend request", icon: UserPlus }],
  ["friend_accepted", { title: "Friend request accepted", icon: UserPlus }],
  ["room_invite", { title: "Room invitation", icon: Swords }],
  ["match_finished", { title: "Match finished", icon: Trophy }],
  ["submission_done", { title: "Submission complete", icon: Check }],
  ["message_received", { title: "New message", icon: MessageSquare }],
]);

const dateFormatter = new Intl.DateTimeFormat(undefined, {
  dateStyle: "medium",
  timeStyle: "short",
});

export function NotificationPopover() {
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const { notifications, isLoading, loadError, isMarkingRead, markReadError, refresh, markAllRead } =
    useNotifications();
  const unreadCount = notifications.filter(({ readAt }) => readAt === null).length;

  useEffect(() => {
    if (!open) return;

    function dismissOutside(event: PointerEvent | FocusEvent) {
      if (event.target instanceof Node && !rootRef.current?.contains(event.target)) {
        setOpen(false);
      }
    }

    function dismissOnEscape(event: KeyboardEvent) {
      if (event.key !== "Escape" || event.defaultPrevented) return;
      setOpen(false);
      triggerRef.current?.focus();
    }

    document.addEventListener("pointerdown", dismissOutside);
    document.addEventListener("focusin", dismissOutside);
    document.addEventListener("keydown", dismissOnEscape);
    return () => {
      document.removeEventListener("pointerdown", dismissOutside);
      document.removeEventListener("focusin", dismissOutside);
      document.removeEventListener("keydown", dismissOnEscape);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="md:relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={unreadCount ? "Notifications (unread)" : "Notifications"}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => {
          if (!open) refresh();
          setOpen(!open);
        }}
        className="relative cursor-pointer rounded-ui p-2 text-muted-foreground transition-colors duration-(--duration) ease-ui hover:text-accent aria-expanded:text-accent"
      >
        <Bell aria-hidden="true" className="size-5" />
        {unreadCount > 0 && (
          <span aria-hidden="true" className="absolute right-1.5 top-1.5 size-2 rounded-full bg-accent shadow-glow" />
        )}
      </button>

      {open && (
        <Card
          id={panelId}
          as="section"
          aria-labelledby={`${panelId}-title`}
          padding="none"
          variant="solid"
          className="absolute inset-x-4 top-full z-10 mt-2 bg-popover shadow-glow md:right-0 md:left-auto md:w-88"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-3">
            <div>
              <h2 id={`${panelId}-title`} className="text-sm font-bold uppercase tracking-ui">
                Notifications
              </h2>
              <p role="status" className="mt-1 text-xs text-muted-foreground">
                {isLoading ? "Loading…" : `${unreadCount} unread in recent activity`}
              </p>
            </div>
            <button
              type="button"
              aria-disabled={isMarkingRead || notifications.length === 0}
              onClick={() => void markAllRead()}
              className="cursor-pointer rounded-ui px-2 py-1 text-xs text-accent aria-disabled:cursor-default aria-disabled:text-muted-foreground"
            >
              {isMarkingRead ? "Marking as read…" : "Mark all as read"}
            </button>
          </div>

          {loadError && (
            <div className="flex flex-wrap items-center gap-2 px-4 py-3 text-xs">
              <p role="alert" className="text-destructive">{loadError}</p>
              <button type="button" onClick={refresh} className="cursor-pointer text-accent underline">
                Retry
              </button>
            </div>
          )}
          {markReadError && (
            <p role="alert" className="px-4 py-3 text-xs text-destructive">{markReadError}</p>
          )}
          {!isLoading && !loadError && notifications.length === 0 && (
            <p className="px-4 py-4 text-sm text-muted-foreground">No notifications yet.</p>
          )}

          <ul className="max-h-[min(20rem,50dvh)] divide-y divide-border overflow-y-auto">
            {notifications.map(({ id, type, createdAt, readAt }) => {
              const { title, icon: Icon } = notificationLabels.get(type) ?? {
                title: "New activity",
                icon: Bell,
              };
              const isUnread = readAt === null;

              return (
                <li key={id} className={`flex items-start gap-3 px-4 py-3 ${isUnread ? "bg-accent/5" : ""}`}>
                  <span className="shrink-0 rounded-ui border border-border bg-muted p-2 text-accent">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{title}</p>
                    <time dateTime={createdAt} className="mt-1 block text-xs text-muted-foreground">
                      {dateFormatter.format(new Date(createdAt))}
                    </time>
                  </div>
                  {isUnread && (
                    <span className="mt-1.5 size-2 shrink-0 rounded-full bg-accent">
                      <span className="sr-only">Unread</span>
                    </span>
                  )}
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
