import { useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { Check, Ellipsis, UserRound, UserRoundMinus, Users, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/DropDown";
import { Popup } from "@/components/ui/Popup";
import { UpwardPopover } from "@/components/ui/UpwardPopover";
import { Spinner } from "@/components/ui/Spinner";
import { ChatIcon } from "@/features/chat/components/ChatIcon";
import { FriendChatPopover } from "@/features/chat/components/FriendChatPopover";
import { useUnreadChats } from "@/features/chat/hooks/useUnreadChats";
import { cn } from "@/lib/cn";
import { getIdenticonUrl } from "@/lib/identicon";
import { useFriends } from "../hooks/useFriends";
import { AddFriendForm } from "./AddFriendForm";

type ChatFriend = ReturnType<typeof useFriends>["friends"][number]["user"];

const sections = ["Friends", "Requests", "Add friend"] as const;

export function FriendsPopover() {
  const { pathname } = useLocation();
  const unreadChats = useUnreadChats();

  return <FriendsPanel key={pathname} {...unreadChats} />;
}

function FriendsPanel({ unreadSenders, setOpenFriend }: ReturnType<typeof useUnreadChats>) {
  const navigate = useNavigate();
  const [section, setSection] = useState<(typeof sections)[number]>("Friends");
  const [chatFriend, setChatFriend] = useState<ChatFriend | null>(null);
  const [chatOpen, setChatOpen] = useState(false);
  const friendsTriggerLabel = useRef<HTMLSpanElement>(null);
  const {
    isOpen,
    friends,
    isLoading,
    error,
    requests,
    requestsLoading,
    requestsError,
    busyRequestId,
    requestActionError,
    friendToRemove,
    isRemoving,
    removeError,
    changeOpen,
    promptRemoval,
    removeFriend,
    closeRemovePopup,
    respondToRequest,
  } = useFriends();

  const openFriendId = chatOpen ? chatFriend?.id ?? null : null;

  useEffect(() => {
    setOpenFriend(openFriendId);
    return () => setOpenFriend(null);
  }, [openFriendId, setOpenFriend]);

  function openChat(friend: ChatFriend) {
    setChatFriend(friend);
    setChatOpen(true);
    changeOpen(false);
  }

  return (
    <>
      <div className="fixed inset-x-gutter bottom-gutter pointer-events-none z-30 ml-auto flex w-auto max-w-sm items-end justify-end gap-2 sm:max-w-3xl">
        {chatFriend && (
          <FriendChatPopover
            key={chatFriend.id}
            friend={chatFriend}
            open={chatOpen}
            unread={unreadSenders.has(chatFriend.id)}
            onClose={() => {
              setChatFriend(null);
              setChatOpen(false);
              friendsTriggerLabel.current?.closest("button")?.focus();
            }}
            onOpenChange={(open) => {
              setChatOpen(open);
              if (open) changeOpen(false);
            }}
          />
        )}
        <UpwardPopover
          open={isOpen}
          onOpenChange={(open) => {
            changeOpen(open);
            if (open) setChatOpen(false);
          }}
          className="pointer-events-auto min-w-0 max-w-sm max-sm:static"
          trigger={
            <span ref={friendsTriggerLabel} className="flex items-center gap-2">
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
                {friends.map((friend) => {
                  const { id, user, online } = friend;
                  const name = user.username || "Player";
                  const unread = unreadSenders.has(user.id);

                  return (
                    <li key={id} className="flex items-center gap-2 py-2">
                      <Avatar
                        src={user.image}
                        fallbackSrc={getIdenticonUrl(user.username, user.id)}
                        name={name}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="break-words text-sm font-semibold">{name}</p>
                        <p className={cn(
                          "flex items-center gap-1.5 text-xs",
                          online ? "text-success" : "text-muted-foreground",
                        )}>
                          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
                          {online ? "Online" : "Offline"}
                        </p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="size-8 shrink-0 p-0"
                        aria-label={`Chat with ${name}${unread ? ", unread messages" : ""}`}
                        title="Chat"
                        onClick={() => openChat(user)}
                      >
                        <ChatIcon unread={unread} />
                      </Button>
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
                            onClick: () => {
                              if (user.username) {
                                void navigate(`/profile/${encodeURIComponent(user.username)}`);
                              }
                            },
                          },
                          {
                            label: "Remove friend",
                            icon: <UserRoundMinus className="size-4" />,
                            destructive: true,
                            onClick: () => promptRemoval(friend),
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

          <AddFriendForm visible={section === "Add friend"} />
        </UpwardPopover>
      </div>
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
