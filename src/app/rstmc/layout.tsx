import type { Metadata } from "next";

/**
 * Admin shell wrapper. Everything under /rstmc is private: excluded from
 * indexing, never cached publicly, and never linked from public navigation.
 * The URL is not a security boundary — authorisation happens server-side.
 */
export const metadata: Metadata = {
  title: { default: "Control panel", template: "%s — Unheard India control panel" },
  robots: { index: false, follow: false, nocache: true },
};

export default function AdminRootLayout({ children }: { children: React.ReactNode }) {
  return <div className="admin-body">{children}</div>;
}
