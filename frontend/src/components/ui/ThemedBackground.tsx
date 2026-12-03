import type { ReactNode } from "react";
import arenaBackground from "@/assets/images/arena-background.jpeg";
import { cn } from "@/lib/cn";

type ThemedBackgroundProps = {
  children: ReactNode;
  image?: string;
  className?: string;
};

export function ThemedBackground({
  children,
  image = arenaBackground,
  className,
}: ThemedBackgroundProps) {
  return (
    <div className={cn("relative isolate", className)}>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-background">
        <div
          className="absolute inset-0 bg-accent bg-cover bg-center bg-blend-luminosity opacity-25"
          style={{ backgroundImage: `url("${image}")` }}
        />
      </div>
      {children}
    </div>
  );
}
