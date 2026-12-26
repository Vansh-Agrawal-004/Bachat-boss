import { AppError } from "@/platform/errors";
const buckets = new Map<string, { count: number; expires: number }>();
export function rateLimit(key: string, limit: number, windowMs = 60_000) {
  const now = Date.now();
  if (buckets.size > 5000)
    for (const [k, v] of buckets) if (v.expires < now) buckets.delete(k);
  const bucket = buckets.get(key);
  if (!bucket || bucket.expires < now) {
    buckets.set(key, { count: 1, expires: now + windowMs });
    return;
  }
  if (++bucket.count > limit)
    throw new AppError("RATE_LIMIT", "Take a short pause and try again.", 429);
}
