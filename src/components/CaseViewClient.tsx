'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  Check,
  Copy,
  Download,
  ExternalLink,
  GitBranch,
  LayoutGrid,
  MapPin,
  Minimize2,
  Share2,
} from 'lucide-react';
import type { UiDictionary } from '@/lib/i18n';
import type { Locale, PublicCaseRecord, TimelineEventRecord } from '@/lib/types';
import {
  CLAIM_LABELS,
  CREDIBILITY_LABELS,
  SENSITIVITY_LABELS,
  STATUS_LABELS,
  claimColorClasses,
  formatCaseIdDisplay,
  formatDateShort,
  statusColorClasses,
  t,
} from '@/lib/format';

interface CaseViewClientProps {
  record: PublicCaseRecord;
  qrSvg: string;
  locale: Locale;
  dict: UiDictionary;
}

const BRANCH_STROKE: Record<string, string> = {
  indigo: 'var(--chakra-indigo)',
  saffron: 'var(--saffron)',
  green: 'var(--india-green)',
  unresolved: 'var(--status-unresolved)',
};

export function CaseViewClient({ record, qrSvg, locale, dict }: CaseViewClientProps) {
  const [immersive, setImmersive] = useState(false);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(record.timeline[0]?.id ?? null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [relationFilter, setRelationFilter] = useState<'all' | 'people' | 'locations' | 'organisations' | 'related'>('all');

  const selectedEvent: TimelineEventRecord | null = useMemo(() => {
    return record.timeline.find((e) => e.id === selectedEventId) ?? record.timeline[0] ?? null;
  }, [record.timeline, selectedEventId]);

  // Reverse chronological for bottom-to-top museum reading in Immersive Mode (Section 10.3)
  const bottomUpEvents = useMemo(() => [...record.timeline].reverse(), [record.timeline]);

  const branchMap = useMemo(() => new Map(record.branches.map((b) => [b.key, b])), [record.branches]);

  async function copyPermanentLink(sectionAnchor?: string) {
    const base = `${window.location.origin}/case/${record.caseId}`;
    const url = sectionAnchor ? `${base}#${sectionAnchor}` : base;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(sectionAnchor ?? 'case');
      setTimeout(() => setCopiedId(null), 2200);
    } catch {
      // Fallback: ignore if clipboard API unavailable
    }
  }

  function renderImmersiveMode() {
    const laneIndex = (branchKey: string) => {
      if (branchKey === 'main') return 1;
      const nonMain = record.branches.filter((b) => !b.isMain);
      const idx = nonMain.findIndex((b) => b.key === branchKey);
      return idx % 2 === 0 ? 0 : 2;
    };

    const rowHeight = 148;
    const svgHeight = Math.max(360, bottomUpEvents.length * rowHeight + 80);
    const laneX = [90, 220, 350];

    return (
      <div className="fixed inset-0 z-50 h-dvh w-full bg-bg text-ink overflow-y-auto" role="region" aria-label="Immersive branching timeline museum mode">
        <div className="sticky top-0 z-20 bg-bg-elevated border-b border-rule px-4 sm:px-8 h-16 flex items-center justify-between gap-4">
          <div className="min-w-0 flex items-center gap-3">
            <span className="font-mono text-xs text-saffron shrink-0">{formatCaseIdDisplay(record.caseId)}</span>
            <h2 className="font-display text-lg font-semibold truncate">{t(record.title, locale)}</h2>
          </div>
          <button
            type="button"
            onClick={() => setImmersive(false)}
            className="inline-flex items-center gap-2 px-4 h-11 rounded-full border border-rule-strong bg-bg text-sm font-medium text-ink hover:bg-bg-subtle shrink-0"
          >
            <Minimize2 className="w-4 h-4" aria-hidden="true" />
            <span>{dict.casePage.exitImmersive}</span>
          </button>
        </div>

        <div className="archival-surface min-h-[calc(100dvh-4rem)] py-10 px-4 sm:px-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-rule pb-4">
              <div className="space-y-1">
                <p className="text-sm text-ink-secondary">
                  Scroll or select any node along the winding chronology (earliest entries begin at the base and ascend toward the latest record).
                </p>
                <div className="flex flex-wrap gap-3 text-xs">
                  {record.branches.map((br) => (
                    <span key={br.key} className="inline-flex items-center gap-1.5 text-ink-secondary">
                      <span
                        className="w-3 h-3 rounded-full inline-block"
                        style={{ backgroundColor: BRANCH_STROKE[br.colorToken] ?? 'var(--chakra-indigo)' }}
                      />
                      {t(br.label, locale)}
                    </span>
                  ))}
                </div>
              </div>
              <span className="text-xs font-mono text-ink-muted">Bottom-to-top branch chronology</span>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
              {/* Curved branching SVG chronology */}
              <div className="lg:col-span-7 relative">
                <svg
                  viewBox={`0 0 440 ${svgHeight}`}
                  className="w-full max-w-[460px] mx-auto h-auto block"
                  aria-label="Branching case timeline graph"
                >
                  {/* Primary winding spine connecting bottom to top */}
                  {bottomUpEvents.map((ev, i) => {
                    if (i === bottomUpEvents.length - 1) return null;
                    const nextEv = bottomUpEvents[i + 1];
                    if (!nextEv) return null;
                    const y1 = 60 + i * rowHeight;
                    const y2 = 60 + (i + 1) * rowHeight;
                    const x1 = laneX[laneIndex(ev.branchKey)] ?? 220;
                    const x2 = laneX[laneIndex(nextEv.branchKey)] ?? 220;
                    const midY = (y1 + y2) / 2;
                    const branch = branchMap.get(ev.branchKey);
                    const stroke = BRANCH_STROKE[branch?.colorToken ?? 'indigo'] ?? 'var(--chakra-indigo)';
                    return (
                      <path
                        key={`edge-${ev.id}-${nextEv.id}`}
                        d={`M ${x1} ${y1} C ${x1} ${midY}, ${x2} ${midY}, ${x2} ${y2}`}
                        fill="none"
                        stroke={stroke}
                        strokeWidth={branch?.isMain ? 3 : 2.2}
                        strokeDasharray={branch?.isMain ? undefined : '6 4'}
                        opacity={0.78}
                      />
                    );
                  })}

                  {bottomUpEvents.map((ev, i) => {
                    const cy = 60 + i * rowHeight;
                    const cx = laneX[laneIndex(ev.branchKey)] ?? 220;
                    const branch = branchMap.get(ev.branchKey);
                    const fill = BRANCH_STROKE[branch?.colorToken ?? 'indigo'] ?? 'var(--chakra-indigo)';
                    const active = selectedEvent?.id === ev.id;
                    return (
                      <g
                        key={ev.id}
                        role="button"
                        tabIndex={0}
                        aria-label={`${ev.displayDate}: ${t(ev.title, locale)}`}
                        onClick={() => setSelectedEventId(ev.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedEventId(ev.id);
                          }
                        }}
                        className="cursor-pointer"
                      >
                        <circle cx={cx} cy={cy} r={active ? 16 : 11} fill="var(--bg-elevated)" stroke={fill} strokeWidth={active ? 3.5 : 2.2} />
                        <circle cx={cx} cy={cy} r={active ? 6 : 4} fill={fill} />
                        <text
                          x={cx > 220 ? cx - 22 : cx + 22}
                          y={cy - 4}
                          textAnchor={cx > 220 ? 'end' : 'start'}
                          fill="var(--ink-muted)"
                          fontSize="11"
                          fontFamily="var(--font-mono)"
                        >
                          {ev.displayDate}
                        </text>
                        <text
                          x={cx > 220 ? cx - 22 : cx + 22}
                          y={cy + 14}
                          textAnchor={cx > 220 ? 'end' : 'start'}
                          fill="var(--ink)"
                          fontSize="12.5"
                          fontWeight={active ? 700 : 500}
                        >
                          {t(ev.title, locale).slice(0, 26)}
                          {t(ev.title, locale).length > 26 ? '…' : ''}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>

              {/* Sticky detail inspector */}
              <div className="lg:col-span-5 lg:sticky lg:top-24 bg-bg-elevated border border-rule rounded-2xl p-6 space-y-4">
                {selectedEvent ? (
                  <>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-mono text-saffron">{selectedEvent.displayDate}</span>
                      <span className={`px-2 py-0.5 border rounded-full font-medium ${claimColorClasses(selectedEvent.claimType)}`}>
                        {t(CLAIM_LABELS[selectedEvent.claimType], locale)}
                      </span>
                    </div>
                    <h3 className="font-display text-2xl font-semibold text-ink">
                      {t(selectedEvent.title, locale)}
                    </h3>
                    <p className="text-sm text-ink-secondary leading-relaxed">{t(selectedEvent.summary, locale)}</p>
                    <p className="text-sm text-ink leading-relaxed">{t(selectedEvent.details, locale)}</p>
                    {selectedEvent.locationLabel ? (
                      <div className="text-xs text-ink-muted flex items-center gap-1.5 pt-2 border-t border-rule">
                        <MapPin className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{selectedEvent.locationLabel}</span>
                      </div>
                    ) : null}
                    <div className="pt-2 flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => copyPermanentLink(selectedEvent.id)}
                        className="inline-flex items-center gap-1.5 px-3 h-10 text-xs border border-rule-strong rounded-full text-ink hover:bg-bg-subtle"
                      >
                        {copiedId === selectedEvent.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{copiedId === selectedEvent.id ? dict.casePage.copied : 'Copy event link'}</span>
                      </button>
                    </div>
                  </>
                ) : null}
              </div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-12">
      {immersive ? renderImmersiveMode() : null}

      {record.isDemoFixture ? (
        <div role="note" className="p-4 border border-saffron-border bg-saffron-soft rounded-2xl text-sm text-ink">
          <strong className="font-mono text-saffron mr-2">DEMO RECORD</strong>
          {dict.casePage.demoNotice}
        </div>
      ) : null}

      {/* Top Case Overview Header + Permanent Identity + QR */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start border-b border-rule pb-10">
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-wrap items-center gap-2.5 text-xs">
            <span className="font-mono font-medium px-2.5 py-1 bg-bg-subtle border border-rule-strong rounded-full text-ink tabular-nums">
              {formatCaseIdDisplay(record.caseId)}
            </span>
            <span className={`px-2.5 py-1 border rounded-full font-medium ${statusColorClasses(record.status)}`}>
              {t(STATUS_LABELS[record.status], locale)}
            </span>
            <span className="px-2.5 py-1 border border-rule bg-bg-elevated rounded-full text-ink-secondary">
              {t(SENSITIVITY_LABELS[record.sensitivity], locale)}
            </span>
            <span className="text-ink-muted font-mono">
              {dict.casePage.lastUpdated}: {formatDateShort(record.lastUpdatedAt, locale)}
            </span>
          </div>

          <h1 className="font-display text-3xl sm:text-4xl lg:text-5xl font-semibold text-ink leading-[1.1] tracking-[-0.02em]">
            {t(record.title, locale)}
          </h1>

          <p className="text-base sm:text-lg text-ink-secondary leading-relaxed max-w-3xl">
            {t(record.overview, locale)}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => setImmersive(true)}
              className="inline-flex items-center gap-2 px-5 h-12 rounded-full bg-ink text-bg text-sm font-medium hover:bg-saffron transition-colors"
            >
              <GitBranch className="w-4 h-4" aria-hidden="true" />
              <span>{dict.casePage.immersiveMode}</span>
            </button>

            <a
              href={`/api/cases/${record.caseId}/pdf`}
              className="inline-flex items-center gap-2 px-4 h-12 rounded-full border border-rule-strong bg-bg-elevated text-sm font-medium text-ink hover:bg-bg-subtle"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>{dict.casePage.downloadPdf}</span>
            </a>

            <a
              href={`/api/cases/${record.caseId}/export`}
              className="inline-flex items-center gap-2 px-4 h-12 rounded-full border border-rule-strong bg-bg-elevated text-sm font-medium text-ink hover:bg-bg-subtle"
            >
              <LayoutGrid className="w-4 h-4" aria-hidden="true" />
              <span>{dict.casePage.exportJson}</span>
            </a>

            <button
              type="button"
              onClick={() => copyPermanentLink()}
              className="inline-flex items-center gap-2 px-4 h-12 rounded-full border border-rule-strong bg-bg-elevated text-sm font-medium text-ink hover:bg-bg-subtle"
            >
              {copiedId === 'case' ? <Check className="w-4 h-4 text-india-green" /> : <Share2 className="w-4 h-4" />}
              <span>{copiedId === 'case' ? dict.casePage.copied : dict.casePage.copyLink}</span>
            </button>
          </div>
        </div>

        {/* Immutable QR identity block (no separate ID card per Section 9.6) */}
        <aside className="lg:col-span-4 bg-bg-elevated border border-rule rounded-2xl p-5 space-y-4">
          <div className="flex items-start gap-4">
            <div
              className="w-28 h-28 shrink-0 border border-rule bg-bg-elevated p-1 rounded-full [&>svg]:w-full [&>svg]:h-full"
              aria-label={`Immutable QR code for permanent Case ID ${formatCaseIdDisplay(record.caseId)}`}
              dangerouslySetInnerHTML={{ __html: qrSvg }}
            />
            <div className="space-y-1.5 min-w-0">
              <div className="text-xs font-medium text-ink">{dict.casePage.qrIdentity}</div>
              <div className="font-mono text-sm text-saffron font-medium">{formatCaseIdDisplay(record.caseId)}</div>
              <p className="text-xs text-ink-muted leading-snug">{dict.casePage.qrNote}</p>
            </div>
          </div>
          <div className="pt-3 border-t border-rule text-xs space-y-1">
            {record.officialReferences.map((ref) => (
              <div key={ref.value} className="flex justify-between gap-2">
                <span className="text-ink-muted">{ref.label}</span>
                <span className="font-mono text-ink text-right">{ref.value}</span>
              </div>
            ))}
          </div>
        </aside>
      </div>

      {/* Editorial Cover Plate + Key Facts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        <figure className="lg:col-span-5 space-y-2">
          <div className="w-full aspect-[4/3] border border-rule rounded-2xl overflow-hidden bg-bg-subtle">
            <img
              src={record.coverImage.src}
              alt={record.coverImage.alt}
              width={1152}
              height={864}
              className="w-full h-full object-cover"
            />
          </div>
          <figcaption className="text-xs text-ink-muted">
            {record.coverImage.caption} ({record.coverImage.license})
          </figcaption>
        </figure>

        <section className="lg:col-span-7 space-y-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">{dict.casePage.keyFacts}</h2>
          <div className="divide-y divide-rule border-y border-rule">
            {record.keyFacts.map((fact, i) => (
              <div key={i} className="py-3.5 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
                <div className="text-sm font-medium text-ink-secondary">{t(fact.label, locale)}</div>
                <div className="text-sm text-ink sm:text-right space-y-1">
                  <div>
                    {t(fact.value, locale)}
                    {fact.sourceRef ? (
                      <a href={`#source-${fact.sourceRef}`} className="font-mono text-xs text-saffron ml-1 hover:underline">
                        [{fact.sourceRef}]
                      </a>
                    ) : null}
                  </div>
                  <span className={`inline-block text-[11px] px-2 py-0.5 border rounded-full ${claimColorClasses(fact.claimType)}`}>
                    {t(CLAIM_LABELS[fact.claimType], locale)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {record.proceedingStatuses.length > 0 ? (
            <div className="pt-2 space-y-2">
              <h3 className="font-sans text-sm font-semibold text-ink">Proceeding-level statuses</h3>
              <ul className="space-y-1.5 text-sm">
                {record.proceedingStatuses.map((ps, idx) => (
                  <li key={idx} className="flex flex-wrap items-center justify-between gap-2 bg-bg-subtle px-3 py-2 rounded-2xl">
                    <span className="text-ink-secondary">{ps.label}</span>
                    <span className={`text-xs px-2 py-0.5 border rounded-full ${statusColorClasses(ps.status)}`}>
                      {t(STATUS_LABELS[ps.status], locale)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}
        </section>
      </div>

      {/* Interactive Normal-Mode Timeline */}
      <section id="timeline" className="space-y-5 pt-6 border-t border-rule">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">{dict.casePage.timeline}</h2>
          <button
            type="button"
            onClick={() => setImmersive(true)}
            className="text-sm font-medium text-saffron hover:underline underline-offset-4"
          >
            Open full-screen branching museum view
          </button>
        </div>

        <ol className="space-y-4 border-l-2 border-rule pl-5 sm:pl-7">
          {record.timeline.map((ev) => {
            const branch = branchMap.get(ev.branchKey);
            return (
              <li key={ev.id} id={ev.id} className="bg-bg-elevated border border-rule rounded-2xl p-5 space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-mono font-medium text-saffron tabular-nums">{ev.displayDate}</span>
                    {branch ? (
                      <span className="px-2 py-0.5 bg-bg-subtle border border-rule rounded-full text-ink-secondary">
                        {t(branch.label, locale)}
                      </span>
                    ) : null}
                    <span className={`px-2 py-0.5 border rounded-full font-medium ${claimColorClasses(ev.claimType)}`}>
                      {t(CLAIM_LABELS[ev.claimType], locale)}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => copyPermanentLink(ev.id)}
                    className="text-xs text-ink-muted hover:text-ink inline-flex items-center gap-1 min-h-[32px]"
                  >
                    {copiedId === ev.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copiedId === ev.id ? dict.casePage.copied : 'Link'}</span>
                  </button>
                </div>
                <h3 className="font-display text-xl font-medium text-ink">{t(ev.title, locale)}</h3>
                <p className="text-sm text-ink-secondary leading-relaxed">{t(ev.summary, locale)}</p>
                <p className="text-sm text-ink leading-relaxed">{t(ev.details, locale)}</p>
                <div className="flex flex-wrap items-center gap-4 pt-2 text-xs text-ink-muted">
                  {ev.locationLabel ? <span>Location: {ev.locationLabel}</span> : null}
                  {ev.statusRelevance ? <span>Impact: {ev.statusRelevance}</span> : null}
                </div>
              </li>
            );
          })}
        </ol>
      </section>

      {/* Focused Relationship Neighbourhood + Accessible Table Alternative */}
      <section className="space-y-4 pt-6 border-t border-rule">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-display text-2xl sm:text-3xl font-semibold text-ink">Connected Entities and Locations</h2>
          <div className="flex flex-wrap gap-1.5">
            {(['all', 'locations', 'people', 'organisations', 'related'] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRelationFilter(tab)}
                className={`px-3 h-10 text-xs rounded-full border capitalize ${
                  relationFilter === tab
                    ? 'bg-ink text-bg border-ink'
                    : 'bg-bg-elevated text-ink-secondary border-rule-strong hover:bg-bg-subtle'
                }`}
              >
                {tab}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {(relationFilter === 'all' || relationFilter === 'locations') && (
            <div className="bg-bg-elevated border border-rule rounded-2xl p-4 space-y-2">
              <h3 className="font-sans text-sm font-semibold text-ink">{dict.casePage.locationsRoute}</h3>
              <ol className="space-y-1.5 text-sm text-ink-secondary list-decimal list-inside">
                {record.locations.map((loc) => (
                  <li key={loc.slug}>
                    <Link href={`/state/${loc.stateSlug}`} className="text-ink hover:text-saffron underline-offset-2 hover:underline">
                      {loc.name}
                    </Link>
                    <div className="text-xs text-ink-muted pl-5">{loc.stateName} · {loc.roleLabel}</div>
                  </li>
                ))}
              </ol>
            </div>
          )}

          {(relationFilter === 'all' || relationFilter === 'people') && (
            <div className="bg-bg-elevated border border-rule rounded-2xl p-4 space-y-2">
              <h3 className="font-sans text-sm font-semibold text-ink">{dict.casePage.peopleAndRoles}</h3>
              {record.people.length > 0 ? (
                <ul className="space-y-2 text-sm">
                  {record.people.map((p) => (
                    <li key={p.personSlug}>
                      <Link href={`/person/${p.personSlug}`} className="font-medium text-ink hover:text-saffron">
                        {p.fullName}
                      </Link>
                      <div className="text-xs text-ink-muted">{p.role}</div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-ink-muted">No public individual profiles linked.</p>
              )}
            </div>
          )}

          {(relationFilter === 'all' || relationFilter === 'organisations') && (
            <div className="bg-bg-elevated border border-rule rounded-2xl p-4 space-y-2">
              <h3 className="font-sans text-sm font-semibold text-ink">Documented Institutions</h3>
              {record.organisations.length > 0 ? (
                <ul className="space-y-1.5 text-sm text-ink-secondary">
                  {record.organisations.map((org) => (
                    <li key={org}>{org}</li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-ink-muted">None listed.</p>
              )}
            </div>
          )}

          {(relationFilter === 'all' || relationFilter === 'related') && (
            <div className="bg-bg-elevated border border-rule rounded-2xl p-4 space-y-2">
              <h3 className="font-sans text-sm font-semibold text-ink">{dict.casePage.relatedCases}</h3>
              {record.relatedCases.length > 0 ? (
                <ul className="space-y-2 text-sm">
                  {record.relatedCases.map((rel) => (
                    <li key={rel.targetCaseId}>
                      <Link href={`/case/${rel.targetCaseId}`} className="font-medium text-ink hover:text-saffron">
                        {rel.targetTitle}
                      </Link>
                      <div className="text-xs text-ink-muted">{rel.explanation}</div>
                    </li>
                  ))}
                </ul>
              ) : (
                <p className="text-xs text-ink-muted">No linked records yet.</p>
              )}
            </div>
          )}
        </div>
      </section>

      {/* Sources & External Document Metadata */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 pt-6 border-t border-rule">
        <section id="sources" className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-ink">{dict.casePage.sources}</h2>
          <ol className="space-y-3 text-sm">
            {record.sources.map((src) => (
              <li key={src.id} id={`source-${src.citationNumber}`} className="bg-bg-elevated border border-rule rounded-2xl p-4 space-y-1">
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="font-mono font-semibold text-saffron">[{src.citationNumber}]</span>
                  <span className="px-2 py-0.5 border border-rule-strong rounded-full text-ink-secondary">
                    {t(CREDIBILITY_LABELS[src.credibility], locale)}
                  </span>
                </div>
                <div className="font-medium text-ink">{src.title}</div>
                <div className="text-xs text-ink-secondary">{src.publisher} · {src.publishedDate ?? 'Undated'}</div>
                {src.url ? (
                  <a
                    href={src.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-xs text-chakra-indigo hover:underline break-all"
                  >
                    <span>{src.url}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" aria-hidden="true" />
                  </a>
                ) : null}
                {src.accessNote ? <p className="text-xs text-ink-muted">{src.accessNote}</p> : null}
              </li>
            ))}
          </ol>
        </section>

        <section className="space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-2xl font-semibold text-ink">{dict.casePage.documents}</h2>
            {record.documents.length > 0 ? (
              <ul className="space-y-3 text-sm">
                {record.documents.map((doc) => (
                  <li key={doc.id} className="bg-bg-elevated border border-rule rounded-2xl p-4 space-y-1">
                    <div className="font-medium text-ink">{doc.title}</div>
                    <div className="text-xs text-ink-secondary">
                      {doc.documentType} · {doc.issuingAuthority}
                    </div>
                    <a
                      href={doc.externalUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-xs text-chakra-indigo hover:underline"
                    >
                      <span>Open original publisher URL</span>
                      <ExternalLink className="w-3 h-3" aria-hidden="true" />
                    </a>
                    {doc.accessLimitation ? <p className="text-xs text-ink-muted">{doc.accessLimitation}</p> : null}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">No external document metadata entries attached to this record.</p>
            )}
          </div>

          <div className="space-y-3 pt-4 border-t border-rule">
            <h2 className="font-display text-2xl font-semibold text-ink">{dict.casePage.changeLog}</h2>
            {record.changeLog.length > 0 ? (
              <ul className="space-y-2 text-sm">
                {record.changeLog.map((cl) => (
                  <li key={cl.id} className="border-b border-rule pb-2">
                    <div className="text-xs font-mono text-ink-muted">v{cl.version} · {formatDateShort(cl.changedAt, locale)}</div>
                    <div className="text-ink">{cl.summary}</div>
                    <div className="text-xs text-ink-secondary">Reason: {cl.reason}</div>
                  </li>
                ))}
              </ul>
            ) : (
              <p className="text-sm text-ink-muted">No post-publication corrections recorded.</p>
            )}
          </div>

          <div className="space-y-2 pt-4 border-t border-rule text-xs text-ink-muted">
            <div className="font-semibold text-ink">{dict.casePage.limitations}</div>
            <p className="leading-relaxed">{t(record.limitationsNote, locale)}</p>
            <div className="pt-2">
              <strong className="text-ink">{dict.casePage.credits}:</strong>{' '}
              {record.credits.map((c) => `${c.role}: ${c.label}`).join(' · ')}
            </div>
          </div>
        </section>
      </div>
    </div>
  );
}
