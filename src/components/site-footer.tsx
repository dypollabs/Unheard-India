import Link from "next/link";
import { ThemeToggle } from "./theme-toggle";
import { t, type Locale } from "@/lib/i18n";

interface FooterProps {
  locale: Locale;
  theme: "light" | "dark";
  categories: { slug: string; nameEn: string }[];
  states: { code: string; nameEn: string; count: number }[];
  recent: { permanentId: string; title: string }[];
  contact: Record<string, string>;
  socialConfigured: boolean;
}

/**
 * Footer: about, archive navigation, contact, legal and the manual theme
 * toggle. Contact addresses and social accounts are configuration placeholders
 * until real details are supplied — the UI says so rather than inventing them.
 */
export function SiteFooter({ locale, theme, categories, states, recent, contact, socialConfigured }: FooterProps) {
  return (
    <footer className="site-footer">
      <div className="wrap">
        <div className="footer-top">
          <div className="footer-col">
            <h3>{t("footer.aboutTitle", locale)}</h3>
            <p className="footer-about">{t("footer.about", locale)}</p>
            <p className="small muted" style={{ marginTop: "0.75rem" }}>
              {t("footer.contactNote", locale)}
            </p>
            <div style={{ marginTop: "0.75rem", display: "grid", gap: "0.25rem", fontSize: "var(--text-sm)" }}>
              <a href={`mailto:${contact.corrections ?? "corrections@example.invalid"}`}>
                Corrections — <span className="mono">{contact.corrections ?? "not configured"}</span>
              </a>
              <a href={`mailto:${contact.general ?? "hello@example.invalid"}`}>
                General — <span className="mono">{contact.general ?? "not configured"}</span>
              </a>
            </div>
            {!socialConfigured ? (
              <p className="small" style={{ marginTop: "0.75rem", color: "var(--ink-muted)" }}>
                Social channels: not connected. No accounts are published until verified.
              </p>
            ) : null}
          </div>

          <div className="footer-col">
            <h3>Archive</h3>
            <ul>
              <li><Link href="/archive">{t("nav.archive", locale)}</Link></li>
              <li><Link href="/timeline">{t("nav.timeline", locale)}</Link></li>
              <li><Link href="/year">{t("nav.yearArchive", locale)}</Link></li>
              <li><Link href="/people">{t("nav.people", locale)}</Link></li>
              <li><Link href="/documents">{t("nav.documents", locale)}</Link></li>
              <li><Link href="/network">{t("nav.network", locale)}</Link></li>
              <li><Link href="/insights">{t("nav.insights", locale)}</Link></li>
            </ul>
            <h3 style={{ marginTop: "1rem" }}>Categories</h3>
            <ul>
              {categories.slice(0, 6).map((c) => (
                <li key={c.slug}>
                  <Link href={`/archive?category=${c.slug}`}>{c.nameEn}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h3>States &amp; territories</h3>
            <ul>
              {states.map((s) => (
                <li key={s.code}>
                  <Link href={`/states/${s.code.toLowerCase().replace("in-", "")}`}>
                    {s.nameEn} <span className="mono muted">({s.count})</span>
                  </Link>
                </li>
              ))}
              <li><Link href="/states">{t("common.viewAll", locale)} →</Link></li>
            </ul>
            <h3 style={{ marginTop: "1rem" }}>Recent cases</h3>
            <ul>
              {recent.map((c) => (
                <li key={c.permanentId}>
                  <Link href={`/case/${c.permanentId.replace(/^#/, "")}`}>{c.title}</Link>
                </li>
              ))}
            </ul>
          </div>

          <div className="footer-col">
            <h3>Institution</h3>
            <ul>
              <li><Link href="/methodology">{t("nav.methodology", locale)}</Link></li>
              <li><Link href="/legal">{t("nav.legal", locale)}</Link></li>
              <li><Link href="/legal#privacy">Privacy policy</Link></li>
              <li><Link href="/legal#terms">Terms of use</Link></li>
              <li><Link href="/legal#corrections">Corrections policy</Link></li>
              <li><Link href="/contact">{t("nav.contact", locale)}</Link></li>
              <li><Link href="/faq">{t("nav.faq", locale)}</Link></li>
              <li><Link href="/sitemap">{t("nav.sitemap", locale)}</Link></li>
            </ul>
          </div>
        </div>

        <div className="footer-bottom">
          <span>
            © {new Date().getFullYear()} Unheard India. Records are published for public interest; source rights remain
            with their publishers.
          </span>
          <div style={{ display: "flex", gap: "0.75rem", alignItems: "center", flexWrap: "wrap" }}>
            <span>{t("footer.theme", locale)}</span>
            <ThemeToggle initial={theme} />
          </div>
        </div>
      </div>
    </footer>
  );
}
