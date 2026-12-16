import { Mail } from "lucide-react";
import { Card, CardContent, CardHeader } from "@/components/ui/Card";
import { MatrixRain } from "@/components/ui/MatrixRain";
import { TwoFactorForm } from "../components/TwoFactorForm";

export default function TwoFactorPage() {
  return (
    <main className="flex flex-1 items-center justify-center px-gutter py-8">
      <MatrixRain />
      <Card variant="solid" padding="lg" corners className="w-full max-w-md">
        <CardHeader className="mb-6 flex flex-col items-center gap-3 text-center">
          <div className="grid size-12 place-items-center rounded-ui border border-accent/40 bg-accent/10 text-accent">
            <Mail aria-hidden="true" className="size-6" />
          </div>
          <h1 className="text-2xl font-bold uppercase tracking-tight text-foreground">
            Check your email
          </h1>
          <p className="text-sm leading-relaxed text-muted-foreground">
            Enter the six-digit sign-in code from your email.
          </p>
        </CardHeader>
        <CardContent>
          <TwoFactorForm />
        </CardContent>
      </Card>
    </main>
  );
}
