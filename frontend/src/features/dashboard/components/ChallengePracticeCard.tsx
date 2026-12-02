import { ArrowRight } from "lucide-react";
import { Link } from "react-router-dom";
import { Card, CardDescription, CardHeader } from "@/components/ui/Card";

export function ChallengePracticeCard() {
  return (
    <Card as="section" variant="gradient" className="min-w-0">
      <CardHeader>
        <h2 className="text-2xl font-bold uppercase leading-tight tracking-ui text-foreground">
          Sharpen your <span className="text-accent">skills</span>
        </h2>
        <CardDescription>
          Solve coding challenges at your own pace and practice new techniques.
        </CardDescription>
      </CardHeader>

      <div className="mb-stack grid grid-cols-[auto_minmax(0,1fr)] overflow-hidden rounded-ui border border-border bg-background/60 py-2 font-mono text-sm leading-6">
        <div
          aria-hidden="true"
          className="select-none border-r border-border px-3 text-right text-muted-foreground tabular-nums"
        >
          <div>1</div>
          <div>2</div>
          <div>3</div>
        </div>
        <pre aria-label="Python example" className="overflow-x-auto px-3 text-foreground">
          <code>
            <span className="font-semibold text-accent">def</span>
            {" add(a, b):\n    "}
            <span className="font-semibold text-accent">return</span>
            {" a + b"}
          </code>
        </pre>
      </div>

      <Link
        to="/challenges"
        className="inline-flex items-center gap-2 text-sm font-semibold uppercase tracking-ui text-accent hover:underline"
      >
        Browse other challenges
        <ArrowRight aria-hidden="true" className="size-4 shrink-0" />
      </Link>
    </Card>
  );
}
