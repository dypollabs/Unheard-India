import { getPendingEnrolment, startTotpEnrolment } from "./auth";

/** Server-only helper: reuse a pending TOTP enrolment, or start a new one. */
export async function enrolmentForPage(userId: string) {
  const pending = await getPendingEnrolment(userId);
  if (pending) return pending;
  return startTotpEnrolment(userId);
}
