import Image from "next/image";
import Link from "next/link";
import type { CaseCard as CaseCardData } from "@/lib/queries";
import { t, type Locale } from "@/lib/i18n";
import { formatDate, yearOf } from "@/lib/format";
import { CaseId } from "./case-id";
import { DemoBadge, StatusBadge } from "./badges";
import { stateName } from "@/lib/india";

type Variant = "grid" | "featured-main" | "featured-side" | "list";

/**
 * Editorial case card. Text is never overlaid on the photograph; captions and
 * metadata sit below it. On desktop hover a data-driven milestone strip appears,
 * showing only milestones the record actually contains — an unresolved case
 * ends on its current status rather than pretending to be completed.
 */
export function CaseCard({
  item,
  locale,
  variant = "grid",
  priority = false,
}: {
  item: CaseCardData;
  locale: Locale;
  variant?: Variant;
  priority?: boolean;
}) {
  const title = locale === "hi" && item.titleHi ? item.titleHi : item.titleEn;
  const summary = locale === "hi" && item.summaryHi ? item.summaryHi : item.summaryEn;
  const href = `/case/${item.permanentId.replace(/^#/, "")}`;
  const places = [
    ...new Set([...(item.cityNames ?? []), ...(item.stateCodes ?? []).map((code) => stateName(code))]),
  ].slice(0, 3);
  const sizes =
    variant === "featured-main"
      ? "(max-width: 900px) 100vw, 620px"
      : variant === "featured-side"
        ? "(max-width: 900px) 120px, 160px"
        : "(max-width: 640px) 100vw, (max-width: 1080px) 50vw, 380px";

  const started = item.milestones.started;
  const currentKind = item.status?.kind ?? "other";

  return (
    <article className="case-card">
      <div className="case-card-media">
        {item.coverImageUrl ? (
          <Image
            src={item.coverImageUrl}
            alt={item.coverImageAlt ?? `Illustrative cover for ${item.titleEn}`}
            fill
            sizes={sizes}
            priority={priority}
            loading={priority ? undefined : "lazy"}
            style={{ objectFit: "cover" }}
          />
        ) : (
          <div style={{ height: "100%", display: "grid", placeItems: "center", color: "var(--ink-faint)", fontSize: "0.75rem" }}>
            No cover image
          </div>
        )}
      </div>

      <div className="case-card-body">
        <div className="case-card-kicker">
          {item.category ? <span>{item.category.nameEn}</span> : null}
          {item.isDemo ? <DemoBadge locale={locale} /> : null}
        </div>
        <h3 className="case-card-title">
          <Link href={href}>{title}</Link>
        </h3>
        {variant !== "featured-side" ? <p className="case-card-summary">{summary}</p> : null}
        <div className="case-card-foot">
          <span style={{ display: "inline-flex", gap: "0.4rem", alignItems: "center", flexWrap: "wrap" }}>
            <CaseId id={item.permanentId} linked={false} />
            <StatusBadge status={item.status} locale={locale} />
          </span>
          <span className="mono">{yearOf(item.lastEventOn ?? item.startedOn) ?? "—"}</span>
        </div>
        {places.length ? <p className="small muted" style={{ margin: 0 }}>{places.join(" · ")}</p> : null}
      </div>

      <div className="case-hover" aria-hidden="true">
        <ol>
          <li>
            <span className="label">{t("card.started", locale)}</span>
            <span className="value">
              {started ? `${formatDate(started.date)} — ${started.title}` : formatDate(item.startedOn)}
            </span>
          </li>
          {item.milestones.major ? (
            <li>
              <span className="label">{t("card.development", locale)}</span>
              <span className="value">
                {formatDate(item.milestones.major.date)} — {item.milestones.major.title}
              </span>
            </li>
          ) : null}
          <li>
            <span className="label">{t("card.current", locale)}</span>
            <span className="value">
              {item.status?.nameEn ?? "—"}
              {currentKind === "ongoing" || currentKind === "unresolved" || currentKind === "under_review"
                ? " — no documented conclusion"
                : ""}
            </span>
          </li>
        </ol>
      </div>
    </article>
  );
}

export function CaseCardListRow({ item, locale }: { item: CaseCardData; locale: Locale }) {
  const title = locale === "hi" && item.titleHi ? item.titleHi : item.titleEn;
  return (
    <article className="case-card" style={{ flexDirection: "row" }}>
      <div style={{ position: "relative", width: 132, flexShrink: 0 }}>
        {item.coverImageUrl ? (
          <Image src={item.coverImageUrl} alt={item.coverImageAlt ?? ""} fill sizes="132px" style={{ objectFit: "cover" }} />
        ) : null}
      </div>
      <div className="case-card-body">
        <div className="case-card-kicker">
          <span>{item.category?.nameEn ?? "Uncategorised"}</span>
          <span>·</span>
          <span className="mono">{formatDate(item.startedOn)}</span>
        </div>
        <h3 className="case-card-title">
          <Link href={`/case/${item.permanentId.replace(/^#/, "")}`}>{title}</Link>
        </h3>
        <p className="case-card-summary">{item.summaryEn}</p>
        <div className="case-card-foot">
          <CaseId id={item.permanentId} linked={false} />
          <StatusBadge status={item.status} locale={locale} />
        </div>
      </div>
    </article>
  );
}
