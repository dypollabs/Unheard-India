import type { NextConfig } from "next";

/**
 * Security headers are applied centrally here so that both page responses and
 * API responses inherit the baseline. A nonce-based CSP is intentionally not
 * used: this app ships no third-party scripts, so a strict allow-list CSP with
 * 'self' only is both simpler and safer to reason about.
 */
const isProd = process.env.NODE_ENV === "production";

const csp = [
  "default-src 'self'",
  // Next.js injects inline bootstrap scripts; styles are authored inline via
  // CSS variables and small style attributes.
  "script-src 'self' 'unsafe-inline'" + (isProd ? "" : " 'unsafe-eval'"),
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=()" },
  { key: "Cross-Origin-Opener-Policy", value: "same-origin" },
  ...(isProd
    ? [{ key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains; preload" }]
    : []),
];

const nextConfig: NextConfig = {
  reactStrictMode: true,
  // The sandbox preview proxies dev-server traffic under *.e2b.app; allow it so
  // the live preview is not blocked by Next's dev-origin check.
  allowedDevOrigins: ["*.e2b.app", "localhost:3000"],
  poweredByHeader: false,
  serverExternalPackages: ["@electric-sql/pglite", "@node-rs/argon2"],
  experimental: { serverActions: { bodySizeLimit: "1mb" } },
  /**
   * The migration runner reads ./drizzle/*.sql at runtime and the PDF exporter
   * reads cover images from ./public/assets. Both are dynamic filesystem reads,
   * so declare exactly what must be traced instead of letting the bundler pull
   * the whole project into the server output.
   */
  outputFileTracingIncludes: {
    "/*": ["./drizzle/**/*.sql", "./public/assets/**"],
  },
  /**
   * MCP clients probe RFC 8414 / RFC 9728 discovery documents at fixed
   * `/.well-known/...` paths. Next.js does not serve route folders that start
   * with a dot, so the handlers live under /api/well-known and are rewritten to
   * the canonical locations.
   */
  async rewrites() {
    return [
      { source: "/.well-known/oauth-protected-resource", destination: "/api/well-known/oauth-protected-resource" },
      { source: "/.well-known/oauth-protected-resource/mcp", destination: "/api/well-known/oauth-protected-resource" },
      { source: "/.well-known/oauth-authorization-server", destination: "/api/well-known/oauth-authorization-server" },
      { source: "/.well-known/oauth-authorization-server/rstmc/oauth/authorize", destination: "/api/well-known/oauth-authorization-server" },
    ];
  },
  async headers() {
    return [
      { source: "/:path*", headers: securityHeaders },
      // Never let intermediaries cache private admin or auth surfaces.
      {
        source: "/rstmc/:path*",
        headers: [{ key: "Cache-Control", value: "private, no-store, max-age=0" }],
      },
      {
        source: "/mcp/:path*",
        headers: [{ key: "Cache-Control", value: "no-store" }],
      },
    ];
  },
};

export default nextConfig;
