import type { Metadata } from 'next';
import { getIndiaStatesGeo } from '@/server/states';
import { getActiveHeatmapFormula, listPublishedCases } from '@/server/dal';
import { IndiaHeatmap } from '@/components/IndiaHeatmap';

export const metadata: Metadata = {
  title: 'India Map & State Archive',
  description: 'Interactive India map showing documented public-interest archive indicators across all 36 States and Union Territories.',
};

export default async function StatesPage() {
  const [geo, cases, formula] = await Promise.all([
    getIndiaStatesGeo(),
    listPublishedCases(),
    getActiveHeatmapFormula(),
  ]);

  return (
    <div className="mx-auto max-w-[1440px] px-4 sm:px-6 lg:px-10 py-10 sm:py-14 space-y-8">
      <div className="border-b border-rule pb-6 space-y-2 max-w-3xl">
        <h1 className="font-display text-4xl sm:text-5xl font-semibold text-ink tracking-[-0.02em]">
          India Map &amp; State Archive
        </h1>
        <p className="text-base text-ink-secondary leading-relaxed">
          Select any State or Union Territory to inspect documented counts and enter its regional archive. Missing data stays neutral and is never imputed as zero.
        </p>
      </div>

      <IndiaHeatmap geo={geo} cases={cases} formula={formula} />
    </div>
  );
}
