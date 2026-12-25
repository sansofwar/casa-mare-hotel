import { NextRequest, NextResponse } from "next/server";

type Bucket = {
  count: number;
  resetAt: number;
};

const PRUNE_INTERVAL_MS = 60_000;
const MAX_BUCKETS = 2_000;

const buckets = new Map<string, Bucket>();
let lastPrunedAt = 0;

function getClientIp(request: NextRequest): string {
  const forwarded = request.headers.get("x-forwarded-for");
  if (forwarded) {
    const first = forwarded.split(",")[0]?.trim();
    if (first) return first;
  }
  const realIp = request.headers.get("x-real-ip")?.trim();
  if (realIp) return realIp;
  return "local";
}

function pruneBuckets(now: number) {
  if (now - lastPrunedAt < PRUNE_INTERVAL_MS && buckets.size <= MAX_BUCKETS) {
    return;
  }

  lastPrunedAt = now;
  for (const [key, bucket] of buckets) {
    if (bucket.resetAt <= now) {
      buckets.delete(key);
    }
  }

  if (buckets.size > MAX_BUCKETS) {
    const overflow = buckets.size - MAX_BUCKETS;
    let removed = 0;
    for (const key of buckets.keys()) {
      buckets.delete(key);
      removed += 1;
      if (removed >= overflow) break;
    }
  }
}

export function enforceRateLimit(
  request: NextRequest,
  scope: string,
  limit = 20,
  windowMs = 60_000
): NextResponse | null {
  const now = Date.now();
  pruneBuckets(now);

  const key = `${scope}:${getClientIp(request)}`;
  const current = buckets.get(key);

  if (!current || current.resetAt <= now) {
    buckets.set(key, { count: 1, resetAt: now + windowMs });
    return null;
  }

  if (current.count >= limit) {
    const retryAfter = Math.max(1, Math.ceil((current.resetAt - now) / 1000));
    return NextResponse.json(
      {
        error:
          "Muitas requisições em pouco tempo. Aguarde alguns segundos e tente novamente.",
      },
      {
        status: 429,
        headers: {
          "Retry-After": String(retryAfter),
          "Cache-Control": "no-store",
        },
      }
    );
  }

  current.count += 1;
  return null;
}
