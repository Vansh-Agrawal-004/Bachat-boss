"use client";
import { JudgeLoginPanel } from "./judge-login-panel";
import Link from "next/link";
import { useRef, useState, useSyncExternalStore } from "react";
import { api, ApiError } from "./api";
import {
  cooldownSnapshot,
  formatCountdown,
  serverCooldown,
  storeSignInCooldown,
  subscribeCooldown,
} from "./sign-in-cooldown";
export function LoginPanel({
  onStart,
  onSignedIn,
  judgeLoginEnabled = false,
}: {
  onStart: () => void;
  onSignedIn: () => Promise<void>;
  judgeLoginEnabled?: boolean;
}) {
  const [email, setEmail] = useState(""),
    [sent, setSent] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const inFlight = useRef(false);
  const seconds = useSyncExternalStore(
    subscribeCooldown,
    cooldownSnapshot,
    serverCooldown,
  );
  async function submit() {
    if (inFlight.current || cooldownSnapshot() > 0) return;
    inFlight.current = true;
    setBusy(true);
    setError("");
    setSent(false);
    onStart();
    try {
      const result = await api<{ sent: boolean; retryAfterSeconds: number }>(
        "auth/login",
        "POST",
        { email },
      );
      setSent(result.sent);
      storeSignInCooldown(result.retryAfterSeconds);
    } catch (e) {
      setError(
        e instanceof Error ? e.message : "Could not request a sign-in link.",
      );
      if (e instanceof ApiError && e.retryAfterSeconds !== null)
        storeSignInCooldown(e.retryAfterSeconds);
    } finally {
      inFlight.current = false;
      setBusy(false);
    }
  }
  return (
    <section className="login panel">
      <span className="eyebrow">YOUR PRIVATE MONEY SPACE</span>
      <h1>Welcome to Bachat Boss.</h1>
      <p>Turn everyday spending into small saving quests.</p>
      <Link href="/demo" className="primary">
        Try the sample playground
      </Link>
      <p>
        No sign-in needed. Synthetic data, browser-only progress and built-in
        coach guidance. Sign in below for private CSV imports and live Sarvam.
      </p>
      {judgeLoginEnabled && (
        <JudgeLoginPanel onSignedIn={onSignedIn} onStart={onStart} />
      )}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void submit();
        }}
      >
        <label>
          Email address
          <input
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            disabled={busy}
          />
        </label>
        <button className="primary" disabled={busy || seconds > 0}>
          {busy
            ? "Requesting link…"
            : seconds > 0
              ? `Request another link in ${formatCountdown(seconds)}`
              : sent
                ? "Send another sign-in link"
                : "Send sign-in link"}
        </button>
      </form>
      {error && (
        <p className="error-text" role="alert">
          {error}
        </p>
      )}
      {sent && (
        <p className="positive" role="status">
          A sign-in link was sent. Use only the newest email.
        </p>
      )}
      {seconds > 0 && (
        <p className="micro-copy">
          Resending is paused. Refreshing does not shorten the wait, and no
          email will be sent automatically.
        </p>
      )}
      <p className="micro-copy">
        Open the link once in this browser. If your email opens another browser,
        copy the unopened link address into this tab instead.
      </p>
    </section>
  );
}
