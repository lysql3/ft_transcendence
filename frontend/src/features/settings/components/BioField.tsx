import { useEffect, useId, useState, type SubmitEvent } from "react";
import { Pen, X } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";

const profileUrl = "/api/users/me/profile";
type BioProfile = { userId: string; bio: string | null };

function BioForm({ initialBio }: { initialBio: string | null }) {
  const bioId = useId();
  const [bio, setBio] = useState(initialBio ?? "");
  const [draft, setDraft] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);

  async function saveBio(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    if (draft === null || saving) return;

    setSaving(true);
    setError("");
    setSaved(false);

    try {
      const response = await fetch(profileUrl, {
        method: "PATCH",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ bio: draft.trim() }),
      });

      if (!response.ok) {
        setError(
          await readApiErrorMessage(response, "Could not save your bio. Try again."),
        );
        return;
      }

      const updatedProfile: { bio: string | null } = await response.json();
      setBio(updatedProfile.bio ?? "");
      setDraft(null);
      setSaved(true);
    } catch {
      setError("Could not save your bio. Try again.");
    } finally {
      setSaving(false);
    }
  }

  if (draft === null) {
    return (
      <div className="account-field">
        <div>
          <p className="account-field-label">Bio</p>
          <p className="account-field-value whitespace-pre-wrap">
            {bio || "No bio yet."}
          </p>
          {saved && (
            <p role="status" className="text-sm text-success">
              Bio saved.
            </p>
          )}
        </div>
        <Button
          variant="ghost"
          size="sm"
          className="account-edit-button"
          aria-label="Edit bio"
          onClick={() => {
            setError("");
            setSaved(false);
            setDraft(bio);
          }}
        >
          <Pen size={16} aria-hidden="true" />
        </Button>
      </div>
    );
  }

  return (
    <form className="account-field account-field-form" onSubmit={saveBio}>
      <div className="account-field-input">
        <label htmlFor={bioId} className="account-field-label">
          Bio
        </label>
        <textarea
          id={bioId}
          aria-describedby={error ? `${bioId}-error` : undefined}
          className="w-full rounded-ui border border-input bg-background p-2 text-sm text-foreground"
          value={draft}
          maxLength={280}
          rows={3}
          disabled={saving}
          onChange={(event) => {
            setDraft(event.currentTarget.value);
            setError("");
          }}
        />
        {error && (
          <p
            id={`${bioId}-error`}
            role="alert"
            className="text-sm text-destructive"
          >
            {error}
          </p>
        )}
      </div>

      <Button
        variant="ghost"
        size="sm"
        className="account-edit-button"
        aria-label="Cancel editing bio"
        disabled={saving}
        onClick={() => setDraft(null)}
      >
        <X size={16} aria-hidden="true" />
      </Button>
      <Button type="submit" size="sm" loading={saving}>
        Save
      </Button>
    </form>
  );
}

export function BioField({ userId }: { userId: string }) {
  const [profile, setProfile] = useState<BioProfile | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const controller = new AbortController();

    async function loadBio() {
      try {
        const response = await fetch(profileUrl, {
          credentials: "include",
          signal: controller.signal,
        });
        if (!response.ok) throw new Error("Could not load bio");

        const data: BioProfile = await response.json();
        if (data.userId !== userId) throw new Error("Profile account changed");
        if (!controller.signal.aborted) setProfile(data);
      } catch {
        if (!controller.signal.aborted) setLoadFailed(true);
      }
    }

    void loadBio();
    return () => controller.abort();
  }, [userId, attempt]);

  if (profile?.userId === userId) return <BioForm initialBio={profile.bio} />;

  return (
    <div className="account-field">
      <div>
        <p className="account-field-label">Bio</p>
        {loadFailed ? (
          <p role="alert" className="text-sm text-destructive">
            Could not load your bio.
          </p>
        ) : (
          <p role="status" className="text-sm text-muted-foreground">
            Loading bio…
          </p>
        )}
      </div>
      {loadFailed && (
        <Button
          size="sm"
          variant="outline"
          onClick={() => {
            setLoadFailed(false);
            setAttempt((current) => current + 1);
          }}
        >
          Retry
        </Button>
      )}
    </div>
  );
}
