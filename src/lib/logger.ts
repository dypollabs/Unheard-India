/**
 * Structured server-side logging. One JSON object per line so Vercel log
 * drains can parse it. A redaction pass removes anything that looks like a
 * credential before it can reach stdout.
 */
type Level = "debug" | "info" | "warn" | "error";

const REDACT_KEYS = [
  "password", "passwordhash", "token", "accesstoken", "refreshtoken", "secret",
  "totpsecret", "totpsecretenc", "apikey", "keyhash", "recoverycode", "cookie",
  "authorization", "sessionid", "privatekey",
];

function redact(value: unknown, depth = 0): unknown {
  if (depth > 4) return "[depth]";
  if (value === null || value === undefined) return value;
  if (Array.isArray(value)) return value.slice(0, 20).map((v) => redact(v, depth + 1));
  if (typeof value === "object") {
    const out: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(value as Record<string, unknown>)) {
      if (REDACT_KEYS.some((rk) => k.toLowerCase().includes(rk))) {
        out[k] = "[redacted]";
      } else {
        out[k] = redact(v, depth + 1);
      }
    }
    return out;
  }
  if (typeof value === "string" && value.length > 400) return value.slice(0, 400) + "…";
  return value;
}

function write(level: Level, event: string, data?: Record<string, unknown>) {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...(data ? (redact(data) as Record<string, unknown>) : {}),
  });
  if (level === "error") console.error(line);
  else if (level === "warn") console.warn(line);
  else console.log(line);
}

export const logger = {
  debug: (event: string, data?: Record<string, unknown>) =>
    process.env.NODE_ENV !== "production" && write("debug", event, data),
  info: (event: string, data?: Record<string, unknown>) => write("info", event, data),
  warn: (event: string, data?: Record<string, unknown>) => write("warn", event, data),
  error: (event: string, data?: Record<string, unknown>) => write("error", event, data),
};

/** Convert an unknown thrown value into a loggable, non-leaking shape. */
export function errorContext(error: unknown): { errorName: string; errorMessage: string } {
  if (error instanceof Error) {
    // Database errors can echo SQL containing literal values; keep only the
    // first line and strip anything after "detail:".
    const message = error.message.split("\n")[0].split(/detail:/i)[0].slice(0, 300);
    return { errorName: error.name, errorMessage: message };
  }
  return { errorName: "UnknownError", errorMessage: String(error).slice(0, 300) };
}
