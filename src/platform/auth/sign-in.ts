import { AppError, RetryableError } from "@/platform/errors";
import {
  rateLimitMany,
  pauseRateLimit,
  assertRateLimitOpen,
} from "@/platform/telemetry/rate-limit";

interface ProviderError {
  code?: string;
  status?: number;
  message?: string;
}
interface EmailAuth {
  signInWithOtp(input: {
    email: string;
    options: { emailRedirectTo: string };
  }): Promise<{ error: ProviderError | null }>;
}

export async function requestEmailSignIn(
  auth: EmailAuth,
  address: string,
  origin: string,
) {
  const email = address.trim().toLowerCase();
  assertRateLimitOpen(
    `login-provider:${email}`,
    "SIGN_IN_PROVIDER_LIMIT",
    "Email delivery is paused after Supabase reported a limit. Wait for the countdown; your latest unused sign-in link may still work.",
  );
  rateLimitMany([
    {
      key: `login:${email}`,
      limit: 3,
      windowMs: 600_000,
      code: "SIGN_IN_APP_LIMIT",
      message:
        "Bachat Boss allows three sign-in requests per 10 minutes. Wait for the countdown before requesting another link.",
    },
    {
      key: `login-resend:${email}`,
      limit: 1,
      windowMs: 60_000,
      code: "SIGN_IN_COOLDOWN",
      message:
        "A sign-in request was made recently. Wait for the countdown and check your latest email.",
    },
  ]);
  const { error } = await auth.signInWithOtp({
    email,
    options: { emailRedirectTo: `${origin}/auth/callback` },
  });
  if (error) {
    if (
      error.status === 429 ||
      ["over_email_send_rate_limit", "over_request_rate_limit"].includes(
        error.code ?? "",
      )
    ) {
      const match = error.message?.match(/after\s+(\d+)\s+seconds?/i);
      const supplied = match ? Number(match[1]) : null;
      const seconds =
        supplied !== null ? Math.max(1, Math.min(3600, supplied)) : 3600;
      pauseRateLimit(`login-provider:${email}`, seconds);
      throw new RetryableError(
        "SIGN_IN_PROVIDER_LIMIT",
        supplied !== null
          ? "Supabase is limiting email requests. Wait for the countdown before requesting another link."
          : "Supabase has limited sign-in emails. Its default sender allows two emails per hour; allow up to one hour for that limit to reset. Check your latest unused email link in the meantime.",
        429,
        seconds,
      );
    }
    if (error.code === "email_address_not_authorized")
      throw new AppError(
        "SIGN_IN_EMAIL_NOT_ALLOWED",
        "Supabase’s default email service can send only to project team members. Use your Supabase account email or configure custom SMTP.",
        400,
      );
    throw new RetryableError(
      "LOGIN_UNAVAILABLE",
      "The sign-in service could not send a link. Wait a minute before retrying.",
      503,
      60,
    );
  }
  return { sent: true, retryAfterSeconds: 60 };
}
