'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Moon, Sun } from 'lucide-react';
import type { UiDictionary } from '@/lib/i18n';
import type { Locale } from '@/lib/types';

interface SiteFooterProps {
  locale: Locale;
  dict: UiDictionary;
}

function subscribeTheme(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  return () => observer.disconnect();
}

function getThemeSnapshot(): 'light' | 'dark' {
  return document.documentElement.getAttribute('data-theme') === 'dark' ? 'dark' : 'light';
}

function getServerThemeSnapshot(): 'light' | 'dark' {
  return 'light';
}

export function SiteFooter({ locale, dict }: SiteFooterProps) {
  const theme = useSyncExternalStore(subscribeTheme, getThemeSnapshot, getServerThemeSnapshot);

  function toggleTheme() {
    const next = theme === 'light' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', next);
    const meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', next);
    try {
      localStorage.setItem('ui_theme', next);
    } catch {
      // Storage may be blocked in strict browsing contexts.
    }
  }

  return (
    <footer className="w-full bg-bg-subtle border-t border-rule mt-20">
      <div className="tricolour-thread" aria-hidden="true" />
      <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-14">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
          <div className="lg:col-span-4 space-y-4">
            <h2 className="font-display text-2xl font-semibold text-ink">{dict.footer.aboutHeading}</h2>
            <p className="text-sm leading-relaxed text-ink-secondary max-w-md">{dict.footer.aboutBody}</p>
            <p className="text-xs text-ink-muted">{dict.footer.languageHint}</p>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-sans text-sm font-semibold text-ink">{dict.footer.archiveCol}</h3>
            <ul className="space-y-2 text-sm text-ink-secondary">
              <li><Link href="/archive" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.archive}</Link></li>
              <li><Link href="/categories" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.categories}</Link></li>
              <li><Link href="/states" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.states}</Link></li>
              <li><Link href="/timeline" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.timeline}</Link></li>
              <li><Link href="/insights" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.insights}</Link></li>
              <li><Link href="/status" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.status}</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-3 space-y-3">
            <h3 className="font-sans text-sm font-semibold text-ink">{dict.footer.referenceCol}</h3>
            <ul className="space-y-2 text-sm text-ink-secondary">
              <li><Link href="/people" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.people}</Link></li>
              <li><Link href="/documents" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.documents}</Link></li>
              <li><Link href="/methodology" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.methodology}</Link></li>
              <li><Link href="/submit" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.submit}</Link></li>
              <li><Link href="/faq" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.faq}</Link></li>
              <li><Link href="/search" className="hover:text-saffron underline-offset-4 hover:underline">Smart Search</Link></li>
            </ul>
          </div>

          <div className="lg:col-span-2 space-y-3">
            <h3 className="font-sans text-sm font-semibold text-ink">{dict.footer.legalCol}</h3>
            <ul className="space-y-2 text-sm text-ink-secondary">
              <li><Link href="/contact" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.contact}</Link></li>
              <li><Link href="/legal" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.legal}</Link></li>
              <li><Link href="/sitemap-page" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.sitemap}</Link></li>
              <li><Link href="/sitemap.xml" className="hover:text-saffron underline-offset-4 hover:underline">XML Sitemap</Link></li>
              <li><Link href="/rstmc" className="hover:text-saffron underline-offset-4 hover:underline">{dict.nav.admin}</Link></li>
            </ul>
          </div>
        </div>

        <div className="jali-rule my-10" aria-hidden="true" />

        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs text-ink-muted">{dict.footer.copyrightNote}</p>
            <p className="text-xs text-ink-muted">{dict.footer.illustrativeNote}</p>
            <p className="text-xs text-ink-muted" lang="en">
              {locale === 'hi'
                ? 'दिखाए गए संपादकीय चित्र प्रतीकात्मक कलाकृति हैं।'
                : 'Sample records use RFC 2606 example.invalid URLs until verified live sources are loaded.'}
            </p>
          </div>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={theme === 'light' ? `Switch to ${dict.footer.darkMode}` : `Switch to ${dict.footer.lightMode}`}
            className="inline-flex items-center gap-2.5 px-5 h-11 rounded-full border border-rule-strong bg-bg-elevated text-sm font-medium text-ink shadow-[var(--shadow-card)] hover:border-saffron-border hover:bg-saffron-soft/60 transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
          >
            {theme === 'light' ? (
              <>
                <span className="w-7 h-7 rounded-full bg-chakra-soft inline-flex items-center justify-center">
                  <Moon className="w-4 h-4 text-chakra-indigo" aria-hidden="true" />
                </span>
                <span>{dict.footer.darkMode}</span>
              </>
            ) : (
              <>
                <span className="w-7 h-7 rounded-full bg-saffron-soft inline-flex items-center justify-center">
                  <Sun className="w-4 h-4 text-saffron" aria-hidden="true" />
                </span>
                <span>{dict.footer.lightMode}</span>
              </>
            )}
          </button>
        </div>
      </div>
    </footer>
  );
}
