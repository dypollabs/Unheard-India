import Link from "next/link";
import { redirect } from "next/navigation";
import { getSession } from "@/lib/admin/session";
import { permissionsForRole, ROLE_LABELS, type Permission } from "@/lib/admin/rbac";
import { logoutAction } from "@/app/rstmc/login/actions";
import { LogoMark } from "@/components/logo";

const NAV: { href: string; label: string; permission?: Permission }[] = [
  { href: "/rstmc", label: "Overview" },
  { href: "/rstmc/cases", label: "Cases", permission: "content.read" },
  { href: "/rstmc/submissions", label: "Submissions", permission: "submissions.read" },
  { href: "/rstmc/documents", label: "Document index", permission: "documents.edit" },
  { href: "/rstmc/mcp", label: "Master MCP / AI connections", permission: "integrations.read" },
  { href: "/rstmc/users", label: "People & roles", permission: "users.manage" },
  { href: "/rstmc/sessions", label: "Sessions", permission: "security.read" },
  { href: "/rstmc/audit", label: "Audit log", permission: "audit.read" },
  { href: "/rstmc/health", label: "Health & configuration", permission: "security.read" },
];

export default async function PanelLayout({ children }: { children: React.ReactNode }) {
  const session = await getSession();
  if (!session) redirect("/rstmc/login");
  if (!session.mfaVerified) redirect(session.totpEnrolled ? "/rstmc/login/mfa" : "/rstmc/login/setup");

  const permitted = new Set(permissionsForRole(session.role));
  const visible = NAV.filter((item) => !item.permission || permitted.has(item.permission));

  return (
    <div className="admin-shell">
      <nav className="admin-nav" aria-label="Control panel">
        <div style={{ display: "flex", alignItems: "center", gap: "0.5rem", marginBottom: "0.75rem" }}>
          <LogoMark />
          <div style={{ lineHeight: 1.1 }}>
            <div style={{ fontWeight: 600, fontSize: "0.9rem" }}>Unheard India</div>
            <div className="small muted" style={{ fontSize: "0.7rem" }}>Control panel</div>
          </div>
        </div>
        {visible.map((item) => (
          <Link key={item.href} href={item.href}>
            {item.label}
          </Link>
        ))}
        <div style={{ marginTop: "auto", display: "grid", gap: "0.5rem", paddingTop: "1rem" }}>
          <div className="small muted">
            {session.displayName}
            <br />
            <span style={{ fontSize: "0.7rem" }}>{ROLE_LABELS[session.role]}</span>
          </div>
          <form action={logoutAction}>
            <button className="btn btn-secondary btn-sm" type="submit" style={{ width: "100%" }}>
              Sign out
            </button>
          </form>
          <Link href="/" className="small muted" style={{ fontSize: "0.75rem" }}>
            ← Public archive
          </Link>
        </div>
      </nav>
      <main className="admin-main">{children}</main>
    </div>
  );
}
