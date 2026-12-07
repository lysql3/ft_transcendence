import { useEffect, useState } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card, CardTitle } from "@/components/ui/Card";
import { Popup } from "@/components/ui/Popup";
import { Spinner } from "@/components/ui/Spinner";
import { getIdenticonUrl } from "@/lib/identicon";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";

type PublicProfile = {
  id: string;
  name: string;
  username: string;
  image: string | null;
  profile: { bio: string | null; elo: number } | null;
};

export function PublicProfilePopup({
  username,
  onClose,
}: {
  username: string;
  onClose: () => void;
}) {
  const [user, setUser] = useState<PublicProfile>();
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();

    async function loadProfile() {
      try {
        const response = await fetch(`/api/users/${encodeURIComponent(username)}`, {
          credentials: "include",
          signal: controller.signal,
        });
        if (!response.ok) {
          throw new Error(await readApiErrorMessage(response, "Could not load profile."));
        }
        const profile: PublicProfile = await response.json();
        if (!controller.signal.aborted) setUser(profile);
      } catch (error) {
        if (!controller.signal.aborted) {
          setError(error instanceof Error ? error.message : "Could not load profile.");
        }
      }
    }

    void loadProfile();
    return () => controller.abort();
  }, [username]);

  return (
    <Popup open onClose={onClose} label={`Profile for ${username}`}>
      <Card variant="gradient" className="flex flex-col gap-stack">
        <div className="flex items-center gap-inline">
          <Avatar
            src={user?.image}
            fallbackSrc={getIdenticonUrl(username, user?.id)}
            name={username}
            className="size-12"
          />
          <div className="min-w-0 break-words">
            <CardTitle>{username}</CardTitle>
            {user?.name && user.name !== username && (
              <p className="text-sm text-muted-foreground">{user.name}</p>
            )}
          </div>
        </div>
        {!user && !error && <Spinner label="Loading profile" />}
        {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
        {user && (
          <div className="space-y-2 border-t border-border pt-3 text-sm">
            {user.profile?.elo != null && <p>Elo {user.profile.elo}</p>}
            <p className="whitespace-pre-wrap break-words text-muted-foreground">
              {user.profile?.bio?.trim() || "No bio yet."}
            </p>
          </div>
        )}
        <Button variant="outline" onClick={onClose} className="self-end">
          Close
        </Button>
      </Card>
    </Popup>
  );
}
