"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { LogoMark } from "./logo";
import { t, type Locale } from "@/lib/i18n";

interface NavItem {
  href: string;
  labelKey: string;
}

const primaryNav: NavItem[] = [
  { href: "/archive", labelKey: "nav.archive" },
  { href: "/states", labelKey: "nav.states" },
  { href: "/status", labelKey: "nav.status" },
  { href: "/insights", labelKey: "nav.insights" },
];

const moreNav: NavItem[] = [
  { href: "/people", labelKey: "nav.people" },
  { href: "/documents", labelKey: "nav.documents" },
  { href: "/timeline", labelKey: "nav.timeline" },
  { href: "/network", labelKey: "nav.network" },
  { href: "/year", labelKey: "nav.yearArchive" },
  { href: "/methodology", labelKey: "nav.methodology" },
  { href: "/sitemap", labelKey: "nav.sitemap" },
];

export function SiteHeader({ locale }: { locale: Locale }) {
  const pathname = usePathname();
  const [hidden, setHidden] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const lastY = useRef(0);
  const isHome = pathname === "/";

  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      setScrolled(y > 8);
      // Hide while scrolling down, reveal while scrolling up. Never hide near
      // the top, and never hide while a menu panel is open.
      if (!mobileOpen) {
        if (y > lastY.current && y > 140) setHidden(true);
        else if (y < lastY.current - 4 || y < 60) setHidden(false);
      }
      lastY.current = y;
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [mobileOpen]);

  useEffect(() => {
    setMobileOpen(false);
  }, [pathname]);

  return (
    <header
      className="site-header"
      data-hidden={hidden}
      data-scrolled={scrolled}
      onFocus={() => setHidden(false)}
    >
      <div className="wrap header-inner">
        <Link className="brand" href="/" aria-label={`${t("site.name", locale)} — ${t("nav.home", locale)}`}>
          <LogoMark />
          <span className="brand-text">
            <span className="brand-name">Unheard India</span>
            <span className="brand-sub">Public archive</span>
          </span>
        </Link>

        <nav className="nav" aria-label="Primary">
          {primaryNav.map((item) => (
            <Link
              key={item.href}
              className="nav-link"
              href={item.href}
              aria-current={pathname === item.href ? "page" : undefined}
            >
              {t(item.labelKey, locale)}
            </Link>
          ))}
          <details className="nav-more">
            <summary className="nav-link">
              {t("nav.explore", locale)}
              <span aria-hidden="true">▾</span>
            </summary>
            <div className="nav-more-panel">
              {moreNav.map((item) => (
                <Link key={item.href} href={item.href}>
                  {t(item.labelKey, locale)}
                </Link>
              ))}
              <Link href="/contact">{t("nav.contact", locale)}</Link>
              <Link href="/faq">{t("nav.faq", locale)}</Link>
              <Link href="/legal">{t("nav.legal", locale)}</Link>
            </div>
          </details>
        </nav>

        <div className="header-actions">
          <form className="header-search" action="/search" method="get" role="search">
            <label className="sr-only" htmlFor="site-search">
              {t("nav.search", locale)}
            </label>
            <input
              id="site-search"
              name="q"
              type="search"
              placeholder={t("search.placeholder", locale)}
              autoComplete="off"
              maxLength={120}
            />
            <button type="submit" aria-label={t("search.submit", locale)}>
              <SearchIcon />
            </button>
          </form>

          {/* Language toggle appears on the homepage only, per the brief, but
              the preference itself persists across the whole visit. */}
          {isHome ? <LanguageToggle locale={locale} /> : null}

          <button
            type="button"
            className="mobile-nav-toggle"
            aria-expanded={mobileOpen}
            aria-controls="mobile-panel"
            onClick={() => setMobileOpen((open) => !open)}
          >
            <MenuIcon />
            <span>{mobileOpen ? t("nav.close", locale) : t("nav.menu", locale)}</span>
          </button>
        </div>
      </div>

      <div className="mobile-panel" id="mobile-panel" data-open={mobileOpen}>
        <form className="header-search" action="/search" method="get" role="search" style={{ display: "flex", marginBottom: "0.75rem" }}>
          <label className="sr-only" htmlFor="mobile-search">
            {t("nav.search", locale)}
          </label>
          <input id="mobile-search" name="q" type="search" placeholder={t("search.placeholder", locale)} />
          <button type="submit" aria-label={t("search.submit", locale)}>
            <SearchIcon />
          </button>
        </form>
        <nav aria-label="Mobile">
          <Link href="/">{t("nav.home", locale)}</Link>
          {[...primaryNav, ...moreNav].map((item) => (
            <Link key={item.href} href={item.href}>
              {t(item.labelKey, locale)}
            </Link>
          ))}
          <Link href="/contact">{t("nav.contact", locale)}</Link>
          <Link href="/faq">{t("nav.faq", locale)}</Link>
          <Link href="/legal">{t("nav.legal", locale)}</Link>
        </nav>
        {isHome ? (
          <div style={{ marginTop: "1rem" }}>
            <LanguageToggle locale={locale} />
          </div>
        ) : null}
      </div>
    </header>
  );
}

function LanguageToggle({ locale }: { locale: Locale }) {
  const next = locale === "hi" ? "en" : "hi";
  return (
    <div className="lang-toggle" role="group" aria-label="Language / भाषा">
      <a
        href={`/api/lang?to=${next}&next=${encodeURIComponent("/")}`}
        aria-pressed={locale === "hi"}
        hrefLang={next}
        lang={next}
        title={next === "hi" ? "हिन्दी में देखें" : "View in English"}
      >
        {locale === "hi" ? "हिं" : "En"}
      </a>
    </div>
  );
}

function SearchIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <circle cx="9" cy="9" r="6" />
      <path d="m13.5 13.5 4 4" strokeLinecap="round" />
    </svg>
  );
}

function MenuIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden="true">
      <path d="M3 6h14M3 10h14M3 14h14" strokeLinecap="round" />
    </svg>
  );
}
