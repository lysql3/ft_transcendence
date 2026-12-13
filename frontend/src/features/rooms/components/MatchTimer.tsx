import { useEffect, useState } from "react";

export function MatchTimer({ endsAt }: { endsAt: number }) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 1_000);
    return () => window.clearInterval(timer);
  }, []);

  const remaining = Math.max(0, Math.ceil((endsAt - now) / 1_000));
  const minutes = Math.floor(remaining / 60);
  const seconds = String(remaining % 60).padStart(2, "0");

  return (
    <p className="rounded-ui border border-border bg-card px-control-x py-control-y text-sm tabular-nums text-accent">
      Time left {minutes}:{seconds}
    </p>
  );
}
