import type { Metadata, Viewport } from 'next';
import { Eczar, IBM_Plex_Mono, Noto_Sans_Devanagari, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { getRequestLocale } from '@/lib/server-locale';
import { DICTIONARY } from '@/lib/i18n';
import { SiteHeader } from '@/components/SiteHeader';
import { SiteFooter } from '@/components/SiteFooter';
import { DemoBanner } from '@/components/DemoBanner';
import { getDataSourceBanner } from '@/server/dal';

// Rosetta's Eczar unifies high-contrast Indian Devanagari and Latin display authority.
const eczar = Eczar({
  subsets: ['latin', 'devanagari'],
  weight: ['500', '600', '700', '800'],
  variable: '--font-eczar',
  display: 'swap',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-jakarta',
  display: 'swap',
});

const devanagari = Noto_Sans_Devanagari({
  subsets: ['devanagari'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-devanagari',
  display: 'swap',
});

const plexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-plex-mono',
  display: 'swap',
});

const APP_URL = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000';

export const metadata: Metadata = {
  metadataBase: new URL(APP_URL),
  title: {
    default: 'Unheard India | Public-Interest Investigative Archive',
    template: '%s | Unheard India',
  },
  description:
    'A neutral, source-backed public-interest archive documenting significant incidents, inquiries, court proceedings, documents, and outcomes across India.',
  openGraph: {
    type: 'website',
    siteName: 'Unheard India',
    title: 'Unheard India | Public-Interest Investigative Archive',
    description:
      'Connecting events, people, places, primary documents, and branching case timelines across India.',
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
};

// Defaults to light paper theme per specification Section 2.8 unless user manually persisted dark.
const themeBootstrapScript = `
(function() {
  try {
    var saved = localStorage.getItem('ui_theme');
    var theme = saved === 'dark' ? 'dark' : 'light';
    document.documentElement.setAttribute('data-theme', theme);
    var meta = document.querySelector('meta[name="color-scheme"]');
    if (meta) meta.setAttribute('content', theme);
  } catch (e) {
    document.documentElement.setAttribute('data-theme', 'light');
  }
})();
`;

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [locale, banner] = await Promise.all([getRequestLocale(), getDataSourceBanner()]);
  const dict = DICTIONARY[locale];

  return (
    <html
      lang={locale}
      data-theme="light"
      suppressHydrationWarning
      className={`${eczar.variable} ${jakarta.variable} ${devanagari.variable} ${plexMono.variable}`}
    >
      <head>
        <meta name="color-scheme" content="light" />
        <script dangerouslySetInnerHTML={{ __html: themeBootstrapScript }} />
      </head>
      <body className="min-h-screen flex flex-col bg-bg text-ink antialiased">
        <a href="#main-content" className="skip-link">
          {dict.skipToMain}
        </a>
        <SiteHeader locale={locale} dict={dict} />
        {banner.isDemoData ? <DemoBanner text={dict.demoBanner} /> : null}
        <main id="main-content" tabIndex={-1} className="flex-1 w-full">
          {children}
        </main>
        <SiteFooter locale={locale} dict={dict} />
      </body>
    </html>
  );
}
