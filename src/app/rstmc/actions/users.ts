"use server";

import { revalidatePath } from "next/cache";
import { eq } from "drizzle-orm";
import { getDatabase } from "@/db/client";
import { adminUsers } from "@/db/schema";
import { requirePermission, reauthenticate, getSession } from "@/lib/admin/session";
import { checkPasswordPolicy, hasAnyAdmin } from "@/lib/admin/auth";
import { ROLE_LABELS, type Role } from "@/lib/admin/rbac";
import { hashPassword, randomToken } from "@/lib/crypto";
import { writeAudit } from "@/lib/audit";
import { logger, errorContext } from "@/lib/logger";
import type { ActionState } from "@/components/admin/action-form";

const ROLES = Object.keys(ROLE_LABELS) as Role[];

function temporaryPassword(): string {
  // 24 random bytes → URL-safe, comfortably above the 14-character policy and
  // guaranteed to contain a symbol so it satisfies every rule.
  return `${randomToken(18)}-Aa1!`;
}

export async function createUserAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  try {
    const principal = await requirePermission("users.manage");
    const username = String(formData.get("username") ?? "").trim().toLowerCase();
    const displayName = String(formData.get("displayName") ?? "").trim();
    const email = String(formData.get("email") ?? "").trim();
    const role = String(formData.get("role") ?? "researcher") as Role;

    if (!/^[a-z0-9._-]{4,40}$/.test(username)) {
      return { error: "Username must be 4–40 characters: lowercase letters, numbers, dot, dash or underscore." };
    }
    if (!displayName) return { error: "A display name is required." };
    if (!ROLES.includes(role)) return { error: "Choose a valid role." };

    const db = await getDatabase();
    const existing = await db.select({ id: adminUsers.id }).from(adminUsers).where(eq(adminUsers.username, username)).limit(1);
    if (existing.length) return { error: "That username is already taken." };

    const password = temporaryPassword();
    const policy = checkPasswordPolicy(password, username);
    if (!policy.ok) return { error: "Could not generate a compliant temporary password. Try again." };

    const [created] = await db
      .insert(adminUsers)
      .values({
        username,
        displayName: displayName.slice(0, 120),
        email: email || null,
        passwordHash: await hashPassword(password),
        role,
        isActive: true,
      })
      .returning({ id: adminUsers.id });

    await writeAudit({
      actorType: "admin",
      actorId: principal.id,
      actorLabel: principal.username,
      action: "admin.user_created",
      targetType: "admin_user",
      targetId: created.id,
      metadata: { role },
    });
    revalidatePath("/rstmc/users");
    return {
      ok: true,
      message: `Account created. One-time temporary password (shown once — deliver it over a secure channel): ${password}. The user must enrol an authenticator at first sign-in.`,
    };
  } catch (error) {
    if (error instanceof Error && error.message === "FORBIDDEN") return { error: "Your role cannot manage users." };
    logger.error("admin.user.create_failed", errorContext(error));
    return { error: "The account could not be created." };
  }
}

export async function changeRoleAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  try {
    const principal = await requirePermission("roles.manage");
    const userId = String(formData.get("userId") ?? "");
    const role = String(formData.get("role") ?? "") as Role;
    if (!ROLES.includes(role)) return { error: "Choose a valid role." };
    if (userId === principal.id) return { error: "You cannot change your own role." };

    const db = await getDatabase();
    const [target] = await db.select({ role: adminUsers.role, username: adminUsers.username }).from(adminUsers).where(eq(adminUsers.id, userId)).limit(1);
    if (!target) return { error: "That account no longer exists." };
    if (target.role === "owner") {
      const owners = await db.select({ id: adminUsers.id }).from(adminUsers).where(eq(adminUsers.role, "owner"));
      if (owners.length <= 1) return { error: "The last owner account cannot be demoted. Promote another owner first." };
    }

    await db.update(adminUsers).set({ role }).where(eq(adminUsers.id, userId));
    await writeAudit({
      actorType: "admin",
      actorId: principal.id,
      actorLabel: principal.username,
      action: "admin.role_changed",
      targetType: "admin_user",
      targetId: userId,
      metadata: { from: target.role, to: role, username: target.username },
    });
    revalidatePath("/rstmc/users");
    return { ok: true, message: `Role updated to ${ROLE_LABELS[role]}.` };
  } catch (error) {
    if (error instanceof Error && error.message === "FORBIDDEN") return { error: "Your role cannot manage roles." };
    logger.error("admin.user.role_failed", errorContext(error));
    return { error: "The role could not be changed." };
  }
}

export async function toggleActiveAction(_prev: ActionState | null, formData: FormData): Promise<ActionState> {
  try {
    const principal = await requirePermission("users.manage");
    const userId = String(formData.get("userId") ?? "");
    const activate = String(formData.get("activate") ?? "") === "true";
    if (userId === principal.id) return { error: "You cannot deactivate your own account." };

    const db = await getDatabase();
    const [target] = await db.select({ isActive: adminUsers.isActive, role: adminUsers.role }).from(adminUsers).where(eq(adminUsers.id, userId)).limit(1);
    if (!target) return { error: "That account no longer exists." };
    if (!activate && target.role === "owner") {
      const owners = await db.select({ id: adminUsers.id }).from(adminUsers).where(eq(adminUsers.role, "owner"));
      if (owners.length <= 1) return { error: "The last owner account cannot be deactivated." };
    }

    const password = String(formData.get("password") ?? "");
    if (!activate && !(await reauthenticate(password))) {
      return { error: "Re-authentication failed. Enter your password to deactivate an account." };
    }

    await db.update(adminUsers).set({ isActive: activate }).where(eq(adminUsers.id, userId));
    await writeAudit({
      actorType: "admin",
      actorId: principal.id,
      actorLabel: principal.username,
      action: activate ? "admin.user_activated" : "admin.user_deactivated",
      targetType: "admin_user",
      targetId: userId,
    });
    revalidatePath("/rstmc/users");
    return { ok: true, message: activate ? "Account reactivated." : "Account deactivated and all sessions revoked." };
  } catch (error) {
    if (error instanceof Error && error.message === "FORBIDDEN") return { error: "Your role cannot manage users." };
    logger.error("admin.user.toggle_failed", errorContext(error));
    return { error: "The account could not be updated." };
  }
}

export async function whoAmI() {
  return getSession();
}

export async function anyAdminExists() {
  return hasAnyAdmin();
}
