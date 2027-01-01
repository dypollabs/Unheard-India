'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import type { UiDictionary } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

interface SiteHeaderProps {
  locale: Locale;
  dict: UiDictionary;
}

export function SiteHeader({ locale, dict }: SiteHeaderProps) {
  const pathname = usePathname();
  const router = useRouter();
  const isHomepage = pathname === '/';
  const [hidden, setHidden] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [indexOpen, setIndexOpen] = useState(false);
  const [query, setQuery] = useState('');
  const lastYRef = useRef(0);

  // Hide solid navbar on scroll down, reveal on scroll up (Section 5.1).
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY;
      if (y > 96 && y > lastYRef.current + 6) {
        setHidden(true);
        setIndexOpen(false);
      } else if (y < lastYRef.current - 6 || y <= 40) {
        setHidden(false);
      }
      lastYRef.current = y;
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMenuOpen(false);
        setIndexOpen(false);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  function handleSearch(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = query.trim();
    const dest = trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : '/search';
    setMenuOpen(false);
    router.push(dest);
  }

  function handleToggleLocale() {
    const nextLocale: Locale = locale === 'en' ? 'hi' : 'en';
    document.cookie = `ui_locale=${nextLocale}; path=/; max-age=31536000; SameSite=Lax`;
    router.refresh();
  }

  const primaryLinks = [
    { href: '/archive', label: dict.nav.archive },
    { href: '/states', label: dict.nav.states },
    { href: '/timeline', label: dict.nav.timeline },
    { href: '/insights', label: dict.nav.insights },
  ];

  const expandedLinks = [
    { href: '/categories', label: dict.nav.categories },
    { href: '/status', label: dict.nav.status },
    { href: '/people', label: dict.nav.people },
    { href: '/documents', label: dict.nav.documents },
    { href: '/methodology', label: dict.nav.methodology },
    { href: '/submit', label: dict.nav.submit },
    { href: '/faq', label: dict.nav.faq },
    { href: '/contact', label: dict.nav.contact },
    { href: '/legal', label: dict.nav.legal },
    { href: '/sitemap-page', label: dict.nav.sitemap },
  ];

  return (
    <header
      className="site-header sticky top-0 z-40 w-full"
      data-hidden={hidden && !menuOpen ? 'true' : 'false'}
    >
      <div className="tricolour-thread" aria-hidden="true" />
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 h-16 flex items-center justify-between gap-4">
        <div className="flex items-center gap-6 min-w-0 shrink-0">
          <Link
            href="/"
            className="flex items-center gap-2.5 whitespace-nowrap group min-h-[44px]"
            aria-label={dict.brandName}
          >
            {/* Circular placeholder medallion with tricolour diagonal strokes until official logo is supplied */}
            <span className="w-9 h-9 rounded-full bg-saffron-soft border border-saffron-border/50 inline-flex items-center justify-center shrink-0 transition-transform group-hover:rotate-6">
              <svg
                width="18"
                height="18"
                viewBox="0 0 24 24"
                fill="none"
                aria-hidden="true"
              >
                <line x1="5" y1="19" x2="9" y2="5" stroke="var(--saffron-vivid)" strokeWidth="2.8" strokeLinecap="round" />
                <line x1="11" y1="19" x2="15" y2="5" stroke="var(--chakra-indigo)" strokeWidth="2.8" strokeLinecap="round" />
                <line x1="17" y1="19" x2="21" y2="5" stroke="var(--india-green-vivid)" strokeWidth="2.8" strokeLinecap="round" />
              </svg>
            </span>
            <span className="font-display text-lg sm:text-xl font-bold tracking-tight text-ink">
              {dict.brandName}
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-1.5">
            {primaryLinks.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`px-4 py-2 text-sm whitespace-nowrap rounded-full transition-colors min-h-[40px] inline-flex items-center ${
                    active
                      ? 'bg-saffron-soft text-saffron font-semibold border border-saffron-border/50'
                      : 'text-ink-secondary hover:text-ink hover:bg-bg-subtle'
                  }`}
                >
                  {item.label}
                </Link>
              );
            })}

            <div className="relative">
              <button
                type="button"
                onClick={() => setIndexOpen((v) => !v)}
                aria-expanded={indexOpen}
                aria-controls="header-index-panel"
                className="px-4 py-2 text-sm whitespace-nowrap text-ink-secondary hover:text-ink hover:bg-bg-subtle rounded-full min-h-[40px] inline-flex items-center gap-1 transition-colors"
              >
                {dict.nav.more}
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              </button>
              {indexOpen ? (
                <div
                  id="header-index-panel"
                  className="absolute left-0 top-full mt-2 w-60 bg-bg-elevated border border-rule p-2 shadow-[var(--shadow-card-hover)] rounded-2xl z-50"
                >
                  <ul className="space-y-0.5">
                    {expandedLinks.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setIndexOpen(false)}
                          className="block px-3.5 py-2 text-sm text-ink-secondary hover:text-saffron hover:bg-saffron-soft/70 rounded-full transition-colors"
                        >
                          {item.label}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              ) : null}
            </div>
          </nav>
        </div>

        <div className="flex items-center gap-2 sm:gap-3 min-w-0 flex-1 justify-end">
          <form onSubmit={handleSearch} role="search" className="hidden md:flex items-center w-full max-w-sm">
            <label htmlFor="header-search-input" className="sr-only">
              {dict.nav.searchPlaceholder}
            </label>
            <div className="relative flex items-center w-full">
              <Search className="w-4 h-4 text-saffron absolute left-4 pointer-events-none" aria-hidden="true" />
              <input
                id="header-search-input"
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={dict.nav.searchPlaceholder}
                className="w-full h-11 pl-10 pr-4 text-sm bg-bg border border-rule-strong rounded-full text-ink placeholder:text-ink-muted focus:border-chakra-vivid transition-colors"
              />
            </div>
          </form>

          {/* Language toggle displayed strictly on the homepage per Section 5.2 */}
          {isHomepage ? (
            <button
              type="button"
              onClick={handleToggleLocale}
              role="switch"
              aria-checked={locale === 'hi'}
              aria-label={locale === 'en' ? 'Switch site language to Hindi' : 'Switch site language to English'}
              className="relative inline-flex items-center w-[72px] h-11 px-1 rounded-full border border-saffron-border/70 bg-saffron-soft shrink-0 transition-colors"
            >
              <span
                className={`inline-flex items-center justify-center w-8 h-8 rounded-full text-xs font-bold shadow-sm transition-transform ${
                  locale === 'hi'
                    ? 'translate-x-[30px] bg-saffron-vivid text-white'
                    : 'translate-x-0 bg-chakra-indigo text-white'
                }`}
              >
                {locale === 'hi' ? 'हिं' : 'En'}
              </span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-expanded={menuOpen}
            aria-controls="mobile-nav-drawer"
            aria-label={menuOpen ? dict.nav.closeMenu : dict.nav.menu}
            className="lg:hidden inline-flex items-center gap-1.5 px-4 h-11 border border-rule-strong rounded-full text-sm font-medium text-ink bg-bg-subtle hover:bg-bg-muted shrink-0"
          >
            {menuOpen ? <X className="w-4 h-4" aria-hidden="true" /> : <Menu className="w-4 h-4" aria-hidden="true" />}
            <span>{dict.nav.menu}</span>
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div id="mobile-nav-drawer" className="lg:hidden border-t border-rule bg-bg-elevated px-4 py-5 space-y-5 shadow-[var(--shadow-card)]">
          <form onSubmit={handleSearch} role="search" className="flex items-center gap-2">
            <label htmlFor="mobile-search-input" className="sr-only">
              {dict.nav.searchPlaceholder}
            </label>
            <input
              id="mobile-search-input"
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={dict.nav.searchPlaceholder}
              className="flex-1 min-w-0 h-11 px-4 text-base bg-bg border border-rule-strong rounded-full text-ink placeholder:text-ink-muted"
            />
            <button
              type="submit"
              className="h-11 px-5 bg-saffron-vivid text-white text-sm font-semibold rounded-full whitespace-nowrap shrink-0 hover:bg-saffron transition-colors"
            >
              {dict.nav.searchButton}
            </button>
          </form>

          <nav aria-label="Mobile" className="grid grid-cols-2 gap-1.5">
            {[...primaryLinks, ...expandedLinks].map((item) => (
              <Link
                key={item.href}
                href={item.href}
                onClick={() => setMenuOpen(false)}
                className="px-4 py-2.5 text-sm font-medium text-ink-secondary hover:text-saffron hover:bg-saffron-soft/70 rounded-full min-h-[44px] flex items-center transition-colors"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>
      ) : null}
    </header>
  );
}
