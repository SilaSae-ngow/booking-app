export type RateLimitResult = { ok: true } | { ok: false; retryAfterSec: number };

interface Entry {
  count: number;
  resetAt: number;
}

// fixed window ใน memory: รีเซ็ตเมื่อ restart และไม่ใช้ร่วมกันข้ามหลาย instance
export function createRateLimiter({
  limit,
  windowMs,
}: {
  limit: number;
  windowMs: number;
}) {
  const entries = new Map<string, Entry>();
  let lastSweep = -Infinity;

  function sweep(now: number) {
    if (now < lastSweep + windowMs) return;
    lastSweep = now;
    for (const [key, entry] of entries) {
      if (entry.resetAt <= now) entries.delete(key);
    }
  }

  return {
    check(key: string, now: number = Date.now()): RateLimitResult {
      sweep(now);

      const entry = entries.get(key);
      if (!entry || entry.resetAt <= now) {
        entries.set(key, { count: 1, resetAt: now + windowMs });
        return { ok: true };
      }

      if (entry.count >= limit) {
        return {
          ok: false,
          retryAfterSec: Math.ceil((entry.resetAt - now) / 1000),
        };
      }

      entry.count += 1;
      return { ok: true };
    },
    size() {
      return entries.size;
    },
  };
}

export function getClientIp(headers: {
  get(name: string): string | null | undefined;
}): string {
  const forwarded = headers.get("x-forwarded-for");
  const first = forwarded?.split(",")[0]?.trim();
  return first || "unknown";
}
