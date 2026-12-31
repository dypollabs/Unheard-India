"use server";

import { revalidatePath } from "next/cache";
import { requirePermission, revokeAllSessionsForUser, revokeSession, getSession } from "@/lib/admin/session";
import { logger, errorContext } from "@/lib/logger";
import type { ActionState } from "@/components/admin/action-form";

export async function revokeOneAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  try {
    await requirePermission("security.read");
    const sessionId = String(formData.get("sessionId") ?? "");
    const current = await getSession();
    await revokeSession(sessionId);
    revalidatePath("/rstmc/sessions");
    return {
      ok: true,
      message: current?.sessionId === sessionId ? "Your own session was revoked; you will be signed out on the next request." : "Session revoked.",
    };
  } catch (error) {
    if (error instanceof Error && error.message === "FORBIDDEN") return { error: "Your role cannot manage sessions." };
    logger.error("admin.session.revoke_failed", errorContext(error));
    return { error: "The session could not be revoked." };
  }
}

export async function revokeAllAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  try {
    await requirePermission("security.read");
    const userId = String(formData.get("userId") ?? "");
    await revokeAllSessionsForUser(userId);
    revalidatePath("/rstmc/sessions");
    return { ok: true, message: "All sessions for that account were revoked." };
  } catch (error) {
    if (error instanceof Error && error.message === "FORBIDDEN") return { error: "Your role cannot manage sessions." };
    logger.error("admin.session.revoke_all_failed", errorContext(error));
    return { error: "Sessions could not be revoked." };
  }
}
