/**
 * Environment configuration. Everything here is read on the server only.
 * Secrets are never imported into client components — `publicConfig` is the
 * single allow-listed surface for values that reach the browser.
 */
const raw = process.env;

function flag(name: string, fallback = false): boolean {
  const v = raw[name];
  if (v === undefined || v === "") return fallback;
  return v === "true" || v === "1";
}

export const isProduction = raw.NODE_ENV === "production";
export const isBuildPhase = raw.NEXT_PHASE === "phase-production-build";

export const config = {
  /** Canonical public origin, e.g. https://unheardindia.org */
  siteUrl: (raw.NEXT_PUBLIC_SITE_URL || raw.SITE_URL || "http://localhost:3000").replace(/\/$/, ""),
  siteName: "Unheard India",
  /**
   * When no DATABASE_URL is provided the app runs on an embedded
   * PostgreSQL-compatible engine (PGlite) with an on-disk data directory.
   * This is the documented local/preview path; production uses Neon.
   */
  databaseUrl: raw.DATABASE_URL || null,
  pgliteDir: raw.PGLITE_DATA_DIR || ".data/pglite",
  appSecret: raw.APP_SECRET || "",
  /** 32-byte, base64-encoded AES key used for TOTP secret encryption at rest. */
  encryptionKey: raw.APP_ENCRYPTION_KEY || "",
  seedDemoData: flag("SEED_DEMO_DATA", true),
  bootstrapToken: raw.ADMIN_BOOTSTRAP_TOKEN || "",
  runMigrationsOnBoot: flag("RUN_MIGRATIONS_ON_BOOT", true),
  /** Global kill switch for MCP writes (read tools keep working). */
  mcpWriteDisabled: flag("MCP_WRITE_DISABLED", false),
  trustProxy: flag("TRUST_PROXY", true),
  mailFromPlaceholder: raw.MAIL_FROM_PLACEHOLDER || "not-configured",
} as const;

/** Values safe to expose to the browser via a server component. */
export const publicConfig = {
  siteUrl: config.siteUrl,
  siteName: config.siteName,
} as const;

/**
 * Configuration warnings surfaced on the admin health page. Never throws on
 * missing optional settings — the app must boot with an empty .env so a new
 * deployer can inspect the admin and finish configuration deliberately.
 */
export function configWarnings(): { key: string; level: "critical" | "warning"; message: string }[] {
  const out: { key: string; level: "critical" | "warning"; message: string }[] = [];
  if (!raw.NEXT_PUBLIC_SITE_URL) {
    out.push({ key: "NEXT_PUBLIC_SITE_URL", level: "warning", message: "Canonical host falls back to localhost; share cards and sitemaps will use the wrong origin." });
  }
  if (!config.databaseUrl) {
    out.push({ key: "DATABASE_URL", level: "warning", message: "No Neon connection string configured; running on embedded local PostgreSQL. Do not use this mode for production data." });
  }
  if (!config.appSecret || config.appSecret.length < 32) {
    out.push({ key: "APP_SECRET", level: "critical", message: "Missing or too short. Used for hashing IP addresses and signing tokens." });
  }
  if (!config.encryptionKey) {
    out.push({ key: "APP_ENCRYPTION_KEY", level: "critical", message: "Missing. TOTP secrets cannot be encrypted at rest, so admin MFA enrolment is disabled." });
  }
  if (!config.bootstrapToken) {
    out.push({ key: "ADMIN_BOOTSTRAP_TOKEN", level: "warning", message: "No bootstrap token set, so the first owner account cannot be provisioned from the admin sign-in page." });
  }
  return out;
}
