import { createHmac } from "node:crypto";

/**
 * Keyed digests (DATA-01): HMAC-SHA-256 with a server-held key.
 * Raw payment numbers and client IPs are never stored or logged — digests only.
 */
function serverKey(envName: string, purpose: string): string {
  const key = process.env[envName];
  if (key) return key;
  if (process.env.DEMO_MODE === "false") {
    throw new Error(`${envName} is not configured.`);
  }
  // Demo-only fallback so the hackathon demo runs without secrets.
  return `demo-only-${purpose}-key-change-in-production`;
}

export function paymentHmac(normalizedPhone: string): string {
  return createHmac("sha256", serverKey("MATCH_HMAC_KEY", "match"))
    .update(normalizedPhone)
    .digest("hex");
}

export function bucketKey(rawBucket: string): string {
  return createHmac("sha256", serverKey("RATE_LIMIT_KEY", "rate-limit"))
    .update(rawBucket)
    .digest("hex");
}
