import { Button } from "@/components/ui/Button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
} from "@/components/ui/Card";
import { Input } from "@/components/ui/Input";

export function ArenaMatchCard() {
  return (
    <Card as="section" variant="gradient" className="@container min-w-0">
      <CardHeader>
        <h2 className="text-2xl font-bold uppercase leading-tight tracking-ui text-foreground">
          The <span className="text-accent">Arena</span>
        </h2>
        <CardDescription>
          Find an opponent in a public room or play a friend using a room code.
        </CardDescription>
      </CardHeader>

      <CardContent className="flex flex-col gap-gutter">
        <div className="flex min-w-0 flex-col items-start gap-inline">
          <h3 className="text-xs font-semibold uppercase tracking-ui text-muted-foreground">
            Public rooms
          </h3>
          <div className="grid w-full gap-2 @sm:flex @sm:flex-wrap">
            <Button>Create public room</Button>
            <Button variant="outline">Join random room</Button>
          </div>
        </div>

        <div className="flex min-w-0 flex-col items-start gap-inline border-t border-border pt-gutter">
          <h3 className="text-xs font-semibold uppercase tracking-ui text-muted-foreground">
            Private rooms
          </h3>
          <Button>Create private room</Button>
          <div className="grid w-full gap-2 @sm:grid-cols-[minmax(0,1fr)_auto] @sm:items-end">
            <Input
              label="Room code"
              placeholder="Enter room code"
              autoComplete="off"
            />
            <Button variant="outline">Join room</Button>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
