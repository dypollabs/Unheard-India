import type { MetadataRoute } from "next";
import { config } from "@/lib/env";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/rstmc", "/rstmc/", "/mcp", "/api/", "/search", "/exports/"],
      },
      // Allow well-behaved assistants to read public pages while keeping
      // private surfaces off-limits (enforced server-side, not by robots.txt).
      { userAgent: ["GPTBot", "ClaudeBot", "Google-Extended"], allow: ["/"], disallow: ["/rstmc", "/mcp", "/api/"] },
    ],
    sitemap: `${config.siteUrl}/sitemap.xml`,
    host: config.siteUrl,
  };
}
