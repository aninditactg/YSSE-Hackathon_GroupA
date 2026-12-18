import { bucketKey } from "./hmac";
import { RateLimitError } from "./errors";

/**
 * Demo rate limiter (NFR-04 target: 20 checks/minute per client bucket).
 * In-memory counters are fine for the single-instance demo; the pilot moves
 * this to the `limits` Mongo collection (see README "Member handover").
 */

const WINDOW_MS = 60_000;
const LIMIT = 20;
const buckets = new Map<string, { count: number; resetAt: number }>();

export function clientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) return forwarded.split(",")[0].trim();
  return headers.get("x-real-ip") ?? "unknown";
}

export function assertWithinRateLimit(kind: string, headers: Headers): void {
  const now = Date.now();
  const windowStart = Math.floor(now / WINDOW_MS) * WINDOW_MS;
  const key = bucketKey(`${clientIp(headers)}:${kind}:${windowStart}`);
  const entry = buckets.get(key);

  if (!entry || entry.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: windowStart + WINDOW_MS });
    return;
  }
  entry.count++;
  if (entry.count > LIMIT) {
    if (buckets.size > 10_000) {
      for (const [k, v] of buckets) if (v.resetAt <= now) buckets.delete(k);
    }
    throw new RateLimitError(Math.ceil((entry.resetAt - now) / 1000));
  }
}
