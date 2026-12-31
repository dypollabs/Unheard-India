import { NextResponse, type NextRequest } from "next/server";
import { createHash } from "node:crypto";
import { getDatabase } from "@/db/client";
import { exportJobs } from "@/db/schema";
import { getCaseDetail } from "@/lib/queries";
import { renderCasePdf } from "@/lib/pdf";
import { checkRateLimit } from "@/lib/rate-limit";
import { clientIpFromHeaders } from "@/lib/request";
import { pseudonymise } from "@/lib/crypto";
import { logger, errorContext } from "@/lib/logger";
import { writeAudit } from "@/lib/audit";

/**
 * Case PDF export.
 *
 * Generated on demand from the published record, rate limited, and recorded as
 * an export job (version + hash) so a printed copy can be tied back to the
 * record it was generated from. Private data is excluded by construction.
 */
export async function GET(request: NextRequest, context: { params: Promise<{ id: string }> }) {
  const { id } = await context.params;
  const ip = clientIpFromHeaders(request.headers);
  const limit = await checkRateLimit(`export:${pseudonymise(ip) ?? "unknown"}`, { limit: 12, windowSeconds: 3600 });
  if (!limit.allowed) {
    return new NextResponse("Too many export requests. Please try again later.", {
      status: 429,
      headers: { "Retry-After": String(limit.retryAfter), "Content-Type": "text/plain; charset=utf-8" },
    });
  }

  const detail = await getCaseDetail(id).catch((error) => {
    logger.error("export.lookup_failed", { id, ...errorContext(error) });
    return null;
  });
  if (!detail) {
    return new NextResponse("Case not found.", { status: 404, headers: { "Content-Type": "text/plain; charset=utf-8" } });
  }

  try {
    const result = await renderCasePdf(detail);
    const sha256 = createHash("sha256").update(result.bytes).digest("hex");

    // Job record is best-effort: a logging failure must not break the download.
    try {
      const db = await getDatabase();
      await db.insert(exportJobs).values({
        caseId: detail.id,
        kind: "case_pdf",
        status: "complete",
        requestedBy: `public:${pseudonymise(ip) ?? "unknown"}`,
        completedAt: new Date(result.generatedAt),
        byteSize: result.byteSize,
        sha256,
        caseVersion: result.version,
      });
      await writeAudit({
        actorType: "public",
        actorId: pseudonymise(ip),
        action: "export.case_pdf",
        targetType: "case",
        targetId: detail.permanentId,
        outcome: "success",
        metadata: { version: result.version, sha256: sha256.slice(0, 16) },
        ipHash: pseudonymise(ip),
      });
    } catch (bookkeepingError) {
      logger.warn("export.bookkeeping_failed", errorContext(bookkeepingError));
    }

    const filename = `unheard-india-${detail.permanentId.replace(/^#/, "")}.pdf`;
    return new NextResponse(new Uint8Array(result.bytes), {
      status: 200,
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Content-Length": String(result.byteSize),
        // Generated content is not cached by intermediaries: it reflects a
        // specific published version.
        "Cache-Control": "private, no-store",
        "X-Export-Version": String(result.version),
        "X-Export-Sha256": sha256,
      },
    });
  } catch (error) {
    logger.error("export.failed", { case: detail.permanentId, ...errorContext(error) });
    return new NextResponse("The export could not be generated. Please try again later.", {
      status: 503,
      headers: { "Content-Type": "text/plain; charset=utf-8" },
    });
  }
}

export const runtime = "nodejs";
