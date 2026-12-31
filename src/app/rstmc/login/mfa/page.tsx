import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/admin/session";
import { MfaForm } from "@/components/admin/auth-forms";

export const metadata: Metadata = { title: "Two-factor verification", robots: { index: false, follow: false } };

export default async function MfaPage() {
  const session = await getSession();
  if (!session) redirect("/rstmc/login");
  if (session.mfaVerified) redirect("/rstmc");
  if (!session.totpEnrolled) redirect("/rstmc/login/setup");

  return (
    <div style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: "2rem 1rem" }}>
      <div style={{ width: "100%", maxWidth: 440 }}>
        <div className="admin-card">
          <h2>Two-factor verification</h2>
          <p className="small muted">
            Signed in as <strong>{session.displayName}</strong>. Enter the current code from your authenticator.
          </p>
          <MfaForm enrolled={session.totpEnrolled} />
        </div>
      </div>
    </div>
  );
}
