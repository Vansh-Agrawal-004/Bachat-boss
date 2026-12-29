import { AppError, RetryableError } from "@/platform/errors";
import { rateLimitMany } from "@/platform/telemetry/rate-limit";

interface PasswordAuth {
  signInWithPassword(input: { email: string; password: string }): Promise<{
    data: { user: { email?: string } | null };
    error: { status?: number } | null;
  }>;
  signOut(options: { scope: "local" }): Promise<unknown>;
}

export function isJudgeEmail(email: string | undefined) {
  const configured = process.env.JUDGE_LOGIN_EMAIL?.trim().toLowerCase();
  return Boolean(configured && email?.trim().toLowerCase() === configured);
}

/** A normal Supabase account: this grants no extra database or administrative permissions. */
export async function signInJudge(
  auth: PasswordAuth,
  email: string,
  password: string,
) {
  if (!process.env.JUDGE_LOGIN_EMAIL?.trim())
    throw new AppError(
      "JUDGE_LOGIN_DISABLED",
      "Judge sign-in is not enabled.",
      503,
    );
  // Limit password attempts separately from email-link resends. Supabase also enforces provider limits.
  // The in-process bucket is supplemental; production gateway limits must span instances.
  rateLimitMany([
    {
      key: `judge-password:${email.trim().toLowerCase()}`,
      limit: 10,
      windowMs: 600_000,
      code: "JUDGE_SIGN_IN_LIMIT",
      message: "Too many judge sign-in attempts. Wait before trying again.",
    },
  ]);
  const invalid = () =>
    new AppError(
      "INVALID_JUDGE_CREDENTIALS",
      "Judge email or password is incorrect.",
      401,
    );
  if (!isJudgeEmail(email)) throw invalid();
  const { data, error } = await auth.signInWithPassword({
    email: email.trim().toLowerCase(),
    password,
  });
  if (error?.status === 429)
    throw new RetryableError(
      "JUDGE_SIGN_IN_LIMIT",
      "The sign-in service is limiting requests. Wait a minute before trying again.",
      429,
      60,
    );
  if (error && (error.status ?? 0) >= 500)
    throw new AppError(
      "LOGIN_UNAVAILABLE",
      "The sign-in service is temporarily unavailable.",
      503,
    );
  if (error) throw invalid();
  if (!data.user || !isJudgeEmail(data.user.email)) {
    await auth.signOut({ scope: "local" });
    throw invalid();
  }
  return { signedIn: true };
}
