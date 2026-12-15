import { Card, CardHeader } from "@/components/ui/Card";
import { Spinner } from "@/components/ui/Spinner";
import { MatchResultCard } from "@/features/profile/components/MatchResultCard";
import { useProfileRequest } from "@/features/profile/hooks/useProfileData";
import type { ProfileMatch } from "@/features/profile/types/profile";

export function RecentResultCard({ userId }: { userId: string }) {
  const history = useProfileRequest<ProfileMatch[]>("/api/users/me/matches", userId);
  const lastMatch = history?.data?.[0];
  const header = (
    <CardHeader>
      <h2 className="text-2xl font-bold uppercase leading-tight tracking-ui text-foreground">
        Recent <span className="text-accent">result</span>
      </h2>
    </CardHeader>
  );

  if (lastMatch) {
    return <MatchResultCard match={lastMatch} userId={userId} header={header} />;
  }

  return (
    <Card as="section" variant="gradient" className="min-w-0">
      {header}
      {!history && <Spinner label="Loading last match" />}
      {history?.error && <p role="alert" className="text-sm text-destructive">{history.error}</p>}
      {history?.data && <p className="text-sm text-muted-foreground">No finished matches yet.</p>}
    </Card>
  );
}
