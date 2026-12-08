import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Check, Ellipsis, UserRound, UserRoundMinus, Users, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Dropdown } from "@/components/ui/DropDown";
import { Popup } from "@/components/ui/Popup";
import { UpwardPopover } from "@/components/ui/UpwardPopover";
import { Spinner } from "@/components/ui/Spinner";
import { getIdenticonUrl } from "@/lib/identicon";
import { useFriends } from "../hooks/useFriends";
import { AddFriendForm } from "./AddFriendForm";

const sections = ["Friends", "Requests", "Add friend"] as const;

export function FriendsPopover() {
  const navigate = useNavigate();
  const [section, setSection] = useState<(typeof sections)[number]>("Friends");
  const {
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

  return (
    <>
      <UpwardPopover
        onOpenChange={changeOpen}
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
                          onClick: () => promptRemoval({ id, user }),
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
