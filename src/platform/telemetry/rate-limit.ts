import { RetryableError } from "@/platform/errors";
const buckets = new Map<string, { count: number; expires: number }>();
export function pauseRateLimit(key: string, seconds: number) {
  buckets.set(key, {
    count: 1,
    expires: Date.now() + Math.max(1, Math.min(3600, seconds)) * 1000,
  });
}
interface Policy {
  key: string;
  limit: number;
  windowMs: number;
  code?: string;
  message?: string;
}
function checkPolicy(policy: Policy, now: number) {
  const bucket = buckets.get(policy.key);
  if (bucket && bucket.expires > now && bucket.count >= policy.limit) {
    const seconds = Math.max(1, Math.ceil((bucket.expires - now) / 1000));
    throw new RetryableError(
      policy.code ?? "RATE_LIMIT",
      policy.message ?? `Too many requests. Try again in ${seconds} seconds.`,
      429,
      seconds,
    );
  }
}
/** Read a provider-imposed pause without consuming an unrelated resend allowance. */
export function assertRateLimitOpen(
  key: string,
  code: string,
  message: string,
) {
  checkPolicy({ key, code, message, limit: 1, windowMs: 0 }, Date.now());
}
/** Check all policies before consuming any; rejected retries never extend a window. */
export function rateLimitMany(policies: Policy[]) {
  const now = Date.now();
  if (buckets.size > 5000)
    for (const [k, v] of buckets) if (v.expires < now) buckets.delete(k);
  for (const policy of policies) {
    checkPolicy(policy, now);
  }
  for (const policy of policies) {
    const previous = buckets.get(policy.key);
    if (!previous || previous.expires <= now)
      buckets.set(policy.key, { count: 1, expires: now + policy.windowMs });
    else previous.count++;
  }
}
export function rateLimit(key: string, limit: number, windowMs = 60_000) {
  rateLimitMany([{ key, limit, windowMs }]);
}
