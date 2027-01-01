'use client';

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { ChevronDown, Menu, Search, X } from 'lucide-react';
import type { UiDictionary } from '@/lib/i18n';
import type { Locale } from '@/lib/types';
import { BrandMedallionMark } from './IndianIcons';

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
      <div className="mx-auto max-w-[1440px] px-3 sm:px-6 lg:px-10 h-[70px] sm:h-[72px] flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-4 lg:gap-7 min-w-0 shrink">
          <Link
            href="/"
            className="flex items-center gap-2 sm:gap-3 whitespace-nowrap group min-h-[44px] min-w-0"
            aria-label={dict.brandName}
          >
            <span className="transition-transform duration-300 group-hover:rotate-12 shrink-0">
              <BrandMedallionMark className="w-9 h-9 sm:w-10 sm:h-10" />
            </span>
            <span className="flex flex-col leading-none min-w-0">
              <span className="font-display text-lg sm:text-[1.45rem] font-bold tracking-[-0.02em] text-ink truncate">
                {dict.brandName}
              </span>
              <span className="text-[11px] font-sans text-ink-muted hidden sm:block mt-0.5">
                {locale === 'hi' ? 'जनहित खोजी अभिलेखागार' : 'Public-interest archive'}
              </span>
            </span>
          </Link>

          <nav aria-label="Primary" className="hidden lg:flex items-center gap-1">
            {primaryLinks.map((item) => {
              const active = pathname === item.href || pathname.startsWith(`${item.href}/`);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? 'page' : undefined}
                  className={`px-3.5 py-2 text-sm whitespace-nowrap rounded-full transition-colors min-h-[40px] inline-flex items-center ${
                    active
                      ? 'bg-[#0F1E3D] text-[#FBF4E8] font-semibold'
                      : 'text-ink-secondary hover:text-saffron hover:bg-bg-subtle'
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
                className="px-3.5 py-2 text-sm whitespace-nowrap text-ink-secondary hover:text-saffron hover:bg-bg-subtle rounded-full min-h-[40px] inline-flex items-center gap-1 transition-colors"
              >
                {dict.nav.more}
                <ChevronDown className="w-4 h-4" aria-hidden="true" />
              </button>
              {indexOpen ? (
                <div
                  id="header-index-panel"
                  className="absolute left-0 top-full mt-2 w-60 bg-[#0F1E3D] text-[#FBF4E8] border border-[#FBBF24]/30 p-2.5 shadow-[var(--shadow-card-hover)] rounded-2xl z-50"
                >
                  <ul className="space-y-0.5">
                    {expandedLinks.map((item) => (
                      <li key={item.href}>
                        <Link
                          href={item.href}
                          onClick={() => setIndexOpen(false)}
                          className="block px-3.5 py-2 text-sm text-[#D6DCEB] hover:text-[#1B1424] hover:bg-[#FBBF24] rounded-full transition-colors font-medium"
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

        <div className="flex items-center gap-2 sm:gap-3 min-w-0 shrink-0 lg:flex-1 justify-end">
          <form onSubmit={handleSearch} role="search" className="hidden md:flex items-center w-full max-w-xs lg:max-w-sm">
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
                className="w-full h-11 pl-10 pr-4 text-sm bg-bg border border-rule-strong rounded-full text-ink placeholder:text-ink-muted focus:border-saffron-vivid transition-colors"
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
              className="relative inline-flex items-center w-[66px] sm:w-[74px] h-10 sm:h-11 px-1 rounded-full border border-[#0F1E3D]/30 bg-bg-subtle shrink-0 transition-colors"
            >
              <span
                className={`inline-flex items-center justify-center w-8 h-8 sm:w-9 sm:h-9 rounded-full text-xs font-bold transition-transform ${
                  locale === 'hi'
                    ? 'translate-x-[24px] sm:translate-x-[28px] bg-[#9E2F10] text-[#FFFFFF]'
                    : 'translate-x-0 bg-[#0F1E3D] text-[#FBBF24]'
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
            className="lg:hidden inline-flex items-center justify-center gap-1.5 w-10 h-10 sm:w-auto sm:px-4 sm:h-11 border border-[#0F1E3D]/30 rounded-full text-sm font-semibold text-ink bg-bg-subtle hover:bg-bg-muted shrink-0"
          >
            {menuOpen ? <X className="w-4 h-4" aria-hidden="true" /> : <Menu className="w-4 h-4" aria-hidden="true" />}
            <span className="hidden sm:inline">{dict.nav.menu}</span>
          </button>
        </div>
      </div>

      {menuOpen ? (
        <div id="mobile-nav-drawer" className="lg:hidden border-t border-rule bg-bg-elevated px-4 py-5 space-y-5 shadow-[var(--shadow-card-hover)]">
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
              className="h-11 px-5 bg-[#C83E17] text-[#FBF4E8] text-sm font-semibold rounded-full whitespace-nowrap shrink-0 hover:bg-saffron transition-colors"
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
                className="px-4 py-2.5 text-sm font-medium text-ink-secondary hover:text-[#FBF4E8] hover:bg-[#0F1E3D] rounded-full min-h-[44px] flex items-center transition-colors"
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
