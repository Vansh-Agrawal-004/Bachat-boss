"use client";

import { useEffect, useRef, useState } from "react";
import { api, ApiError } from "./api";
import { formatCountdown } from "./sign-in-cooldown";

export function JudgeLoginPanel({
  onSignedIn,
  onStart,
}: {
  onSignedIn: () => Promise<void>;
  onStart: () => void;
}) {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [retryAt, setRetryAt] = useState(0);
  const [seconds, setSeconds] = useState(0);
  const inFlight = useRef(false);
  useEffect(() => {
    const update = () =>
      setSeconds(Math.max(0, Math.ceil((retryAt - Date.now()) / 1000)));
    update();
    const timer = window.setInterval(update, 1000);
    return () => window.clearInterval(timer);
  }, [retryAt]);
  return (
    <details className="judge-login">
      <summary>Judge sign-in</summary>
      <p>
        Use the credentials provided with the submission. This shared account
        accepts synthetic sample data only.
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          if (inFlight.current || retryAt > Date.now()) return;
          inFlight.current = true;
          setBusy(true);
          setError("");
          onStart();
          void (async () => {
            try {
              await api("auth/judge", "POST", { email, password });
              setPassword("");
              await onSignedIn();
            } catch (failure) {
              setError(
                failure instanceof Error
                  ? failure.message
                  : "Judge sign-in failed.",
              );
              if (
                failure instanceof ApiError &&
                failure.retryAfterSeconds !== null
              )
                setRetryAt(
                  Date.now() +
                    Math.min(3600, Math.max(1, failure.retryAfterSeconds)) *
                      1000,
                );
            } finally {
              setPassword("");
              inFlight.current = false;
              setBusy(false);
            }
          })();
        }}
      >
        <label>
          Judge email
          <input
            type="email"
            autoComplete="username"
            required
            maxLength={254}
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            disabled={busy}
          />
        </label>
        <label>
          Judge password
          <input
            type="password"
            autoComplete="current-password"
            required
            maxLength={1024}
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            disabled={busy}
          />
        </label>
        <button className="primary" disabled={busy || seconds > 0}>
          {busy
            ? "Signing in…"
            : seconds > 0
              ? `Try again in ${formatCountdown(seconds)}`
              : "Sign in as judge"}
        </button>
        {error && (
          <p className="error-text" role="alert">
            {error}
          </p>
        )}
      </form>
    </details>
  );
}
