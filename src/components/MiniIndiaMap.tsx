import { geoMercator, geoPath, type GeoPermissibleObjects } from 'd3-geo';
import { getIndiaStatesGeo } from '@/server/states';

/**
 * Server-rendered India atlas silhouette highlighting States/UTs with loaded
 * archive records in marigold gold inside the Peacock Teal homepage chapter.
 */
export async function MiniIndiaMap({ activeSlugs }: { activeSlugs: string[] }) {
  const geo = await getIndiaStatesGeo();
  const activeSet = new Set(activeSlugs);

  const projection = geoMercator().fitExtent(
    [
      [14, 14],
      [286, 326],
    ],
    geo as unknown as GeoPermissibleObjects,
  );
  const pathGen = geoPath(projection);

  return (
    <div className="relative flex items-center justify-center">
      <div
        aria-hidden="true"
        className="w-[290px] h-[290px] sm:w-[330px] sm:h-[330px] rounded-full border border-[#FCD34D]/25 bg-[#0C5551]/60 absolute pointer-events-none"
      />
      <div
        aria-hidden="true"
        className="w-[240px] h-[240px] sm:w-[270px] sm:h-[270px] rounded-full border border-dashed border-[#5EEAD4]/25 absolute pointer-events-none"
      />
      <svg
        viewBox="0 0 300 340"
        role="img"
        aria-label={`India map highlighting ${activeSet.size} States and Union Territories with loaded archive records`}
        className="relative w-[260px] sm:w-[300px] h-auto block"
      >
        {geo.features.map((feat) => {
          const isActive = activeSet.has(feat.properties.slug);
          const d = pathGen(feat as unknown as GeoPermissibleObjects) ?? '';
          return (
            <path
              key={feat.properties.slug}
              d={d}
              fill={isActive ? '#FBBF24' : '#0E615C'}
              fillOpacity={isActive ? 0.96 : 0.72}
              stroke={isActive ? '#FBF4E8' : '#5EEAD4'}
              strokeOpacity={isActive ? 0.85 : 0.28}
              strokeWidth={isActive ? 0.9 : 0.5}
            />
          );
        })}
      </svg>
    </div>
  );
}
