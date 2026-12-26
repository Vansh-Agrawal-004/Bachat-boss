import { AppError } from "@/platform/errors";
/** Match the browser origin against the externally addressed Host, not Next's internal URL. */
export function assertSameOrigin(origin: string | null, host: string | null) {
  if (!origin || !host)
    throw new AppError(
      "ORIGIN_REJECTED",
      "Open this action from Bachat Boss.",
      403,
    );
  let parsed: URL;
  try {
    parsed = new URL(origin);
  } catch {
    throw new AppError("ORIGIN_REJECTED", "Invalid origin.", 403);
  }
  if (
    !["http:", "https:"].includes(parsed.protocol) ||
    parsed.host !== host ||
    (process.env.APP_ORIGIN && parsed.origin !== process.env.APP_ORIGIN)
  )
    throw new AppError(
      "ORIGIN_REJECTED",
      "Open this action from Bachat Boss.",
      403,
    );
  return parsed.origin;
}
