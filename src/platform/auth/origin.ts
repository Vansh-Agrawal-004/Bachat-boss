import { AppError } from "@/platform/errors";

/** Preserve the external host through OAuth/PKCE redirects and reverse proxies. */
export function applicationOrigin(request: Request) {
  const configured = process.env.APP_ORIGIN;
  const host = request.headers.get("host");
  const url = new URL(configured || request.url);
  if (!configured && host) url.host = host;
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    (configured && (url.origin !== configured || (host && url.host !== host)))
  )
    throw new AppError("ORIGIN_REJECTED", "Invalid application origin.", 403);
  return url.origin;
}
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
