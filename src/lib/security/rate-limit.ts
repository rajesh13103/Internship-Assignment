import { createHash } from "crypto";
import { createClient } from "@supabase/supabase-js";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  resetAtEpochSeconds: number;
  limit: number;
}

interface MemoryBucket {
  count: number;
  resetAtMs: number;
}

const memoryBuckets = new Map<string, MemoryBucket>();

export function resetInMemoryRateLimiter(): void {
  memoryBuckets.clear();
}

export function extractClientIp(headers: Headers): string {
  const forwarded = headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "127.0.0.1";
}

/**
 * Hashes client IP with SHA-256 so raw PII IP addresses are never persisted in DB.
 */
export function hashClientIp(ip: string): string {
  return createHash("sha256").update(ip).digest("hex").slice(0, 24);
}

function getSupabaseAdmin() {
  const url = process.env.SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) return null;
  return createClient(url, key, { auth: { persistSession: false } });
}

/**
 * Checks and increments an IP + route rate limit window.
 * Uses Supabase `ip_rate_limits` when configured, falling back to an in-memory map.
 */
export async function checkRateLimit({
  ip,
  routeKey,
  maxRequests = Number(process.env.RATE_LIMIT_MAX_REQUESTS ?? "20"),
  windowSeconds = Number(process.env.RATE_LIMIT_WINDOW_SECONDS ?? "3600"),
}: {
  ip: string;
  routeKey: string;
  maxRequests?: number;
  windowSeconds?: number;
}): Promise<RateLimitResult> {
  const safeMax = Number.isFinite(maxRequests) && maxRequests > 0 ? maxRequests : 20;
  const safeWindowSec =
    Number.isFinite(windowSeconds) && windowSeconds > 0 ? windowSeconds : 3600;
  const nowMs = Date.now();
  const windowMs = safeWindowSec * 1000;
  const ipHash = hashClientIp(ip);
  const bucketKey = `${routeKey}:${ipHash}`;

  const supabase = getSupabaseAdmin();
  if (supabase) {
    try {
      const windowStartIso = new Date(nowMs - windowMs).toISOString();
      const { count, error } = await supabase
        .from("ip_rate_limits")
        .select("*", { count: "exact", head: true })
        .eq("bucket_key", bucketKey)
        .gte("created_at", windowStartIso);

      if (!error && typeof count === "number") {
        if (count >= safeMax) {
          return {
            allowed: false,
            remaining: 0,
            resetAtEpochSeconds: Math.ceil((nowMs + windowMs) / 1000),
            limit: safeMax,
          };
        }

        await supabase.from("ip_rate_limits").insert({
          bucket_key: bucketKey,
          ip_address: ipHash,
          route_key: routeKey,
        });

        return {
          allowed: true,
          remaining: Math.max(0, safeMax - (count + 1)),
          resetAtEpochSeconds: Math.ceil((nowMs + windowMs) / 1000),
          limit: safeMax,
        };
      }
    } catch {
      // Fall back to in-memory limiter if table is not yet provisioned
    }
  }

  const existing = memoryBuckets.get(bucketKey);
  if (!existing || existing.resetAtMs <= nowMs) {
    const resetAtMs = nowMs + windowMs;
    memoryBuckets.set(bucketKey, { count: 1, resetAtMs });
    return {
      allowed: true,
      remaining: Math.max(0, safeMax - 1),
      resetAtEpochSeconds: Math.ceil(resetAtMs / 1000),
      limit: safeMax,
    };
  }

  if (existing.count >= safeMax) {
    return {
      allowed: false,
      remaining: 0,
      resetAtEpochSeconds: Math.ceil(existing.resetAtMs / 1000),
      limit: safeMax,
    };
  }

  existing.count += 1;
  return {
    allowed: true,
    remaining: Math.max(0, safeMax - existing.count),
    resetAtEpochSeconds: Math.ceil(existing.resetAtMs / 1000),
    limit: safeMax,
  };
}
