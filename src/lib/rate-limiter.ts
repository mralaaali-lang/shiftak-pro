const attempts = new Map<string, { count: number; resetAt: number }>();

export interface RateLimitConfig {
  maxAttempts: number;
  windowMs: number;
}

const DEFAULT_CONFIG: RateLimitConfig = { maxAttempts: 5, windowMs: 60_000 };

export function checkRateLimit(key: string, config?: Partial<RateLimitConfig>): { allowed: boolean; remaining: number; resetAfterMs: number } {
  const { maxAttempts, windowMs } = { ...DEFAULT_CONFIG, ...config };
  const now = Date.now();
  let entry = attempts.get(key);

  if (!entry || now > entry.resetAt) {
    entry = { count: 0, resetAt: now + windowMs };
    attempts.set(key, entry);
  }

  entry.count++;
  const remaining = Math.max(0, maxAttempts - entry.count);
  const allowed = entry.count <= maxAttempts;

  return { allowed, remaining, resetAfterMs: entry.resetAt - now };
}

export function resetRateLimit(key: string): void {
  attempts.delete(key);
}

export function clearAllRateLimits(): void {
  attempts.clear();
}
