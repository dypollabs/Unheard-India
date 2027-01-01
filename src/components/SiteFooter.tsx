'use client';

import { useSyncExternalStore } from 'react';
import Link from 'next/link';
import { Moon, Sun } from 'lucide-react';
import type { UiDictionary } from '@/lib/i18n';
import type { Locale } from '@/lib/types';
import { ArchitecturalFrieze } from './IndianMotifs';
import { BrandMedallionMark } from './IndianIcons';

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
    <footer className="w-full relative overflow-x-clip">
      <ArchitecturalFrieze topColor="var(--bg)" bottomColor="#0B1324" accentColor="#FBBF24" variant="arch" />
      <div className="w-full bg-[#0B1324] text-[#FBF4E8] pt-14 pb-12 relative overflow-hidden">
        {/* Oversized architectural backdrop masthead */}
        <div
          aria-hidden="true"
          className="pointer-events-none select-none font-display font-extrabold text-[clamp(4rem,13vw,11rem)] leading-none text-[#FBF4E8]/[0.035] tracking-tight whitespace-nowrap absolute -bottom-6 left-1/2 -translate-x-1/2"
        >
          {locale === 'hi' ? 'अनहर्ड इंडिया' : 'UNHEARD INDIA'}
        </div>

        <div className="relative mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-10">
            <div className="lg:col-span-4 space-y-4">
              <div className="flex items-center gap-3">
                <BrandMedallionMark className="w-11 h-11 shrink-0" />
                <h2 className="font-display text-2xl sm:text-3xl font-bold text-[#FBF4E8]">{dict.footer.aboutHeading}</h2>
              </div>
              <p className="text-sm leading-relaxed text-[#CBD5E6] max-w-md">{dict.footer.aboutBody}</p>
              <p className="text-xs text-[#FBBF24]">{dict.footer.languageHint}</p>
            </div>

            <div className="lg:col-span-3 space-y-3">
              <h3 className="font-sans text-sm font-bold text-[#FBBF24]">{dict.footer.archiveCol}</h3>
              <ul className="space-y-2.5 text-sm text-[#CBD5E6]">
                <li><Link href="/archive" className="hover:text-[#FBBF24] underline-offset-4 hover:underline transition-colors">{dict.nav.archive}</Link></li>
                <li><Link href="/categories" className="hover:text-[#FBBF24] underline-offset-4 hover:underline transition-colors">{dict.nav.categories}</Link></li>
                <li><Link href="/states" className="hover:text-[#FBBF24] underline-offset-4 hover:underline transition-colors">{dict.nav.states}</Link></li>
                <li><Link href="/timeline" className="hover:text-[#FBBF24] underline-offset-4 hover:underline transition-colors">{dict.nav.timeline}</Link></li>
                <li><Link href="/insights" className="hover:text-[#FBBF24] underline-offset-4 hover:underline transition-colors">{dict.nav.insights}</Link></li>
                <li><Link href="/status" className="hover:text-[#FBBF24] underline-offset-4 hover:underline transition-colors">{dict.nav.status}</Link></li>
              </ul>
            </div>

            <div className="lg:col-span-3 space-y-3">
              <h3 className="font-sans text-sm font-bold text-[#5EEAD4]">{dict.footer.referenceCol}</h3>
              <ul className="space-y-2.5 text-sm text-[#CBD5E6]">
                <li><Link href="/people" className="hover:text-[#5EEAD4] underline-offset-4 hover:underline transition-colors">{dict.nav.people}</Link></li>
                <li><Link href="/documents" className="hover:text-[#5EEAD4] underline-offset-4 hover:underline transition-colors">{dict.nav.documents}</Link></li>
                <li><Link href="/methodology" className="hover:text-[#5EEAD4] underline-offset-4 hover:underline transition-colors">{dict.nav.methodology}</Link></li>
                <li><Link href="/submit" className="hover:text-[#5EEAD4] underline-offset-4 hover:underline transition-colors">{dict.nav.submit}</Link></li>
                <li><Link href="/faq" className="hover:text-[#5EEAD4] underline-offset-4 hover:underline transition-colors">{dict.nav.faq}</Link></li>
                <li><Link href="/search" className="hover:text-[#5EEAD4] underline-offset-4 hover:underline transition-colors">Smart Search</Link></li>
              </ul>
            </div>

            <div className="lg:col-span-2 space-y-3">
              <h3 className="font-sans text-sm font-bold text-[#FB923C]">{dict.footer.legalCol}</h3>
              <ul className="space-y-2.5 text-sm text-[#CBD5E6]">
                <li><Link href="/contact" className="hover:text-[#FB923C] underline-offset-4 hover:underline transition-colors">{dict.nav.contact}</Link></li>
                <li><Link href="/legal" className="hover:text-[#FB923C] underline-offset-4 hover:underline transition-colors">{dict.nav.legal}</Link></li>
                <li><Link href="/sitemap-page" className="hover:text-[#FB923C] underline-offset-4 hover:underline transition-colors">{dict.nav.sitemap}</Link></li>
                <li><Link href="/sitemap.xml" className="hover:text-[#FB923C] underline-offset-4 hover:underline transition-colors">XML Sitemap</Link></li>
                <li><Link href="/rstmc" className="hover:text-[#FB923C] underline-offset-4 hover:underline transition-colors">{dict.nav.admin}</Link></li>
              </ul>
            </div>
          </div>

          <div className="border-t border-[#FBF4E8]/15 mt-12 pt-8 flex flex-col sm:flex-row sm:items-center justify-between gap-5">
            <div className="space-y-1">
              <p className="text-xs text-[#CBD5E6]">{dict.footer.copyrightNote}</p>
              <p className="text-xs text-[#A9B5CE]">{dict.footer.illustrativeNote}</p>
              <p className="text-xs text-[#A9B5CE]" lang="en">
                {locale === 'hi'
                  ? 'दिखाए गए संपादकीय चित्र प्रतीकात्मक कलाकृति हैं।'
                  : 'Sample records use RFC 2606 example.invalid URLs until verified live sources are loaded.'}
              </p>
            </div>

            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === 'light' ? `Switch to ${dict.footer.darkMode}` : `Switch to ${dict.footer.lightMode}`}
              className="inline-flex items-center gap-2.5 px-5 h-11 rounded-full border border-[#FBBF24]/40 bg-[#13203B] text-sm font-semibold text-[#FBF4E8] hover:border-[#FBBF24] hover:bg-[#1A2B4D] transition-colors self-start sm:self-auto whitespace-nowrap shrink-0"
            >
              {theme === 'light' ? (
                <>
                  <span className="w-7 h-7 rounded-full bg-[#1E3A8A] inline-flex items-center justify-center">
                    <Moon className="w-4 h-4 text-[#FBBF24]" aria-hidden="true" />
                  </span>
                  <span>{dict.footer.darkMode}</span>
                </>
              ) : (
                <>
                  <span className="w-7 h-7 rounded-full bg-[#B83214] inline-flex items-center justify-center">
                    <Sun className="w-4 h-4 text-[#FBF4E8]" aria-hidden="true" />
                  </span>
                  <span>{dict.footer.lightMode}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
