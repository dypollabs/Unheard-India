"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { submissions } from "@/db/schema";
import { requirePermission } from "@/lib/admin/session";
import { writeAudit } from "@/lib/audit";
import { logger, errorContext } from "@/lib/logger";
import type { ActionState } from "@/components/admin/action-form";

/**
 * Submission review. Nothing here can publish content: an approved submission is
 * a decision recorded in the queue, and any resulting editorial change is made
 * deliberately through the case workflow.
 */
export async function reviewSubmissionAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  try {
    const principal = await requirePermission("submissions.review");
    const id = String(formData.get("id") ?? "");
    const decision = String(formData.get("decision") ?? "");
    const notes = String(formData.get("notes") ?? "").slice(0, 4000);
    const allowed = ["in_review", "clarification", "approved", "rejected", "duplicate"];
    if (!id || !allowed.includes(decision)) return { error: "Choose a valid decision." };
    if (decision === "rejected" && notes.length < 5) return { error: "Record a brief reason for rejection." };

    const db = await getDatabase();
    await db
      .update(submissions)
      .set({ status: decision as "in_review", reviewerNotes: notes || null, reviewedBy: principal.username, reviewedAt: new Date() })
      .where(eq(submissions.id, id));

    await writeAudit({
      actorType: "admin",
      actorId: principal.id,
      actorLabel: principal.username,
      action: "submission.review",
      targetType: "submission",
      targetId: id,
      metadata: { decision },
    });
    revalidatePath("/rstmc/submissions");
    return { ok: true, message: `Submission marked ${decision.replace(/_/g, " ")}.` };
  } catch (error) {
    if (error instanceof Error && error.message === "FORBIDDEN") return { error: "Your role cannot review submissions." };
    logger.error("admin.submission.review_failed", errorContext(error));
    return { error: "The review decision could not be saved." };
  }
}
