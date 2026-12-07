import { Check, Send, Users, X } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { UpwardPopover } from "@/components/ui/UpwardPopover";
import { useEffect, useState } from "react";
import { Spinner } from "@/components/ui/Spinner";

type Friend = {
  id: number;
  user: {
    username: string | null;
    image: string | null;
  };
};

const sections = ["Friends", "Requests", "Add friend"] as const;
const sampleRequests = ["bytefox", "nullshift"];

export function DashboardFriendsList() {
  const [section, setSection] = useState<(typeof sections)[number]>("Friends");
  const [friends, setFriends] = useState<Friend[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadFriends() {
      try {
        const response = await fetch("/api/friends", {
          credentials: "include",
          signal: controller.signal,
        });

        if (!response.ok) {
          throw new Error(`Could not load friends (${response.status}).`);
        }

        const data: Friend[] = await response.json();
        setFriends(data);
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
  }, []);

  return (
    <UpwardPopover
      className="fixed inset-x-gutter bottom-gutter z-30 ml-auto w-auto max-w-sm"
      trigger={
        <span className="flex items-center gap-2">
          <Users aria-hidden="true" className="size-4" />
          Friends
          <span
            aria-label={`${sampleRequests.length} sample requests`}
            className="rounded-ui border border-accent/40 bg-accent/10 px-1.5 text-xs text-accent"
          >
            {sampleRequests.length}
          </span>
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
                  <Avatar src={user.image} name={name} />
                  <span className="text-sm font-semibold">{name}</span>
                </li>
              );
            })}
          </ul>
        </>
      )}

      {section === "Requests" && (
        <>
          <p className="mb-2 text-xs text-muted-foreground">Sample requests</p>
          <ul className="divide-y divide-border">
            {sampleRequests.map((name) => (
              <li key={name} className="flex flex-wrap items-center gap-2 py-2">
                <Avatar name={name} />
                <span className="min-w-0 flex-1 break-words text-sm font-semibold">{name}</span>
                <Button size="sm" variant="outline" disabled aria-label={`Accept request from ${name}`}>
                  <Check aria-hidden="true" className="size-4" />
                  Accept
                </Button>
                <Button size="sm" variant="ghost" disabled aria-label={`Decline request from ${name}`}>
                  <X aria-hidden="true" className="size-4" />
                  Decline
                </Button>
              </li>
            ))}
          </ul>
        </>
      )}

      {section === "Add friend" && (
        <div className="flex flex-col items-start gap-inline">
          <Input label="Username" placeholder="Enter a username" wrapperClassName="w-full" />
          <Button size="sm" disabled>
            <Send aria-hidden="true" className="size-4" />
            Send request
          </Button>
        </div>
      )}
    </UpwardPopover>
  );
}
