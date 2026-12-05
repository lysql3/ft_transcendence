import type { ReactNode } from "react";
import { cn } from "@/lib/cn";
import { PagePattern, type PagePatternName } from "@/styles/backgrounds/PagePattern";

type ThemedBackgroundProps = {
  children: ReactNode;
  pattern: PagePatternName;
  className?: string;
};

export function ThemedBackground({
  children,
  pattern,
  className,
}: ThemedBackgroundProps) {
  return (
    <div className={cn("relative isolate", className)}>
      <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 bg-background">
        <PagePattern pattern={pattern} />
      </div>
      {children}
    </div>
  );
}
