import type { Metadata } from 'next';
import { getActiveHeatmapFormula } from '@/server/dal';

export const metadata: Metadata = {
  title: 'Editorial & Research Methodology',
  description: 'Standards for source provenance, claim classification, permanent Case IDs, heatmap formulas, corrections, and privacy.',
};

export default async function MethodologyPage() {
  const formula = await getActiveHeatmapFormula();

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14">
      <article className="max-w-3xl space-y-10">
        <div className="border-b border-rule pb-6 space-y-2">
          <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink">Methodology</h1>
          <p className="text-base text-ink-secondary leading-relaxed">
            How Unheard India verifies sources, distinguishes claims from facts, assigns permanent identifiers, and calculates regional map indicators.
          </p>
        </div>

        <section className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-ink">Editorial Neutrality and Claim Classification</h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Unheard India does not replace courts, investigators, or official public records. Every substantive entry carries an explicit classification label: Verified Fact, Allegation, Disputed Claim, Reported Account, Editorial Context, or Unconfirmed. Allegations are never styled as findings of guilt, and unresolved matters remain openly marked.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-ink">Source Provenance Labels</h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Citations resolve to structured source records tagged as Official, Primary Source, Independent Reporting, or Unverified. These labels describe document origin and verification stage rather than a simplistic truth score: official records can still be incomplete or contested.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-ink">Permanent Case IDs and Immutable QR Codes</h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Each record receives a cryptographically random identifier in the format <span className="font-mono text-ink">#UIXXYYZZ</span> (fixed prefix UI, two digits, two uppercase letters, two digits). Issued IDs are reserved permanently at the database layer and never recycled. QR codes encode only the canonical URL, permanent ID, and short stable description, enforced by PostgreSQL triggers.
          </p>
        </section>

        <section className="space-y-3 bg-bg-elevated border border-rule rounded-2xl p-6">
          <h2 className="font-display text-2xl font-semibold text-ink">
            India Map Heatmap Formula (<span className="font-mono text-lg">{formula.version}</span>)
          </h2>
          <p className="text-sm text-ink-secondary leading-relaxed">{formula.notes}</p>
          <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-3 border-t border-rule text-sm">
            <div>
              <dt className="text-xs text-ink-muted">Sensitivity weight</dt>
              <dd className="font-mono text-xl font-medium text-ink tabular-nums">{Math.round(formula.weights.sensitivity * 100)}%</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Pending ratio weight</dt>
              <dd className="font-mono text-xl font-medium text-ink tabular-nums">{Math.round(formula.weights.pendingCases * 100)}%</dd>
            </div>
            <div>
              <dt className="text-xs text-ink-muted">Elapsed time weight</dt>
              <dd className="font-mono text-xl font-medium text-ink tabular-nums">{Math.round(formula.weights.elapsedTime * 100)}%</dd>
            </div>
          </dl>
          <p className="text-xs text-ink-muted pt-2">
            Effective date: <span className="font-mono">{formula.effectiveDate}</span>. States without loaded records render as unrecorded (null), never zero. Map colours never imply safety, morality, or political judgement.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-ink">Internal Priority Score vs. Public Sorting</h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            An internal priority score assists editorial triage inside <span className="font-mono">/rstmc</span>. Public archive browsing always defaults to chronological ordering and never publishes priority rankings.
          </p>
        </section>

        <section className="space-y-3">
          <h2 className="font-display text-2xl font-semibold text-ink">Corrections, Translations, and Media Rights</h2>
          <p className="text-sm leading-relaxed text-ink-secondary">
            Significant revisions record what changed, why, when, and which source supported the update. When Hindi translations are unavailable, original English text is displayed plainly without machine-invented legal wording. Generated or illustrative artwork is visibly marked as illustrative and never presented as documentary evidence.
          </p>
        </section>
      </article>
    </div>
  );
}
