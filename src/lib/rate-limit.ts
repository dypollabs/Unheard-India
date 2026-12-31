/**
 * Fixed-window rate limiting backed by the `rate_limits` table, so limits are
 * shared across serverless instances rather than per-process. Keys are hashed
 * by the caller where they contain identifiers.
 */
import { getRunner } from "@/db/client";

export interface RateLimitResult {
  allowed: boolean;
  remaining: number;
  retryAfter: number;
}

export async function checkRateLimit(
  rawKey: string,
  options: { limit: number; windowSeconds: number },
): Promise<RateLimitResult> {
  const key = rawKey.slice(0, 200);
  try {
    const runner = await getRunner();
    const { rows } = await runner.query<{ count: number; window_start: Date }>(
      `insert into rate_limits (key, window_start, count)
       values ($1, now(), 1)
       on conflict (key) do update set
         count = case when rate_limits.window_start < now() - ($2 || ' seconds')::interval then 1 else rate_limits.count + 1 end,
         window_start = case when rate_limits.window_start < now() - ($2 || ' seconds')::interval then now() else rate_limits.window_start end
       returning count, window_start`,
      [key, String(options.windowSeconds)],
    );
    const row = rows[0];
    const elapsed = Date.now() - new Date(row.window_start).getTime();
    const retryAfter = Math.max(Math.ceil(options.windowSeconds - elapsed / 1000), 1);
    return {
      allowed: row.count <= options.limit,
      remaining: Math.max(options.limit - row.count, 0),
      retryAfter,
    };
  } catch {
    // Fail open for availability, but log via the caller's audit path.
    return { allowed: true, remaining: options.limit, retryAfter: 0 };
  }
}
