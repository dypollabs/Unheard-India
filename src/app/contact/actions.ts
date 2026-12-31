"use server";

import { headers } from "next/headers";
import { createSubmission, type SubmissionResult } from "@/lib/submissions";
import { clientIpFromHeaders } from "@/lib/request";

/**
 * Server action for the public contact/corrections form.
 *
 * It is a mutation over a cookie-less public form, so CSRF is handled by
 * Next's server-action origin check plus a strict same-origin form. There is no
 * cookie-authenticated state to protect, and no user account exists.
 */
export async function submitContactAction(_prev: SubmissionResult | null, formData: FormData): Promise<SubmissionResult> {
  const headerList = await headers();
  const payload = {
    kind: String(formData.get("kind") ?? "general"),
    name: String(formData.get("name") ?? ""),
    email: String(formData.get("email") ?? ""),
    message: String(formData.get("message") ?? ""),
    caseReference: String(formData.get("caseReference") ?? ""),
    supportingUrl: String(formData.get("supportingUrl") ?? ""),
    consentRights: formData.get("consentRights") === "on",
    consentPrivacy: formData.get("consentPrivacy") === "on",
  };

  return createSubmission(payload, {
    ip: clientIpFromHeaders(headerList),
    userAgent: headerList.get("user-agent") ?? "unknown",
  });
}
