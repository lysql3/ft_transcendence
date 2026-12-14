import { useRef, useState } from "react";
import { Pen } from "lucide-react";
import { Avatar } from "@/components/ui/Avatar";

type AvatarUploadFieldProps = {
  name: string;
  photo: string;
  refreshSession: () => Promise<unknown>;
};

export function AvatarUploadField({
  name,
  photo,
  refreshSession,
}: AvatarUploadFieldProps) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");

  async function uploadAvatar(file: File) {
    if (uploading) return;

    setUploading(true);
    setError("");
    setStatus("");

    const body = new FormData();
    body.append("avatar", file);

    try {
      const response = await fetch("/api/users/me/avatar", {
        method: "POST",
        credentials: "include",
        body,
      });

      if (response.status === 404 || response.status === 405) {
        setError("Avatar uploads are currently unavailable.");
        return;
      }

      if (!response.ok) {
        setError("Could not upload your avatar. Try again.");
        return;
      }

      try {
        await refreshSession();
        setStatus("Avatar uploaded.");
      } catch {
        setStatus("Avatar uploaded. Refresh the page to see it.");
      }
    } catch {
      setError("Could not upload your avatar. Try again.");
    } finally {
      setUploading(false);
    }
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        type="button"
        aria-label="Change profile photo"
        aria-disabled={uploading}
        className="group relative cursor-pointer rounded-ui aria-disabled:cursor-wait"
        onClick={() => {
          if (!uploading) inputRef.current?.click();
        }}
      >
        <Avatar src={photo} name={name} className="account-avatar" />
        <span
          aria-hidden="true"
          className="absolute inset-0 grid place-items-center rounded-ui bg-background/70 text-accent transition-opacity duration-(--duration) ease-ui pointer-fine:opacity-0 pointer-fine:group-hover:opacity-100 pointer-fine:group-focus-visible:opacity-100"
        >
          <Pen className="size-6" />
        </span>
      </button>
      <input
        ref={inputRef}
        type="file"
        accept="image/*"
        hidden
        onChange={(event) => {
          const file = event.currentTarget.files?.[0];
          event.currentTarget.value = "";
          if (file) void uploadAvatar(file);
        }}
      />
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
      {(uploading || status) && (
        <p role="status" className="text-sm text-muted-foreground">
          {uploading ? "Uploading avatar…" : status}
        </p>
      )}
    </div>
  );
}
