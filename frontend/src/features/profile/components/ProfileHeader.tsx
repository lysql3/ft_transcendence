import { Award, Shield } from "lucide-react";
import type { ReactNode } from "react";
import { Avatar } from "@/components/ui/Avatar";
import { Card, CardHeader } from "@/components/ui/Card";
import { cn } from "@/lib/cn";
import { numberFormat } from "../lib/format";

const cornerBase = "pointer-events-none absolute size-5 border-accent";

type AvatarCardProps = {
  name: string;
  avatarUrl?: string | null;
  fallbackAvatarUrl: string;
  level?: number;
};

function AvatarCard({ name, avatarUrl, fallbackAvatarUrl, level }: AvatarCardProps) {
  return (
    <div className="relative w-full max-w-xs p-2">
      <span
        aria-hidden="true"
        className={`${cornerBase} left-0 top-0 border-l-2 border-t-2`}
      />
      <span
        aria-hidden="true"
        className={`${cornerBase} bottom-0 right-0 border-b-2 border-r-2`}
      />

      <div className="relative rounded-ui border border-border bg-card/60 p-2 backdrop-blur-glass">
        <Avatar
          src={avatarUrl}
          fallbackSrc={fallbackAvatarUrl}
          name={name}
          className="aspect-square size-auto w-full border-0"
        />

        {level !== undefined && (
          <div className="absolute bottom-4 right-4 z-10 flex items-center gap-2 rounded-ui border border-accent bg-background/90 px-3 py-1.5 text-xs tracking-ui text-accent backdrop-blur-glass">
            <Shield aria-hidden="true" className="size-4" />
            <span>LVL {level}</span>
          </div>
        )}
      </div>
    </div>
  );
}

type PlayerIdentityCardProps = {
  name: string;
  email?: string;
  bio: string;
  online?: boolean;
  friendAction?: ReactNode;
};

function PlayerIdentityCard({ name, email, bio, online, friendAction }: PlayerIdentityCardProps) {
  return (
    <Card
      variant="flat"
      padding="none"
      className="flex min-w-0 flex-col justify-center gap-2"
    >
      {online !== undefined && (
        <p className={cn(
          "flex items-center gap-1.5 text-xs",
          online ? "text-success" : "text-muted-foreground",
        )}>
          <span aria-hidden="true" className="size-1.5 shrink-0 rounded-full bg-current" />
          {online ? "Online" : "Offline"}
        </p>
      )}
      <h1 className="break-words text-3xl font-extrabold uppercase leading-none tracking-ui text-foreground sm:text-5xl xl:text-6xl">
        {name}
      </h1>
      {friendAction}
      {email && (
        <p className="break-all text-sm text-muted-foreground lg:text-base">
          {email}
        </p>
      )}
      <p className="text-sm text-muted-foreground lg:text-base">{bio}</p>
    </Card>
  );
}

function RankCard({ elo, rank }: { elo?: number; rank?: number }) {

  return (
    <Card
      variant="flat"
      padding="none"
      className="flex min-h-32 min-w-0 flex-wrap items-center justify-center gap-gutter text-center"
    >
      <div className="flex flex-col items-center gap-2">
        <h2 className="text-lg font-medium uppercase tracking-ui text-muted-foreground">
          Elo
        </h2>
        <p className="text-3xl font-medium leading-none tracking-ui text-accent tabular-nums sm:text-4xl">
          {elo === undefined ? "—" : numberFormat.format(elo)}
        </p>
      </div>
      {rank !== undefined && (
        <div className="flex flex-col items-center gap-2">
          <h2 className="text-lg font-medium uppercase tracking-ui text-muted-foreground">
            Global rank
          </h2>
          <div className="flex items-center gap-2">
            <p className="text-3xl font-medium leading-none tracking-ui text-accent tabular-nums sm:text-4xl">
              #{numberFormat.format(Math.max(1, Math.floor(rank)))}
            </p>
            <Award aria-hidden="true" className="size-8 text-accent" />
          </div>
        </div>
      )}
    </Card>
  );
}

type ProfileHeaderProps = AvatarCardProps & PlayerIdentityCardProps & {
  elo?: number;
  rank?: number;
};

export function ProfileHeader({
  name,
  avatarUrl,
  fallbackAvatarUrl,
  level,
  email,
  bio,
  online,
  friendAction,
  elo,
  rank,
}: ProfileHeaderProps) {
  return (
    <Card variant="flat" as="section">
      <CardHeader>
        <p className="text-xs tracking-ui text-muted-foreground">PLAYER PROFILE</p>
      </CardHeader>

      <div className="flex flex-col gap-stack lg:grid lg:grid-cols-3 lg:gap-gutter">
        <AvatarCard
          name={name}
          avatarUrl={avatarUrl}
          fallbackAvatarUrl={fallbackAvatarUrl}
          level={level}
        />
        <PlayerIdentityCard name={name} email={email} bio={bio} online={online} friendAction={friendAction} />
        <RankCard elo={elo} rank={rank} />
      </div>
    </Card>
  );
}
