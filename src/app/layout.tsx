import type { Metadata, Viewport } from "next";
import { cookies } from "next/headers";
import "./globals.css";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { localeFromCookies, LOCALE_COOKIE, DEFAULT_LOCALE } from "@/lib/i18n";
import { getFooterData } from "@/lib/queries";
import { config } from "@/lib/env";

export const metadata: Metadata = {
  metadataBase: new URL(config.siteUrl),
  title: {
    default: "Unheard India — a public-interest case archive",
    template: "%s — Unheard India",
  },
  description:
    "An evidence-led public archive documenting Indian cases, investigations, court proceedings and their consequences — with sources, chronology and uncertainty stated.",
  openGraph: {
    type: "website",
    siteName: "Unheard India",
    locale: "en_IN",
    url: config.siteUrl,
  },
  twitter: { card: "summary_large_image" },
  robots: { index: true, follow: true },
  alternates: { canonical: "/" },
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#fbf8f2" },
    { media: "(prefers-color-scheme: dark)", color: "#14140f" },
  ],
};

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const cookieStore = await cookies();
  const locale = localeFromCookies(cookieStore.get(LOCALE_COOKIE)?.value) ?? DEFAULT_LOCALE;
  const theme = cookieStore.get("ui-theme")?.value === "dark" ? "dark" : "light";

  let footer: Awaited<ReturnType<typeof getFooterData>> | null = null;
  try {
    footer = await getFooterData();
  } catch {
    // The shell must still render if the database is unreachable; the page body
    // owns the error state and the footer degrades to navigation only.
    footer = null;
  }

  return (
    <html lang={locale} data-theme={theme} suppressHydrationWarning>
      <body>
        <a className="skip-link" href="#main">
          Skip to content
        </a>
        <SiteHeader locale={locale} />
        <main id="main" className="page-enter">
          {children}
        </main>
        {footer ? (
          <SiteFooter
            locale={locale}
            theme={theme}
            categories={footer.categories}
            states={footer.states}
            recent={footer.recent}
            contact={footer.settings.contact}
            socialConfigured={footer.settings.social.links.length > 0}
          />
        ) : null}
      </body>
    </html>
  );
}
