"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { CaseCard } from "@/lib/queries";
import { t, type Locale } from "@/lib/i18n";
import { CaseId } from "./case-id";
import { StatusBadge } from "./badges";
import { formatDate } from "@/lib/format";

/**
 * Homepage hero: static editorial composition with subtle motion.
 *
 * Featured items are navigated manually (arrows, dots, keyboard) and never
 * rotate automatically. The photograph is presented with its caption below —
 * no text is laid over the image.
 */
export function Hero({
  items,
  stats,
  locale,
}: {
  items: CaseCard[];
  stats: { publishedCases: number; timelineEvents: number; statesCovered: number };
  locale: Locale;
}) {
  const [index, setIndex] = useState(0);
  const total = Math.max(items.length, 1);
  const active = items[index] ?? items[0];

  function go(delta: number) {
    setIndex((current) => (current + delta + total) % total);
  }

  return (
    <section className="hero" aria-labelledby="hero-title">
      <div className="wrap hero-grid">
        <div>
          <p className="eyebrow">{t("home.hero.eyebrow", locale)}</p>
          <h1 className="hero-title" id="hero-title">
            {t("home.hero.title", locale)}
          </h1>
          <p className="hero-intro">{t("home.hero.intro", locale)}</p>
          <div className="hero-meta">
            <span>
              <strong>{stats.publishedCases}</strong> published cases
            </span>
            <span>
              <strong>{stats.timelineEvents}</strong> timeline events
            </span>
            <span>
              <strong>{stats.statesCovered}</strong> states &amp; territories
            </span>
          </div>
          <div style={{ marginTop: "1.5rem", display: "flex", gap: "0.6rem", flexWrap: "wrap" }}>
            <Link className="btn" href="/archive">
              {t("nav.archive", locale)}
            </Link>
            <Link className="btn btn-secondary" href="/methodology">
              {t("nav.methodology", locale)}
            </Link>
          </div>
        </div>

        {active ? (
          <div>
            <figure style={{ margin: 0 }}>
              <div className="hero-media">
                {active.coverImageUrl ? (
                  <Image
                    src={active.coverImageUrl}
                    alt={active.coverImageAlt ?? "Illustrative cover image"}
                    fill
                    sizes="(max-width: 900px) 100vw, 620px"
                    priority
                  />
                ) : null}
              </div>
              <figcaption className="hero-caption">
                <span>
                  <Link href={`/case/${active.permanentId.replace(/^#/, "")}`} style={{ fontWeight: 600, color: "var(--ink)" }}>
                    {locale === "hi" && active.titleHi ? active.titleHi : active.titleEn}
                  </Link>
                  {" · "}
                  <span className="mono">{formatDate(active.startedOn)}</span>
                </span>
                <span>{active.coverIsIllustrative ? t("common.illustrative", locale) : active.coverImageCredit ?? ""}</span>
              </figcaption>
            </figure>

            <div className="hero-controls">
              <button
                type="button"
                className="icon-button"
                onClick={() => go(-1)}
                aria-label="Previous featured case"
                aria-controls="hero-featured"
              >
                ←
              </button>
              <button
                type="button"
                className="icon-button"
                onClick={() => go(1)}
                aria-label="Next featured case"
                aria-controls="hero-featured"
              >
                →
              </button>
              <span className="small muted" id="hero-featured" aria-live="polite">
                {index + 1} of {total}
              </span>
              <div className="hero-dots" role="tablist" aria-label="Featured cases">
                {items.map((item, i) => (
                  <button
                    key={item.id}
                    type="button"
                    role="tab"
                    aria-selected={i === index}
                    aria-current={i === index}
                    aria-label={item.titleEn}
                    className="hero-dot"
                    onClick={() => setIndex(i)}
                  />
                ))}
              </div>
            </div>

            <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", marginTop: "0.4rem", flexWrap: "wrap" }}>
              <CaseId id={active.permanentId} />
              <StatusBadge status={active.status} locale={locale} />
            </div>
          </div>
        ) : null}
      </div>
    </section>
  );
}
