import { useRef, useState } from "react";
import { createAuthClient } from "better-auth/client";
import { Button } from "@/components/ui/Button";

const authClient = createAuthClient();

type GitHubSignInButtonProps = {
  label: string;
  disabled?: boolean;
  onStart: () => void;
  onError: (message: string) => void;
  onLoadingChange: (loading: boolean) => void;
};

export function GitHubSignInButton({
  label,
  disabled = false,
  onStart,
  onError,
  onLoadingChange,
}: GitHubSignInButtonProps) {
  const [loading, setLoading] = useState(false);
  const pending = useRef(false);

  async function signIn() {
    if (pending.current || disabled) return;
    pending.current = true;
    setLoading(true);
    onLoadingChange(true);
    onStart();
    try {
      const { error } = await authClient.signIn.social({
        provider: "github",
        callbackURL: `${window.location.origin}/dashboard`,
      });
      if (error)
        onError(
          error.message || "Unable to sign in with GitHub. Please try again.",
        );
    } catch {
      onError("Unable to connect to GitHub sign-in. Please try again.");
    } finally {
      pending.current = false;
      setLoading(false);
      onLoadingChange(false);
    }
  }

  return (
    <Button
      type="button"
      variant="solid"
      size="lg"
      className="mt-2 w-full"
      onClick={signIn}
      loading={loading}
      disabled={disabled}
    >
      <svg
        aria-hidden="true"
        className="size-4 shrink-0"
        viewBox="0 0 24 24"
        fill="currentColor"
      >
        <path d="M12 0C5.37 0 0 5.37 0 12c0 5.3 3.44 9.8 8.21 11.39.6.11.82-.26.82-.58 0-.29-.01-1.04-.02-2.04-3.34.73-4.04-1.61-4.04-1.61-.55-1.39-1.33-1.76-1.33-1.76-1.09-.74.08-.73.08-.73 1.2.08 1.84 1.23 1.84 1.23 1.07 1.83 2.81 1.3 3.49.99.11-.77.42-1.3.76-1.6-2.66-.3-5.46-1.33-5.46-5.93 0-1.31.47-2.38 1.23-3.22-.12-.3-.53-1.52.12-3.17 0 0 1.01-.32 3.3 1.23a11.51 11.51 0 0 1 6 0c2.29-1.55 3.3-1.23 3.3-1.23.65 1.65.24 2.87.12 3.17.76.84 1.23 1.91 1.23 3.22 0 4.61-2.81 5.62-5.48 5.92.43.37.81 1.1.81 2.22 0 1.6-.01 2.89-.01 3.29 0 .32.22.69.83.57A12 12 0 0 0 24 12c0-6.63-5.37-12-12-12Z" />
      </svg>
      {label}
    </Button>
  );
}
