import { drizzle as drizzleNeon } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import * as schema from './schema';

export type AppDb = ReturnType<typeof drizzleNeon<typeof schema>>;

let cachedDb: AppDb | null = null;

export function isDatabaseConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && url.startsWith('postgres'));
}

export function getDb(): AppDb | null {
  if (!isDatabaseConfigured()) {
    return null;
  }
  if (!cachedDb) {
    const client = neon(process.env.DATABASE_URL as string);
    cachedDb = drizzleNeon(client, { schema });
  }
  return cachedDb;
}

export function shouldUseDemoFixtures(): boolean {
  if (process.env.ALLOW_DEMO_FIXTURES === 'false') {
    return false;
  }
  if (process.env.ALLOW_DEMO_FIXTURES === 'true') {
    return true;
  }
  // Show clearly labelled demo fixtures with the banner until real published records exist
  // or the owner explicitly sets ALLOW_DEMO_FIXTURES=false in production.
  return true;
}

export function isRelationMissingError(error: unknown): boolean {
  if (!error || typeof error !== 'object') {
    return false;
  }
  const directCode = (error as { code?: unknown }).code;
  if (directCode === '42P01') {
    return true;
  }
  const cause = (error as { cause?: unknown }).cause;
  if (cause && typeof cause === 'object') {
    return (cause as { code?: unknown }).code === '42P01';
  }
  return false;
}

export { schema };
