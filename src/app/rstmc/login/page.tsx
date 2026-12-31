import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { hasAnyAdmin } from "@/lib/admin/auth";
import { getSession } from "@/lib/admin/session";
import { isEncryptionConfigured } from "@/lib/crypto";
import { BootstrapForm, LoginForm } from "@/components/admin/auth-forms";
import { LogoMark } from "@/components/logo";

export const metadata: Metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default async function AdminLoginPage() {
  const session = await getSession();
  if (session?.mfaVerified) redirect("/rstmc");

  let adminExists = false;
  try {
    adminExists = await hasAnyAdmin();
  } catch {
    adminExists = false;
  }

  return (
    <div style={{ display: "grid", placeItems: "center", minHeight: "100vh", padding: "2rem 1rem" }}>
      <div style={{ width: "100%", maxWidth: 520 }}>
        <div style={{ display: "flex", alignItems: "center", gap: "0.6rem", marginBottom: "1.25rem" }}>
          <LogoMark />
          <div>
            <div style={{ fontFamily: "var(--font-display)", fontSize: "1.1rem" }}>Unheard India</div>
            <div className="small muted">Private control panel</div>
          </div>
        </div>

        <div className="admin-card">
          {adminExists ? (
            <>
              <h2>Sign in</h2>
              <LoginForm />
            </>
          ) : (
            <>
              <h2>First-run setup</h2>
              <BootstrapForm encryptionReady={isEncryptionConfigured()} />
            </>
          )}
        </div>

        <p className="small muted">
          This area is not public and is excluded from search engines. Access requires a password plus a separately
          enrolled authenticator. See the repository docs for the owner recovery procedure.{" "}
          <Link href="/">Return to the public archive</Link>
        </p>
      </div>
    </div>
  );
}
