import { Check, Ellipsis, Send, UserRound, UserRoundMinus, Users, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/DropDown";
import { Input } from "@/components/ui/Input";
import { Popup } from "@/components/ui/Popup";
import { UpwardPopover } from "@/components/ui/UpwardPopover";
import { useEffect, useState, type SubmitEvent } from "react";
import { Spinner } from "@/components/ui/Spinner";
import { getIdenticonUrl } from "@/lib/identicon";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
import { getSocket } from "@/lib/socket";
import { PublicProfilePopup } from "@/features/profile/components/PublicProfilePopup";

type Friend = {
  id: number;
  user: {
    id: string;
    username: string | null;
    image: string | null;
  };
};

const sections = ["Friends", "Requests", "Add friend"] as const;

export function DashboardFriendsList() {
  const [isOpen, setIsOpen] = useState(false);
  const [section, setSection] = useState<(typeof sections)[number]>("Friends");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");
  const [requests, setRequests] = useState<Friend[]>([]);
  const [requestsLoading, setRequestsLoading] = useState(true);
  const [requestsError, setRequestsError] = useState("");
  const [busyRequestId, setBusyRequestId] = useState<number | null>(null);
  const [requestActionError, setRequestActionError] = useState("");
  const [friendsRevision, setFriendsRevision] = useState(0);
  const [requestsRevision, setRequestsRevision] = useState(0);
  const [username, setUsername] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [sendError, setSendError] = useState("");
  const [sendSuccess, setSendSuccess] = useState("");
  const [profileUsername, setProfileUsername] = useState<string | null>(null);
  const [friendToRemove, setFriendToRemove] = useState<Friend | null>(null);
  const [isRemoving, setIsRemoving] = useState(false);
  const [removeError, setRemoveError] = useState("");

  async function removeFriend() {
    if (!friendToRemove || isRemoving) return;

    const { id } = friendToRemove;
    setIsRemoving(true);
    setRemoveError("");

    try {
      const response = await fetch(`/api/friends/${id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (!response.ok) {
        setRemoveError(await readApiErrorMessage(response, "Could not remove friend."));
        return;
      }

      setFriends((current) => current.filter((friend) => friend.id !== id));
      setFriendsRevision((revision) => revision + 1);
      setFriendToRemove(null);
    } catch {
      setRemoveError("Could not remove friend.");
    } finally {
      setIsRemoving(false);
    }
  }

  function closeRemovePopup() {
    if (!isRemoving) setFriendToRemove(null);
  }

  async function sendFriendRequest(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (isSending) return;

    const targetUsername = username.trim();
    setSendError("");
    setSendSuccess("");

    if (!/^[a-zA-Z0-9_]{3,20}$/.test(targetUsername)) {
      setSendError("Enter 3–20 letters, numbers, or underscores.");
      return;
    }

    setIsSending(true);

    try {
      const response = await fetch("/api/friends/requests", {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username: targetUsername }),
      });

      if (!response.ok) {
        throw new Error(
          await readApiErrorMessage(
            response,
            `Could not send the request (${response.status}).`,
          ),
        );
      }

      setUsername("");
      setSendSuccess(`Friend request sent to ${targetUsername}.`);
    } catch (error) {
      setSendError(
        error instanceof Error ? error.message : "Could not send the request.",
      );
    } finally {
      setIsSending(false);
    }
  }

  async function respondToRequest(id: number, action: "accept" | "decline") {
    if (busyRequestId !== null) return;

    setBusyRequestId(id);
    setRequestActionError("");

    const accepting = action === "accept";
    const url = accepting
      ? `/api/friends/requests/${id}/accept`
      : `/api/friends/${id}`;

    try {
      const response = await fetch(url, {
        method: accepting ? "POST" : "DELETE",
        credentials: "include",
      });

      if (!response.ok) {
        throw new Error(`Could not ${action} request (${response.status}).`);
      }

      setRequests((current) => current.filter((request) => request.id !== id));
      setRequestsRevision((revision) => revision + 1);
      if (accepting) setFriendsRevision((revision) => revision + 1);
    } catch (error) {
      setRequestActionError(
        error instanceof Error
          ? error.message
          : "Could not update the request.",
      );
    } finally {
      setBusyRequestId(null);
    }
  }

  useEffect(() => {
    if (!isOpen) return;

    const socket = getSocket();

    function refreshLists() {
      setRequestsRevision((revision) => revision + 1);
      setFriendsRevision((revision) => revision + 1);
    }

    function onNotification({ type }: { type: string }) {
      if (type === "friend_request") {
        setRequestsRevision((revision) => revision + 1);
      } else if (type === "friend_accepted") {
        setFriendsRevision((revision) => revision + 1);
      }
    }

    socket.on("notification:new", onNotification);
    socket.on("connect", refreshLists);
    const refreshTimer = window.setInterval(refreshLists, 5_000);

    return () => {
      window.clearInterval(refreshTimer);
      socket.off("connect", refreshLists);
      socket.off("notification:new", onNotification);
    };
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;

    const controller = new AbortController();

    async function loadRequests() {
      try {
        const response = await fetch(
          "/api/friends/requests?direction=incoming",
          {
            credentials: "include",
            cache: "no-store",
            signal: controller.signal,
          },
        );

        if (!response.ok) {
          throw new Error(`Could not load requests (${response.status}).`);
        }

        const data: Friend[] = await response.json();
        if (!controller.signal.aborted) {
          setRequests(data);
          setRequestsError("");
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setRequestsError(
          error instanceof Error ? error.message : "Could not load requests.",
        );
      } finally {
        if (!controller.signal.aborted) setRequestsLoading(false);
      }
    }

    void loadRequests();
    return () => controller.abort();
  }, [isOpen, requestsRevision]);

  useEffect(() => {
    if (!isOpen) return;

    const controller = new AbortController();

    async function loadFriends() {
      try {
        const response = await fetch("/api/friends", {
          credentials: "include",
          cache: "no-store",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Could not load friends (${response.status}).`);
        }

        const data: Friend[] = await response.json();
        if (!controller.signal.aborted) {
          setFriends(data);
          setError("");
        }
      } catch (error) {
        if (controller.signal.aborted) return;
        setError(
          error instanceof Error ? error.message : "Could not load friends.",
        );
      } finally {
        if (!controller.signal.aborted) setIsLoading(false);
      }
    }

    void loadFriends();
    return () => controller.abort();
  }, [isOpen, friendsRevision]);

  return (
    <>
      <UpwardPopover
        onOpenChange={(open) => {
          if (open) {
            setRequestsLoading(true);
            setRequestsError("");
            setIsLoading(true);
            setError("");
          }
          setIsOpen(open);
        }}
        className="fixed inset-x-gutter bottom-gutter z-30 ml-auto w-auto max-w-sm"
        trigger={
          <span className="flex items-center gap-2">
            <Users aria-hidden="true" className="size-4" />
            Friends
            {requests.length > 0 && (
              <span
                aria-label={`${requests.length} incoming friend requests`}
                className="rounded-ui border border-accent/40 bg-accent/10 px-1.5 text-xs text-accent"
              >
                {requests.length}
              </span>
            )}
          </span>
        }
      >
        <div
          role="group"
          aria-label="Friends sections"
          className="mb-3 flex flex-wrap gap-1 border-b border-border pb-3"
        >
          {sections.map((name) => (
            <Button
              key={name}
              size="sm"
              variant={section === name ? "solid" : "ghost"}
              aria-pressed={section === name}
              onClick={() => setSection(name)}
              className="flex-1 whitespace-nowrap px-2"
            >
              {name}
            </Button>
          ))}
        </div>

        {section === "Friends" && (
          <>
            {isLoading && (
              <div className="flex items-center gap-2 py-2 text-sm text-muted-foreground">
                <Spinner size="sm" label="Loading friends" />
                <span aria-hidden="true">Loading friends…</span>
              </div>
            )}
            {error && <p role="alert">{error}</p>}
            {!isLoading && !error && friends.length === 0 && (
              <p className="text-sm text-muted-foreground">No friends yet.</p>
            )}
            <ul className="divide-y divide-border">
              {friends.map(({ id, user }) => {
                const name = user.username || "Player";

                return (
                  <li key={id} className="flex items-center gap-2 py-2">
                    <Avatar
                      src={user.image}
                      fallbackSrc={getIdenticonUrl(user.username, user.id)}
                      name={name}
                    />
                    <span className="min-w-0 flex-1 break-words text-sm font-semibold">
                      {name}
                    </span>
                    <Dropdown
                      portal
                      menuClassName="w-48"
                      trigger={
                        <button
                          aria-label={`Actions for ${name}`}
                          className="grid size-8 cursor-pointer place-items-center rounded-ui text-muted-foreground hover:bg-accent/10 hover:text-accent"
                        >
                          <Ellipsis aria-hidden="true" className="size-4" />
                        </button>
                      }
                      items={[
                        {
                          label: "Show profile",
                          icon: <UserRound className="size-4" />,
                          disabled: !user.username,
                          onClick: () => setProfileUsername(user.username),
                        },
                        {
                          label: "Remove friend",
                          icon: <UserRoundMinus className="size-4" />,
                          destructive: true,
                          onClick: () => {
                            setRemoveError("");
                            setFriendToRemove({ id, user });
                          },
                        },
                      ]}
                    />
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {section === "Requests" && (
          <>
            {requestsLoading && <p role="status">Loading requests…</p>}
            {requestsError && <p role="alert">{requestsError}</p>}
            {requestActionError && <p role="alert">{requestActionError}</p>}
            {!requestsLoading && !requestsError && requests.length === 0 && (
              <p className="text-sm text-muted-foreground">
                No incoming requests.
              </p>
            )}
            <ul className="divide-y divide-border">
              {requests.map(({ id, user }) => {
                const name = user.username || "Player";

                return (
                  <li key={id} className="flex flex-wrap items-center gap-2 py-2">
                    <Avatar
                      src={user.image}
                      fallbackSrc={getIdenticonUrl(user.username, user.id)}
                      name={name}
                    />
                    <span className="min-w-0 flex-1 break-words text-sm font-semibold">
                      {name}
                    </span>
                    <Button
                      size="sm"
                      variant="outline"
                      disabled={busyRequestId !== null}
                      onClick={() => void respondToRequest(id, "accept")}
                      aria-label={`Accept request from ${name}`}
                    >
                      <Check aria-hidden="true" className="size-4" />
                      Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={busyRequestId !== null}
                      onClick={() => void respondToRequest(id, "decline")}
                      aria-label={`Decline request from ${name}`}
                    >
                      <X aria-hidden="true" className="size-4" />
                      Decline
                    </Button>
                  </li>
                );
              })}
            </ul>
          </>
        )}

        {section === "Add friend" && (
          <form
            onSubmit={sendFriendRequest}
            className="flex flex-col items-start gap-inline"
          >
            <Input
              label="Username"
              placeholder="Enter a username"
              wrapperClassName="w-full"
              value={username}
              onChange={(event) => setUsername(event.target.value)}
              disabled={isSending}
            />

            <Button
              type="submit"
              size="sm"
              loading={isSending}
              disabled={!username.trim()}
            >
              <Send aria-hidden="true" className="size-4" />
              Send request
            </Button>

            {sendError && (
              <p role="alert" className="text-sm text-destructive">
                {sendError}
              </p>
            )}
            {sendSuccess && (
              <p role="status" className="text-sm text-success">
                {sendSuccess}
              </p>
            )}
          </form>
        )}
      </UpwardPopover>
      {profileUsername && (
        <PublicProfilePopup
          key={profileUsername}
          username={profileUsername}
          onClose={() => setProfileUsername(null)}
        />
      )}
      <Popup
        open={friendToRemove !== null}
        onClose={closeRemovePopup}
        label="Remove friend"
      >
        <Card variant="solid" className="flex flex-col gap-stack">
          <CardTitle>Remove friend?</CardTitle>
          <p className="break-words text-sm text-muted-foreground">
            Remove {friendToRemove?.user.username || "this player"} from your friends list?
          </p>
          {removeError && <p role="alert" className="text-sm text-destructive">{removeError}</p>}
          <div className="flex flex-wrap justify-end gap-inline">
            <Button variant="outline" disabled={isRemoving} onClick={closeRemovePopup}>
              Cancel
            </Button>
            <Button variant="danger" loading={isRemoving} onClick={() => void removeFriend()}>
              Remove friend
            </Button>
          </div>
        </Card>
      </Popup>
    </>
  );
}
