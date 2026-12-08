import { useState } from "react";
import type { SubmitEvent } from "react";
import { Link } from "react-router-dom";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { useTwoFactor } from "../hooks/useTwoFactor";

export function TwoFactorForm() {
  const [code, setCode] = useState("");
  const { sendCode, verifyCode, pending, secondsLeft, hasSentCode, status, error } =
    useTwoFactor();

  function handleVerify(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    void verifyCode(code);
  }

  async function handleResend() {
    if (await sendCode()) setCode("");
  }

  return (
    <form className="flex flex-col gap-4" onSubmit={handleVerify}>
      <Input
        name="code"
        label="Sign-in code"
        inputMode="numeric"
        autoComplete="one-time-code"
        placeholder="000000"
        className="py-3 text-center text-2xl tracking-[0.35em] tabular-nums"
        value={code}
        onChange={(event) =>
          setCode(event.target.value.replace(/\D/g, "").slice(0, 6))
        }
      />

      <Button
        type="submit"
        size="lg"
        loading={pending === "verify"}
        disabled={pending !== null || code.length !== 6}
      >
        Verify code
      </Button>

      {status && (
        <p role="status" className="text-center text-xs text-success">
          {status}
        </p>
      )}
      {error && (
        <p role="alert" className="rounded-ui border border-destructive/40 p-3 text-sm text-destructive">
          {error}
        </p>
      )}

      <div className="flex flex-col items-center gap-2 border-t border-border pt-4">
        <Button
          variant="ghost"
          loading={pending === "send"}
          disabled={pending !== null || secondsLeft > 0}
          onClick={() => void handleResend()}
          className="w-full tabular-nums"
        >
          {secondsLeft > 0
            ? `Resend code in ${secondsLeft}s`
            : hasSentCode
              ? "Resend code"
              : "Send code"}
        </Button>
        <Link to="/login" replace className="text-xs text-muted-foreground underline underline-offset-4 hover:text-accent">
          Back to login
        </Link>
      </div>
    </form>
  );
}
