import "server-only";
import { headers } from "next/headers";

/**
 * Simple in-memory rate limiter (fixed window).
 * Works for a single server process, which is how the site runs on the VPS.
 */
const buckets = new Map<string, { count: number; resetAt: number }>();

export function rateLimit(key: string, limit: number, windowMs: number): boolean {
  const now = Date.now();
  if (buckets.size > 10_000) {
    for (const [k, b] of buckets) if (b.resetAt <= now) buckets.delete(k);
  }
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  bucket.count++;
  return bucket.count <= limit;
}

/** True when `key` already has `limit` or more recorded failures in its window. */
export function tooManyFailures(key: string, limit: number): boolean {
  const bucket = buckets.get(key);
  return !!bucket && bucket.resetAt > Date.now() && bucket.count >= limit;
}

export function recordFailure(key: string, windowMs: number) {
  const now = Date.now();
  const bucket = buckets.get(key);
  if (!bucket || bucket.resetAt <= now) buckets.set(key, { count: 1, resetAt: now + windowMs });
  else bucket.count++;
}

export function clearFailures(key: string) {
  buckets.delete(key);
}

/**
 * Client IP. Behind Nginx, X-Real-IP is set by our own proxy config,
 * so it can't be spoofed by the visitor.
 */
export async function clientIp(): Promise<string> {
  const h = await headers();
  return (
    h.get("x-real-ip") ||
    h.get("x-forwarded-for")?.split(",").at(-1)?.trim() ||
    "unknown"
  );
}
