import { useEffect, useId, useRef, useState } from "react";
import { Bell, Swords, Trophy, UserPlus } from "lucide-react";
import { Card } from "@/components/ui/Card";

const sampleNotifications = [
  {
    title: "New friend request",
    description: "bytefox sent you a friend request.",
    time: "5 min ago",
    icon: UserPlus,
    unread: true,
  },
  {
    title: "Challenge invitation",
    description: "stackpilot invited you to a coding duel.",
    time: "30 min ago",
    icon: Swords,
    unread: true,
  },
  {
    title: "Personal best",
    description: "You reached a new Elo high of 1,250.",
    time: "Yesterday",
    icon: Trophy,
    unread: false,
  },
];

export function NotificationPopover() {
  const [open, setOpen] = useState(false);
  const [allRead, setAllRead] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const unreadCount = allRead
    ? 0
    : sampleNotifications.filter(({ unread }) => unread).length;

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
        aria-label={unreadCount ? `Notifications (${unreadCount} unread)` : "Notifications"}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => setOpen((previous) => !previous)}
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
                Sample activity · {unreadCount} unread
              </p>
            </div>
            <button
              type="button"
              aria-disabled={unreadCount === 0}
              onClick={() => setAllRead(true)}
              className="cursor-pointer rounded-ui px-2 py-1 text-xs text-accent aria-disabled:cursor-default aria-disabled:text-muted-foreground"
            >
              Mark all as read
            </button>
          </div>

          <ul className="max-h-[min(20rem,50dvh)] divide-y divide-border overflow-y-auto">
            {sampleNotifications.map(({ title, description, time, icon: Icon, unread }) => {
              const isUnread = unread && !allRead;

              return (
                <li key={title} className={`flex items-start gap-3 px-4 py-3 ${isUnread ? "bg-accent/5" : ""}`}>
                  <span className="shrink-0 rounded-ui border border-border bg-muted p-2 text-accent">
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold">{title}</p>
                    <p className="mt-1 text-xs text-muted-foreground">{description}</p>
                    <p className="mt-2 text-xs text-muted-foreground">{time}</p>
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
