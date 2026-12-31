import { getDatabase } from "@/db/client";
import { auditLog } from "@/db/schema";
import { logger, errorContext } from "./logger";

/**
 * Append-only audit trail. The database rejects UPDATE and DELETE on this table,
 * so entries cannot be rewritten from inside the app. Secrets, tokens and
 * submission contents must never be passed in `metadata`.
 */
export interface AuditInput {
  actorType: "admin" | "mcp" | "system" | "public";
  actorId?: string | null;
  actorLabel?: string | null;
  action: string;
  targetType?: string | null;
  targetId?: string | null;
  scope?: string | null;
  outcome?: "success" | "failure" | "denied";
  metadata?: Record<string, unknown> | null;
  ipHash?: string | null;
  approvalRef?: string | null;
}

export async function writeAudit(input: AuditInput): Promise<void> {
  try {
    const db = await getDatabase();
    await db.insert(auditLog).values({
      actorType: input.actorType,
      actorId: input.actorId ?? null,
      actorLabel: input.actorLabel ?? null,
      action: input.action,
      targetType: input.targetType ?? null,
      targetId: input.targetId ?? null,
      scope: input.scope ?? null,
      outcome: input.outcome ?? "success",
      metadata: input.metadata ?? null,
      ipHash: input.ipHash ?? null,
      approvalRef: input.approvalRef ?? null,
    });
  } catch (error) {
    // Never let audit failure hide the caller's result, but always log it.
    logger.error("audit.write_failed", { action: input.action, ...errorContext(error) });
  }
}
