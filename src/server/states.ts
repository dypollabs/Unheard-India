import { readFile } from 'node:fs/promises';
import path from 'node:path';
import type { StateMeta } from './heatmap';

export interface IndiaStateFeature {
  type: 'Feature';
  id: string;
  properties: StateMeta;
  geometry: {
    type: 'MultiPolygon';
    coordinates: number[][][][];
  };
}

export interface IndiaStatesGeoCollection {
  type: 'FeatureCollection';
  features: IndiaStateFeature[];
}

let cachedGeo: IndiaStatesGeoCollection | null = null;

export async function getIndiaStatesGeo(): Promise<IndiaStatesGeoCollection> {
  if (!cachedGeo) {
    const filePath = path.resolve(process.cwd(), 'public/data/india-states.json');
    const raw = await readFile(filePath, 'utf8');
    cachedGeo = JSON.parse(raw) as IndiaStatesGeoCollection;
  }
  return cachedGeo;
}

export async function getIndiaStatesMeta(): Promise<StateMeta[]> {
  const geo = await getIndiaStatesGeo();
  return geo.features.map((f) => f.properties);
}
