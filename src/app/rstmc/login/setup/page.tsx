import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/admin/session";
import { enrolmentForPage } from "@/lib/admin/enrolment";
import { EnrolForm } from "@/components/admin/auth-forms";

export const metadata: Metadata = { title: "Enrol authenticator", robots: { index: false, follow: false } };

export default async function SetupPage() {
  const session = await getSession();
  if (!session) redirect("/rstmc/login");
  if (session.mfaVerified) redirect("/rstmc");
  if (session.totpEnrolled) redirect("/rstmc/login/mfa");

  let enrolment: { secret: string; uri: string } | null = null;
  let error: string | null = null;
  try {
    enrolment = await enrolmentForPage(session.id);
  } catch (caught) {
    error = caught instanceof Error ? caught.message : "Enrolment is unavailable.";
  }

  return (
    <div style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: "2rem 1rem" }}>
      <div style={{ width: "100%", maxWidth: 620 }}>
        {error || !enrolment ? (
          <div className="admin-card">
            <h2>Enrolment unavailable</h2>
            <p className="form-message" data-tone="error">{error ?? "Could not start enrolment."}</p>
            <p className="small muted">
              This normally means APP_ENCRYPTION_KEY is missing or invalid. Configure a 32-byte base64 key and try again.
              Until an authenticator is enrolled, the control panel cannot be opened.
            </p>
          </div>
        ) : (
          <EnrolForm secret={enrolment.secret} uri={enrolment.uri} />
        )}
      </div>
    </div>
  );
}
