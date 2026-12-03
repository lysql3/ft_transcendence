import { Card } from "@/components/ui/Card";
import { UsernameField } from "@/features/settings/components/UsernameField";
import { authClient } from "../lib/authClient";

export default function ChooseUsernamePage() {
  const { refetch } = authClient.useSession();

  return (
    <main className="mx-auto w-full max-w-lg p-gutter">
      <Card as="section" className="space-y-4">
        <h1 className="text-2xl font-bold tracking-ui">Choose your username</h1>
        <p className="text-sm text-muted-foreground">
          Pick a unique username for your CodeArena profile.
        </p>
        <UsernameField username="" refreshSession={refetch} required />
      </Card>
    </main>
  );
}
