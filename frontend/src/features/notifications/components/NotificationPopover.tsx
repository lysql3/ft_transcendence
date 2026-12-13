import { useEffect, useId, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Bell, BellOff, Check, CheckCheck, MessageSquare, Swords, Trophy, UserPlus } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { roomLobbyState } from "@/features/rooms/lib/roomLobbyState";
import { cn } from "@/lib/cn";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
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

function getInviteId(payload: unknown) {
  if (!payload || typeof payload !== "object" || !("inviteId" in payload)) {
    return null;
  }
  const { inviteId } = payload;
  return typeof inviteId === "number" && Number.isSafeInteger(inviteId) && inviteId > 0
    ? inviteId
    : null;
}

export function NotificationPopover() {
  const [open, setOpen] = useState(false);
  const [acceptingId, setAcceptingId] = useState<number | null>(null);
  const [acceptedIds, setAcceptedIds] = useState(() => new Set<number>());
  const [inviteError, setInviteError] = useState<{ id: number; message: string } | null>(null);
  const acceptRequest = useRef<AbortController | null>(null);
  const navigate = useNavigate();
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelId = useId();
  const { notifications, isLoading, loadError, isMarkingRead, markReadError, refresh, markAllRead, markRead } =
    useNotifications();
  const unreadCount = notifications.filter(({ readAt }) => readAt === null).length;

  useEffect(() => () => acceptRequest.current?.abort(), []);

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

  async function acceptInvite(notificationId: number, inviteId: number, isUnread: boolean) {
    if (acceptRequest.current) return;
    const controller = new AbortController();
    acceptRequest.current = controller;
    const { signal } = controller;
    setAcceptingId(notificationId);
    setInviteError(null);

    try {
      const response = await fetch(`/api/room/invites/${inviteId}/accept`, {
        method: "POST",
        credentials: "include",
        signal,
      });

      if (!response.ok) {
        const message = await readApiErrorMessage(response, "Could not accept the invitation.");
        if (!signal.aborted) setInviteError({ id: notificationId, message });
        return;
      }

      const state = roomLobbyState(await response.json());
      if (signal.aborted) return;
      setAcceptedIds((current) => new Set(current).add(notificationId));
      if (isUnread) void markRead(notificationId);
      setOpen(false);
      navigate("/room", { state });
    } catch {
      if (signal.aborted) return;
      setInviteError({
        id: notificationId,
        message: "Could not confirm that you joined the room.",
      });
    } finally {
      acceptRequest.current = null;
      if (!signal.aborted) setAcceptingId(null);
    }
  }

  return (
    <div ref={rootRef} className="md:relative">
      <button
        ref={triggerRef}
        type="button"
        aria-label={unreadCount ? `Notifications (${unreadCount} unread)` : "Notifications"}
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        onClick={() => {
          if (!open) refresh();
          setOpen(!open);
        }}
        className="relative cursor-pointer rounded-ui border border-transparent p-2 text-muted-foreground transition-colors duration-(--duration) ease-ui hover:bg-accent/10 hover:text-accent aria-expanded:border-accent/40 aria-expanded:bg-accent/10 aria-expanded:text-accent"
      >
        <Bell aria-hidden="true" className="size-5" />
        {unreadCount > 0 && (
          <span aria-hidden="true" className="absolute right-1 top-1 size-2.5 rounded-full border-2 border-background bg-accent shadow-glow" />
        )}
      </button>

      {open && (
        <Card
          id={panelId}
          as="section"
          aria-labelledby={`${panelId}-title`}
          padding="none"
          variant="solid"
          className="absolute inset-x-4 top-full z-10 mt-2 overflow-hidden border-t-accent/70 bg-popover text-popover-foreground shadow-lg shadow-background/60 md:right-0 md:left-auto md:w-96"
        >
          <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3 border-b border-border bg-linear-to-br from-accent/10 to-transparent px-4 py-3">
            <div className="flex items-center gap-3">
              <span className="grid size-9 shrink-0 place-items-center rounded-ui border border-accent/30 bg-accent/10 text-accent">
                <Bell aria-hidden="true" className="size-4" />
              </span>
              <div>
                <h2 id={`${panelId}-title`} className="text-sm font-bold uppercase tracking-ui">
                  Notifications
                </h2>
                <p role="status" className="mt-0.5 text-xs text-muted-foreground">
                  {isLoading || loadError ? "" : `${unreadCount} unread in recent activity`}
                </p>
              </div>
            </div>

            <button
              type="button"
              aria-disabled={isMarkingRead || notifications.length === 0}
              onClick={() => void markAllRead()}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-ui border border-border px-2.5 py-1.5 text-xs text-accent transition-colors duration-(--duration) ease-ui hover:border-accent/50 hover:bg-accent/10 aria-disabled:cursor-default aria-disabled:text-muted-foreground aria-disabled:hover:border-border aria-disabled:hover:bg-transparent"
            >
              <CheckCheck aria-hidden="true" className="size-3.5" />
              {isMarkingRead ? "Marking as read…" : "Mark all as read"}
            </button>
          </div>

          {loadError && (
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-destructive/25 bg-destructive/5 px-4 py-3 text-xs">
              <p role="alert" className="text-destructive">{loadError}</p>
              <button type="button" onClick={refresh} className="cursor-pointer text-accent underline underline-offset-2">
                Retry
              </button>
            </div>
          )}
          {markReadError && (
            <p role="alert" className="border-b border-destructive/25 bg-destructive/5 px-4 py-3 text-xs text-destructive">
              {markReadError}
            </p>
          )}
          {isLoading && (
            <div className="flex justify-center py-8 text-accent">
              <Spinner size="sm" label="Loading notifications" />
            </div>
          )}
          {!isLoading && !loadError && notifications.length === 0 && (
            <div className="grid justify-items-center gap-3 px-4 py-8">
              <span className="grid size-11 place-items-center rounded-ui border border-border bg-muted text-muted-foreground">
                <BellOff aria-hidden="true" className="size-5" />
              </span>
              <p className="text-sm text-muted-foreground">No notifications yet.</p>
            </div>
          )}

          <ul className="max-h-[min(24rem,50dvh)] space-y-1.5 overflow-y-auto p-2 empty:hidden">
            {notifications.map(({ id, type, createdAt, readAt, payload }) => {
              const { title, icon: Icon } = notificationLabels.get(type) ?? {
                title: "New activity",
                icon: Bell,
              };
              const isUnread = readAt === null;
              const inviteId = type === "room_invite" ? getInviteId(payload) : null;
              const isAccepted = acceptedIds.has(id);

              return (
                <li
                  key={id}
                  className={cn(
                    "flex items-center gap-3 rounded-ui border px-3 py-2.5",
                    isUnread ? "border-accent/30 bg-accent/10" : "border-transparent",
                  )}
                >
                  <span className={cn(
                    "grid size-9 shrink-0 place-items-center rounded-ui border",
                    isUnread
                      ? "border-accent/25 bg-accent/10 text-accent"
                      : "border-border bg-muted text-muted-foreground",
                  )}>
                    <Icon aria-hidden="true" className="size-4" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className={cn("text-sm leading-snug", isUnread && "font-semibold")}>{title}</p>
                    <time dateTime={createdAt} className="mt-1 block text-xs text-muted-foreground">
                      {dateFormatter.format(new Date(createdAt))}
                    </time>
                    {isAccepted && (
                      <p className="mt-2 text-xs text-success">Accepted</p>
                    )}
                    {inviteId !== null && !isAccepted && (
                      <Button
                        className="mt-2"
                        variant="outline"
                        size="sm"
                        loading={acceptingId === id}
                        disabled={acceptingId !== null}
                        onClick={() => void acceptInvite(id, inviteId, isUnread)}
                      >
                        Accept
                      </Button>
                    )}
                    {inviteError?.id === id && (
                      <p role="alert" className="mt-2 text-xs text-destructive">{inviteError.message}</p>
                    )}
                  </div>
                  {isUnread && (
                    <span className="size-1.5 shrink-0 rounded-full bg-accent shadow-glow">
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
