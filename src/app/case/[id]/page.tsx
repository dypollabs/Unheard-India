import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { cookies } from "next/headers";
import { notFound } from "next/navigation";
import { CaseTimeline } from "@/components/case-timeline";
import { CaseExperience } from "@/components/case-experience";
import { CaseId } from "@/components/case-id";
import { ConfidenceBadge, DemoBadge, SensitivityBadge, StatusBadge } from "@/components/badges";
import { QrBlock } from "@/components/qr-block";
import { ShareRow } from "@/components/share-row";
import { getCaseDetail } from "@/lib/queries";
import { LOCALE_COOKIE, localeFromCookies, t } from "@/lib/i18n";
import { config } from "@/lib/env";
import { caseUrl } from "@/lib/ids";
import { formatDate, paragraphs, truncate } from "@/lib/format";
import { stateByCode } from "@/lib/india";

interface PageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { id } = await params;
  const detail = await getCaseDetail(id).catch(() => null);
  if (!detail) return { title: "Case not found" };
  const canonical = `/case/${detail.permanentId.replace(/^#/, "")}`;
  const description = truncate(detail.seoDescription ?? detail.summaryEn, 300);
  return {
    title: detail.seoTitle ?? `${detail.titleEn} (${detail.permanentId})`,
    description,
    alternates: {
      canonical,
      languages: { en: canonical, hi: `${canonical}?lang=hi` },
    },
    openGraph: {
      type: "article",
      title: `${detail.titleEn} — ${detail.permanentId}`,
      description,
      url: `${config.siteUrl}${canonical}`,
      images: detail.coverImageUrl ? [{ url: detail.coverImageUrl, alt: detail.coverImageAlt ?? detail.titleEn }] : undefined,
      publishedTime: detail.publishedAt ?? undefined,
      modifiedTime: detail.lastEditorialUpdate ?? undefined,
    },
    twitter: {
      card: "summary_large_image",
      title: `${detail.titleEn} — ${detail.permanentId}`,
      description,
    },
    robots: { index: true, follow: true },
  };
}

export default async function CasePage({ params }: PageProps) {
  const { id } = await params;
  const cookieStore = await cookies();
  const locale = localeFromCookies(cookieStore.get(LOCALE_COOKIE)?.value);
  const detail = await getCaseDetail(id);
  if (!detail) notFound();

  const title = locale === "hi" && detail.titleHi ? detail.titleHi : detail.titleEn;
  const summary = locale === "hi" && detail.summaryHi ? detail.summaryHi : detail.summaryEn;
  const body = locale === "hi" && detail.bodyHi ? detail.bodyHi : detail.bodyEn;
  const canonical = `${config.siteUrl}${detail.identity?.canonicalUrlPath ?? `/case/${detail.permanentId.replace(/^#/, "")}`}`;
  const hindiMissing = locale === "hi" && detail.translationStatus !== "verified";
  const states = [...new Set(detail.locations.map((l) => l.stateCode).filter(Boolean))] as string[];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Article",
        headline: detail.titleEn,
        alternativeHeadline: detail.titleHi ?? undefined,
        description: detail.summaryEn,
        datePublished: detail.publishedAt ?? undefined,
        dateModified: detail.lastEditorialUpdate ?? undefined,
        url: canonical,
        identifier: detail.permanentId,
        isAccessibleForFree: true,
        publisher: { "@type": "Organization", name: "Unheard India", url: config.siteUrl },
        about: detail.category ? { "@type": "Thing", name: detail.category.nameEn } : undefined,
        image: detail.coverImageUrl ? `${config.siteUrl}${detail.coverImageUrl}` : undefined,
        citation: detail.sources.map((s) => s.title),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: "Home", item: config.siteUrl },
          { "@type": "ListItem", position: 2, name: "Archive", item: `${config.siteUrl}/archive` },
          { "@type": "ListItem", position: 3, name: title, item: canonical },
        ],
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />

      <header className="case-header">
        <div className="wrap">
          <div className="case-header-top">
            <Link href="/archive">Archive</Link>
            <span aria-hidden="true">/</span>
            {detail.category ? <Link href={`/archive?category=${detail.category.slug}`}>{detail.category.nameEn}</Link> : <span>Uncategorised</span>}
            <span aria-hidden="true">/</span>
            <CaseId id={detail.permanentId} linked={false} />
            {detail.isDemo ? <DemoBadge locale={locale} /> : null}
          </div>

          <h1 className="case-title">{title}</h1>
          <p className="case-deck">{summary}</p>

          <div style={{ display: "flex", gap: "0.6rem", flexWrap: "wrap", alignItems: "center", marginTop: "1rem" }}>
            <StatusBadge status={detail.status} locale={locale} />
            <SensitivityBadge level={detail.sensitivity} locale={locale} />
            {detail.locations
              .filter((l) => l.kind === "state")
              .map((l) => (
                <Link className="chip" href={`/states/${(l.stateCode ?? "").toLowerCase().replace("in-", "")}`} key={l.id}>
                  {l.name}
                </Link>
              ))}
            <span className="small muted mono">
              {t("case.lastUpdated", locale)}: {formatDate(detail.lastEditorialUpdate)}
            </span>
          </div>

          <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", alignItems: "center", marginTop: "1rem" }}>
            <a className="btn btn-sm" href={`/exports/case/${detail.permanentId.replace(/^#/, "")}`}>
              {t("case.download", locale)}
            </a>
            <ShareRow url={canonical} title={detail.titleEn} caseId={detail.permanentId} />
            <Link className="btn btn-secondary btn-sm" href="/methodology#claims">
              How to read this record
            </Link>
          </div>

          {detail.coverImageUrl ? (
            <figure style={{ margin: 0 }}>
              <div className="case-hero-media">
                <Image
                  src={detail.coverImageUrl}
                  alt={detail.coverImageAlt ?? ""}
                  fill
                  sizes="(max-width: 900px) 100vw, 1100px"
                  priority
                  style={{ objectFit: "cover" }}
                />
              </div>
              <figcaption className="case-caption">
                <span>{detail.coverImageAlt}</span>
                <span>{detail.coverIsIllustrative ? "Illustrative image — not documentary evidence." : detail.coverImageCredit}</span>
                {detail.coverImageCredit ? <span>{detail.coverImageCredit}</span> : null}
              </figcaption>
            </figure>
          ) : null}
        </div>
      </header>

      <div className="wrap">
        {detail.isDemo ? (
          <p className="notice" data-tone="neutral" style={{ marginTop: "1.25rem" }}>
            <strong>{t("case.demoNotice", locale)}</strong> Nothing in this record describes a real person, incident or
            proceeding.
          </p>
        ) : null}
        {hindiMissing ? (
          <p className="notice" style={{ marginTop: "1.25rem" }} lang="hi">
            {t("case.hindiUnavailable", locale)} — <span lang="en">This record is currently available in English only.</span>
          </p>
        ) : null}

        <CaseExperience
          title={title}
          permanentId={detail.permanentId}
          locale={locale}
          events={detail.events}
          sources={detail.sources.map((s) => ({
            number: s.number,
            id: s.id,
            title: s.title,
            url: s.url,
            credibility: s.credibility,
            publisher: s.publisher,
          }))}
          branches={detail.branches}
        >
          <div className="case-layout">
            <div>
              <section className="case-section" id="overview" aria-labelledby="overview-heading">
                <h2 id="overview-heading">{t("case.overview", locale)}</h2>
                <div className="prose">
                  {paragraphs(body).map((paragraph) => (
                    <p key={paragraph.slice(0, 40)}>{paragraph}</p>
                  ))}
                  {!body ? <p className="muted">No editorial overview has been published for this record.</p> : null}
                </div>
              </section>

              <section className="case-section" id="timeline" aria-labelledby="timeline-heading">
                <h2 id="timeline-heading">
                  {t("case.timeline", locale)} — {detail.events.length} documented events
                </h2>
                <CaseTimeline events={detail.events} branches={detail.branches} locale={locale} />
              </section>

              <section className="case-section" id="locations" aria-labelledby="locations-heading">
                <h2 id="locations-heading">{t("case.locations", locale)}</h2>
                <p className="small muted">
                  A case may be documented in several places. These are the locations the record supports — no movement
                  or route is implied beyond what the chronology states.
                </p>
                <div className="table-scroll">
                  <table className="data-table">
                    <caption className="sr-only">Documented locations for this case</caption>
                    <thead>
                      <tr>
                        <th scope="col">Place</th>
                        <th scope="col">Type</th>
                        <th scope="col">State / territory</th>
                        <th scope="col">Role in record</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.locations.map((location) => (
                        <tr key={location.id}>
                          <td>
                            {location.kind === "state" ? (
                              <Link href={`/states/${(location.stateCode ?? "").toLowerCase().replace("in-", "")}`}>{location.name}</Link>
                            ) : (
                              location.name
                            )}
                          </td>
                          <td>{location.kind}</td>
                          <td>{location.stateCode ? stateByCode.get(location.stateCode)?.nameEn ?? location.stateCode : "—"}</td>
                          <td>{location.role ?? "—"}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                {states.length > 1 ? (
                  <p className="small" style={{ marginTop: "0.6rem" }}>
                    This record spans {states.length} states or territories. Follow it from the{" "}
                    <Link href="/states">state map</Link> or each state page below.
                  </p>
                ) : null}
                <div className="chips" style={{ marginTop: "0.6rem" }}>
                  {states.map((code) => (
                    <Link className="chip" key={code} href={`/states/${code.toLowerCase().replace("in-", "")}`}>
                      {stateByCode.get(code)?.nameEn ?? code} archive →
                    </Link>
                  ))}
                </div>
              </section>

              {detail.media.length ? (
                <section className="case-section" id="media" aria-labelledby="media-heading">
                  <h2 id="media-heading">Media wall</h2>
                  <p className="small muted">
                    Media is linked to the event it documents. Illustrative media is labelled and is never presented as
                    evidence.
                  </p>
                  <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fill, minmax(220px, 1fr))", gap: "0.75rem" }}>
                    {detail.media.map((media) => (
                      <figure key={media.id} style={{ margin: 0 }}>
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={media.url}
                          alt={media.alt}
                          width={360}
                          height={220}
                          loading="lazy"
                          style={{ width: "100%", height: 150, objectFit: "cover", borderRadius: 6, border: "1px solid var(--line)" }}
                        />
                        <figcaption className="small muted" style={{ marginTop: "0.3rem" }}>
                          {media.caption}
                          {media.isIllustrative ? " · Illustrative" : ""}
                          {media.credit ? ` · ${media.credit}` : ""}
                        </figcaption>
                      </figure>
                    ))}
                  </div>
                </section>
              ) : null}

              {detail.documents.length ? (
                <section className="case-section" id="documents" aria-labelledby="documents-heading">
                  <h2 id="documents-heading">{t("case.documents", locale)}</h2>
                  <p className="small muted">
                    The archive does not host documents. Each entry links to the original publisher, and link status is
                    recorded so broken links are visible rather than hidden.
                  </p>
                  <div className="table-scroll">
                    <table className="data-table">
                      <caption className="sr-only">Document metadata and external links</caption>
                      <thead>
                        <tr>
                          <th scope="col">Document</th>
                          <th scope="col">Type</th>
                          <th scope="col">Issuing authority</th>
                          <th scope="col">Date</th>
                          <th scope="col">Link</th>
                        </tr>
                      </thead>
                      <tbody>
                        {detail.documents.map((doc) => (
                          <tr key={doc.id}>
                            <td>{doc.title}</td>
                            <td>{doc.docType.replace(/_/g, " ")}</td>
                            <td>{doc.issuingAuthority ?? doc.publisher ?? "—"}</td>
                            <td className="mono">{formatDate(doc.documentDate)}</td>
                            <td>
                              <a href={doc.externalUrl} target="_blank" rel="noopener noreferrer nofollow">
                                Open at publisher ↗
                              </a>
                              {doc.linkStatus !== "ok" ? <span className="small muted"> ({doc.linkStatus})</span> : null}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              ) : null}

              <section className="case-section" id="references" aria-labelledby="references-heading">
                <h2 id="references-heading">{t("case.references", locale)}</h2>
                <p className="small muted">
                  Labels describe the source, not the truth of every statement inside it. Numbering matches the
                  in-text citations above.
                </p>
                <ol style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.85rem" }}>
                  {detail.sources.map((source) => (
                    <li id={`ref-${source.number}`} key={source.id} style={{ scrollMarginTop: "5rem" }}>
                      <div style={{ display: "flex", gap: "0.5rem", alignItems: "baseline", flexWrap: "wrap" }}>
                        <span className="mono small muted">[{source.number}]</span>
                        <span style={{ fontWeight: 600 }}>{source.title}</span>
                        <ConfidenceBadge state={source.credibility === "official" ? "verified" : source.credibility === "unverified" ? "unverified" : "reported"} locale={locale} />
                      </div>
                      <div className="small muted">
                        {source.sourceType.replace(/_/g, " ")} · {source.publisher ?? "Publisher not recorded"}
                        {source.publishedOn ? ` · ${formatDate(source.publishedOn)}` : ""}
                        {source.accessedOn ? ` · accessed ${formatDate(source.accessedOn)}` : ""}
                      </div>
                      {source.url ? (
                        <a className="small" href={source.url} target="_blank" rel="noopener noreferrer nofollow">
                          {source.url} ↗
                        </a>
                      ) : (
                        <span className="small muted">No public link recorded for this source.</span>
                      )}
                      {source.note ? <div className="small muted">{source.note}</div> : null}
                    </li>
                  ))}
                </ol>
                {!detail.sources.length ? <p className="muted">No sources recorded.</p> : null}
              </section>

              <section className="case-section" id="status-history" aria-labelledby="status-heading">
                <h2 id="status-heading">{t("case.statusHistory", locale)}</h2>
                <ul style={{ listStyle: "none", padding: 0, margin: 0, display: "grid", gap: "0.75rem" }}>
                  {detail.statusHistory.map((entry) => (
                    <li key={`${entry.changedAt}-${entry.statusName}`} style={{ display: "grid", gap: "0.2rem" }}>
                      <div style={{ display: "flex", gap: "0.5rem", alignItems: "center", flexWrap: "wrap" }}>
                        <span className="mono small muted">{formatDate(entry.changedAt)}</span>
                        <span className="badge" data-kind={entry.statusKind}>
                          {entry.statusName}
                        </span>
                      </div>
                      <p className="small" style={{ margin: 0 }}>{entry.explanation}</p>
                    </li>
                  ))}
                </ul>
                {detail.status ? (
                  <p className="small muted" style={{ marginTop: "0.85rem" }}>
                    Definition of <strong>{detail.status.nameEn}</strong>: {detail.status.definitionEn}
                  </p>
                ) : null}
              </section>

              <section className="case-section" id="change-log" aria-labelledby="changelog-heading">
                <h2 id="changelog-heading">{t("case.changeLog", locale)}</h2>
                <ul className="timeline-mini" style={{ padding: 0 }}>
                  {detail.changeLog.map((entry) => (
                    <li key={`${entry.changedAt}-${entry.summary.slice(0, 20)}`}>
                      <time dateTime={entry.changedAt}>{formatDate(entry.changedAt)}</time>
                      <div>
                        <span className="badge badge-plain" style={{ marginRight: "0.4rem" }}>
                          {entry.kind.replace(/_/g, " ")}
                        </span>
                        {entry.summary}
                        {entry.correctionNote ? <p className="small muted" style={{ margin: "0.3rem 0 0" }}>{entry.correctionNote}</p> : null}
                      </div>
                    </li>
                  ))}
                </ul>
                {!detail.changeLog.length ? <p className="muted">No public changes recorded.</p> : null}
              </section>

              <section className="case-section" id="related" aria-labelledby="related-heading">
                <h2 id="related-heading">{t("case.related", locale)}</h2>
                <p className="small muted">
                  Curated links are editorial choices; inferred links come from shared documented people, places or
                  organisations. A shared node is not evidence of coordination or wrongdoing.
                </p>
                <ul style={{ paddingLeft: "1rem", display: "grid", gap: "0.5rem" }}>
                  {detail.related.map((related) => (
                    <li key={related.permanentId}>
                      <Link href={`/case/${related.permanentId.replace(/^#/, "")}`}>{related.title}</Link>{" "}
                      <CaseId id={related.permanentId} linked={false} />{" "}
                      <span className="badge badge-plain" data-kind={related.kind === "curated" ? "concluded" : "other"}>
                        {related.kind}
                      </span>
                      {related.reason ? <span className="small muted"> — {related.reason}</span> : null}
                    </li>
                  ))}
                </ul>
                {!detail.related.length ? <p className="muted">No related records published.</p> : null}
              </section>

              <section className="case-section" id="official-identifiers" aria-labelledby="credits-heading">
                <h2 id="credits-heading">{t("case.credits", locale)}</h2>
                <p className="small muted">
                  Published by Unheard India. Government or court identifiers, where an editor adds them, are shown
                  separately from the permanent Case ID and never replace it.
                </p>
                <ul style={{ paddingLeft: "1rem", display: "grid", gap: "0.3rem" }}>
                  {detail.credits.map((credit) => (
                    <li key={`${credit.role}-${credit.displayName}`}>
                      {credit.role}: {credit.displayName}
                    </li>
                  ))}
                  <li>Publishing authority: Unheard India</li>
                </ul>
              </section>
            </div>

            <aside className="case-aside" aria-label="Case facts">
              <div className="fact-panel">
                <h2>{t("case.keyFacts", locale)}</h2>
                <dl className="fact-list">
                  <div>
                    <dt>{t("common.caseId", locale)}</dt>
                    <dd className="mono">{detail.permanentId}</dd>
                  </div>
                  <div>
                    <dt>{t("card.status", locale)}</dt>
                    <dd>{detail.status?.nameEn ?? "Not set"}</dd>
                  </div>
                  <div>
                    <dt>{t("case.sensitivity", locale)}</dt>
                    <dd style={{ textTransform: "capitalize" }}>{detail.sensitivity}</dd>
                  </div>
                  <div>
                    <dt>{t("card.started", locale)}</dt>
                    <dd className="mono">{formatDate(detail.startedOn)}</dd>
                  </div>
                  <div>
                    <dt>Latest documented event</dt>
                    <dd className="mono">{formatDate(detail.lastEventOn)}</dd>
                  </div>
                  <div>
                    <dt>Documented events</dt>
                    <dd className="mono">{detail.events.length}</dd>
                  </div>
                  <div>
                    <dt>Record version</dt>
                    <dd className="mono">v{detail.version}</dd>
                  </div>
                </dl>
              </div>

              {detail.identity ? (
                <QrBlock
                  payload={detail.identity.payload as { url: string; id: string; description: string }}
                  payloadHash={detail.identity.payloadHash}
                  issuedAt={detail.identity.issuedAt}
                />
              ) : null}

              <div className="fact-panel">
                <h2>{t("case.people", locale)}</h2>
                <dl className="fact-list">
                  {detail.people.map((person) => (
                    <div key={`${person.id}-${person.role}`}>
                      <dt>
                        <span className={`badge badge-plain`} data-kind={person.claimStatus === "confirmed" ? "concluded" : person.claimStatus === "alleged" ? "ongoing" : "other"}>
                          {person.claimStatus}
                        </span>
                      </dt>
                      <dd>
                        <Link href={`/people/${person.slug}`}>{person.name}</Link>
                        <span className="small muted"> — {person.role}</span>
                      </dd>
                    </div>
                  ))}
                  {!detail.people.length ? <div><dd className="muted">No named people recorded.</dd></div> : null}
                </dl>
              </div>

              {detail.organisations.length ? (
                <div className="fact-panel" id="organisations">
                  <h2>Organisations</h2>
                  <dl className="fact-list">
                    {detail.organisations.map((org) => (
                      <div key={`${org.id}-${org.role}`}>
                        <dt>{org.kind.replace(/_/g, " ")}</dt>
                        <dd>
                          {org.name}
                          <span className="small muted"> — {org.role}</span>
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <p className="small muted" style={{ marginTop: "0.5rem" }}>
                    There is no separate organisation directory; organisations are discoverable through{" "}
                    <Link href={`/search?q=${encodeURIComponent(detail.organisations[0].name)}`}>search</Link> and case
                    pages.
                  </p>
                </div>
              ) : null}

              <div className="fact-panel">
                <h2>Export &amp; citation</h2>
                <p className="small muted" style={{ marginBottom: "0.5rem" }}>
                  Generate a PDF from the currently published version. The export records its version and timestamp.
                </p>
                <a className="btn btn-sm" href={`/exports/case/${detail.permanentId.replace(/^#/, "")}`}>
                  Download PDF
                </a>
                <p className="small muted" style={{ marginTop: "0.6rem" }}>
                  Cite as: Unheard India, “{detail.titleEn}”, {detail.permanentId}, {canonical}
                </p>
              </div>
            </aside>
          </div>
        </CaseExperience>
      </div>
    </>
  );
}
