"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import {
  auditLoginEvent,
  bootstrapOwner,
  checkPasswordPolicy,
  confirmTotpEnrolment,
  hasAnyAdmin,
  verifyCredentials,
  verifyLoginTotp,
  verifyRecoveryCode,
} from "@/lib/admin/auth";
import { clearSessionCookie, createSession, getSession, revokeSession } from "@/lib/admin/session";
import { clientIpFromHeaders } from "@/lib/request";
import { pseudonymise } from "@/lib/crypto";
import { logger, errorContext } from "@/lib/logger";

export interface AuthState {
  error?: string;
  ok?: boolean;
  message?: string;
  recoveryCodes?: string[];
}

const GENERIC_ERROR = "Incorrect username or password.";

export async function loginAction(_prev: AuthState | null, formData: FormData): Promise<AuthState> {
  const headerList = await headers();
  const ip = pseudonymise(clientIpFromHeaders(headerList)) ?? "unknown";
  const username = String(formData.get("username") ?? "").slice(0, 80);
  const password = String(formData.get("password") ?? "").slice(0, 400);

  const outcome = await verifyCredentials(username, password, ip);
  switch (outcome.status) {
    case "invalid":
      await auditLoginEvent(null, "failure", "bad_credentials", ip);
      return { error: GENERIC_ERROR };
    case "locked":
      return { error: `This account is temporarily locked after repeated attempts. Try again in ${outcome.retryAfterMinutes} minutes.` };
    case "rate_limited":
      return { error: "Too many sign-in attempts from this network. Please wait and try again." };
    case "mfa_required":
      await createSession(outcome.userId, false);
      redirect("/rstmc/login/mfa");
    case "mfa_setup_required":
      await createSession(outcome.userId, false);
      redirect("/rstmc/login/setup");
    default:
      return { error: GENERIC_ERROR };
  }
}

export async function bootstrapAction(_prev: AuthState | null, formData: FormData): Promise<AuthState> {
  if (await hasAnyAdmin()) return { error: "Bootstrap is already complete. Sign in instead." };
  const result = await bootstrapOwner({
    token: String(formData.get("token") ?? ""),
    username: String(formData.get("username") ?? ""),
    displayName: String(formData.get("displayName") ?? ""),
    email: String(formData.get("email") ?? ""),
    password: String(formData.get("password") ?? ""),
  });
  if (!result.ok || !result.userId) return { error: result.message };
  await createSession(result.userId, false);
  redirect("/rstmc/login/setup");
}

export async function mfaAction(_prev: AuthState | null, formData: FormData): Promise<AuthState> {
  const session = await getSession();
  if (!session) return { error: "Your sign-in expired. Start again." };
  const headerList = await headers();
  const ip = pseudonymise(clientIpFromHeaders(headerList)) ?? "unknown";
  const code = String(formData.get("code") ?? "").trim().slice(0, 20);
  const useRecovery = formData.get("mode") === "recovery";

  const valid = useRecovery ? await verifyRecoveryCode(session.id, code) : await verifyLoginTotp(session.id, code);
  if (!valid) {
    await auditLoginEvent(session.id, "failure", useRecovery ? "bad_recovery_code" : "bad_totp", ip);
    return { error: useRecovery ? "That recovery code is not valid or has been used." : "That code is not valid. Codes rotate every 30 seconds." };
  }

  // Session rotation on privilege elevation: the pre-MFA session dies here.
  await revokeSession(session.sessionId);
  await createSession(session.id, true);
  await auditLoginEvent(session.id, "success", useRecovery ? "recovery" : "totp", ip);
  redirect("/rstmc");
}

export async function confirmEnrolmentAction(_prev: AuthState | null, formData: FormData): Promise<AuthState> {
  const session = await getSession();
  if (!session) return { error: "Your sign-in expired. Start again." };
  const code = String(formData.get("code") ?? "").trim().slice(0, 10);
  const result = await confirmTotpEnrolment(session.id, code);
  if (!result.ok) return { error: result.message };

  await revokeSession(session.sessionId);
  await createSession(session.id, true);
  return {
    ok: true,
    message: "Two-factor authentication is active. Store these recovery codes now — they are shown only once.",
    recoveryCodes: result.recoveryCodes,
  };
}

export async function logoutAction(): Promise<void> {
  const session = await getSession();
  if (session) {
    await revokeSession(session.sessionId);
    await auditLoginEvent(session.id, "success", "logout", null);
  }
  await clearSessionCookie();
  redirect("/rstmc/login");
}

export async function passwordPolicyCheck(password: string, username: string) {
  return checkPasswordPolicy(password, username);
}

