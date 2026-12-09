import {
  ArrowLeft,
  Clock3,
  Code,
  Copy,
  Globe,
  Lock,
  Plus,
  Swords,
  UserPlus,
  Users,
} from "lucide-react";
import { Link, Navigate, useLocation } from "react-router-dom";
import { Avatar } from "@/components/ui/Avatar";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { ThemedBackground } from "@/components/ui/ThemedBackground";
import { authClient } from "@/features/auth/lib/authClient";
import { getIdenticonUrl } from "@/lib/identicon";
import type { RoomPreviewSettings } from "./RoomSettings";

const sampleFriends = ["bytefox", "stackpilot", "loopmint", "bitforge"];
const samplePlayers = [
  "nullbyte",
  "hexleaf",
  "codeflux",
  "bitshift",
  "stackwave",
  "arrayfox",
];

export default function RoomPage() {
  const { state } = useLocation();
  const { data: session } = authClient.useSession();
  const settings = state as (RoomPreviewSettings & { code?: string }) | null;
  if (!settings) return <Navigate to="/dashboard" replace />;

  const host = session?.user.username ?? "Player";
  const VisibilityIcon = settings.visibility === "public" ? Globe : Lock;
  const guests = samplePlayers.slice(0, settings.maxPlayers - 1);
  const playerCount = guests.length + 1;
  const openSlots = settings.maxPlayers - playerCount;

  return (
    <ThemedBackground pattern="dashboard">
      <main className="mx-auto flex w-full max-w-page flex-col gap-stack p-gutter pb-20">
        <Link
          to="/dashboard"
          className="inline-flex w-fit items-center gap-2 rounded-ui text-sm text-muted-foreground hover:text-accent"
        >
          <ArrowLeft aria-hidden="true" className="size-4" />
          Back to Arena
        </Link>

        <Card
          as="section"
          variant="gradient"
          padding="none"
          className="overflow-hidden"
        >
          <header className="flex flex-wrap items-center justify-between gap-gutter border-b border-border bg-linear-to-br from-accent/10 to-transparent p-gutter">
            <div className="flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-ui border border-accent/30 bg-accent/10 text-accent">
                <Swords aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h1 className="text-2xl font-bold uppercase tracking-ui">
                  Room Lobby
                </h1>
                <p className="text-xs text-muted-foreground">Room preview</p>
              </div>
            </div>

            <ul className="flex flex-wrap gap-2 text-xs">
              <li className="flex items-center gap-2 rounded-ui border border-border bg-background/60 px-3 py-2 capitalize">
                <VisibilityIcon
                  aria-hidden="true"
                  className="size-4 text-accent"
                />
                {settings.visibility}
              </li>
              <li className="flex items-center gap-2 rounded-ui border border-border bg-background/60 px-3 py-2">
                <Clock3 aria-hidden="true" className="size-4 text-accent" />
                {settings.timeLimit} min
              </li>
            </ul>
          </header>

          <div className="grid gap-gutter p-gutter md:grid-cols-[minmax(0,1fr)_minmax(0,16rem)]">
            <section aria-labelledby="room-players" className="min-w-0">
              <div className="mb-3 flex items-center justify-between gap-2">
                <h2
                  id="room-players"
                  className="flex items-center gap-2 text-sm font-bold uppercase tracking-ui"
                >
                  <Users aria-hidden="true" className="size-4 text-accent" />
                  Players
                </h2>
                <span className="text-xs text-muted-foreground tabular-nums">
                  {playerCount} / {settings.maxPlayers}
                </span>
              </div>
              <ul className="grid grid-cols-3 gap-3 sm:grid-cols-4">
                <li className="grid min-w-0 justify-items-center gap-2 rounded-ui border border-accent/30 bg-accent/5 p-2">
                  <Avatar
                    name={host}
                    src={session?.user.image}
                    fallbackSrc={getIdenticonUrl(host)}
                    className="size-11"
                  />
                  <p
                    className="max-w-full truncate text-xs font-semibold"
                    title={host}
                  >
                    {host}
                    <span className="sr-only"> (host)</span>
                  </p>
                </li>
                {guests.map((guest) => (
                  <li
                    key={guest}
                    className="grid min-w-0 justify-items-center gap-2 rounded-ui border border-border bg-background/50 p-2"
                  >
                    <Avatar
                      name={guest}
                      fallbackSrc={getIdenticonUrl(guest)}
                      className="size-11"
                    />
                    <p className="max-w-full truncate text-xs" title={guest}>
                      {guest}
                    </p>
                  </li>
                ))}
                {Array.from({ length: openSlots }, (_, index) => (
                  <li
                    key={index}
                    className="grid min-w-0 justify-items-center gap-2 rounded-ui border border-dashed border-border p-2 text-muted-foreground"
                  >
                    <span className="grid size-11 place-items-center">
                      <Plus aria-hidden="true" className="size-4" />
                    </span>
                    <span className="text-center text-xs">Open slot</span>
                  </li>
                ))}
              </ul>
            </section>

            <Card
              as="section"
              aria-labelledby="room-invites"
              variant="outline"
              padding="none"
              className="w-full max-w-64 min-w-0 self-start bg-background/50 p-3"
            >
              <h2
                id="room-invites"
                className="flex items-center gap-2 text-sm font-bold uppercase tracking-ui"
              >
                <UserPlus aria-hidden="true" className="size-4 text-accent" />
                Invite Friends
              </h2>
              <p className="mt-1 text-xs text-muted-foreground">
                Sample friends · Invites unavailable in preview
              </p>
              <ul className="mt-3 grid grid-cols-2 gap-2">
                {sampleFriends.map((friend) => (
                  <li
                    key={friend}
                    className="grid min-w-0 justify-items-center gap-1.5 rounded-ui border border-border bg-background/50 p-2"
                  >
                    <div className="relative">
                      <Avatar
                        name={friend}
                        fallbackSrc={getIdenticonUrl(friend)}
                        className="size-10"
                      />
                      <button
                        type="button"
                        disabled
                        aria-label={`Invite ${friend}`}
                        className="absolute -right-1 -bottom-1 grid size-5 cursor-not-allowed place-items-center rounded-ui border border-border bg-popover text-muted-foreground"
                      >
                        <Plus aria-hidden="true" className="size-3.5" />
                      </button>
                    </div>
                    <p className="max-w-full truncate text-xs" title={friend}>
                      {friend}
                    </p>
                  </li>
                ))}
              </ul>
            </Card>
          </div>
          <footer className="flex flex-wrap items-center justify-center gap-3 border-t border-border bg-background/50 p-gutter">
            {settings.code && (
              <Button
                variant="outline"
                aria-label={`Copy room code ${settings.code}`}
                onClick={() => {
                  void navigator.clipboard
                    .writeText(settings.code ?? "")
                    .catch((error) => {
                      console.error("Could not copy room code:", error);
                    });
                }}
              >
                <span className="normal-case">{settings.code}</span>
                <Copy aria-hidden="true" className="size-4" />
              </Button>
            )}

            <Button className="w-full sm:w-auto" disabled>
              <Code aria-hidden="true" className="size-4" />
              Start Coding
            </Button>
          </footer>
        </Card>
      </main>
    </ThemedBackground>
  );
}
