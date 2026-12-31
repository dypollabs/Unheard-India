import { NextResponse } from "next/server";
import { getRunner } from "@/db/client";
import { logger, errorContext } from "@/lib/logger";

/**
 * Public health check. Reports liveness and coarse dependency state only —
 * no versions, hostnames, configuration values or error details, so it is safe
 * to expose.
 */
export async function GET() {
  try {
    const runner = await getRunner();
    await runner.query("select 1");
    return NextResponse.json(
      { status: "ok", database: "reachable", checkedAt: new Date().toISOString() },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    logger.error("health.failed", errorContext(error));
    return NextResponse.json(
      { status: "degraded", database: "unreachable", checkedAt: new Date().toISOString() },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }
}
