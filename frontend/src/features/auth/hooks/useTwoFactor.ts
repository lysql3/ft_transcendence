import { useCallback, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { readApiErrorMessage } from "@/lib/readApiErrorMessage";
import { authClient } from "../lib/authClient";

const RESEND_DELAY_SECONDS = 60;

function postOtpRequest(
  action: "send-otp" | "verify-otp",
  body: { code: string } | Record<string, never> = {},
) {
  return fetch(`/api/auth/two-factor/${action}`, {
    method: "POST",
    credentials: "include",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
}

export function useTwoFactor() {
  const navigate = useNavigate();
  const { refetch } = authClient.useSession();
  const [resendAt, setResendAt] = useState(0);
  const [secondsLeft, setSecondsLeft] = useState(0);
  const [pending, setPending] = useState<"send" | "verify" | null>(null);
  const [error, setError] = useState("");
  const [status, setStatus] = useState("");
  const [hasSentCode, setHasSentCode] = useState(false);
  const initialSendStarted = useRef(false);
  const requestInProgress = useRef(false);

  useEffect(() => {
    if (!resendAt) return;

    const timer = window.setInterval(() => {
      const remaining = Math.max(0, Math.ceil((resendAt - Date.now()) / 1000));
      setSecondsLeft(remaining);

      if (remaining === 0) {
        window.clearInterval(timer);
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [resendAt]);

  const sendCode = useCallback(async () => {
    if (requestInProgress.current || Date.now() < resendAt) return;

    requestInProgress.current = true;
    setPending("send");
    setError("");
    setStatus("");

    try {
      const response = await postOtpRequest("send-otp");

      if (response.ok || response.status === 429 || response.status === 503) {
        const retryAfter = Number(response.headers.get("Retry-After"));
        const delay = Number.isFinite(retryAfter)
          ? Math.max(RESEND_DELAY_SECONDS, retryAfter)
          : RESEND_DELAY_SECONDS;

        setResendAt(Date.now() + delay * 1000);
        setSecondsLeft(delay);
      }

      if (!response.ok) {
        setError(
          await readApiErrorMessage(
            response,
            "Unable to send the sign-in code.",
          ),
        );
        return;
      }

      setHasSentCode(true);
      setStatus("Sign-in code sent. Check your email.");
      return true;
    } catch {
      setError("Unable to connect. Try requesting the code again.");
    } finally {
      requestInProgress.current = false;
      setPending(null);
    }
  }, [resendAt]);

  useEffect(() => {
    if (initialSendStarted.current) return;

    initialSendStarted.current = true;
    void sendCode();
  }, [sendCode]);

  async function verifyCode(code: string) {
    if (requestInProgress.current || !/^\d{6}$/.test(code)) return;

    requestInProgress.current = true;

    setPending("verify");
    setError("");
    setStatus("");

    try {
      const response = await postOtpRequest("verify-otp", { code });

      if (!response.ok) {
        setError(
          await readApiErrorMessage(
            response,
            "Unable to verify the sign-in code.",
          ),
        );
        return;
      }

      await refetch();
      navigate("/dashboard", { replace: true });
    } catch {
      setError("Unable to complete sign-in. Please try again.");
    } finally {
      requestInProgress.current = false;
      setPending(null);
    }
  }

  return { sendCode, verifyCode, pending, secondsLeft, hasSentCode, status, error };
}
