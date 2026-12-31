/**
 * Database access.
 *
 * Two drivers, one Drizzle schema:
 *  - Production / preview: Neon PostgreSQL via `DATABASE_URL` (postgres-js).
 *  - Local / sandbox:      embedded PostgreSQL (PGlite) with an on-disk data
 *                          directory, so previews are fully functional without
 *                          external credentials.
 *
 * The active mode is reported on the admin health page and in the startup log;
 * it is never inferred silently by page code.
 */
import fs from "node:fs";
import path from "node:path";
import type { PgliteDatabase } from "drizzle-orm/pglite";
import { config } from "@/lib/env";
import { logger, errorContext } from "@/lib/logger";
import * as schema from "./schema";

export type Database = PgliteDatabase<typeof schema>;

export interface SqlRunner {
  exec(sql: string): Promise<void>;
  query<T = Record<string, unknown>>(sql: string, params?: unknown[]): Promise<{ rows: T[] }>;
  close(): Promise<void>;
}

export type DatabaseMode = "embedded" | "server";

interface Resolved {
  db: Database;
  runner: SqlRunner;
  mode: DatabaseMode;
}

const globalRef = globalThis as unknown as {
  __uiDb?: Promise<Resolved>;
  __uiDbResolved?: Resolved;
};

async function createEmbedded(): Promise<Resolved> {
  const { PGlite } = await import("@electric-sql/pglite");
  const { pg_trgm } = await import("@electric-sql/pglite/contrib/pg_trgm");
  const { unaccent } = await import("@electric-sql/pglite/contrib/unaccent");
  const { drizzle } = await import("drizzle-orm/pglite");

  // The embedded database directory is configurable, so the bundler cannot
  // resolve it statically. Tracing is scoped explicitly in next.config.ts
  // (`outputFileTracingIncludes`) instead of pulling the whole project in.
  const dir = path.isAbsolute(config.pgliteDir)
    ? config.pgliteDir
    : path.join(/* turbopackIgnore: true */ process.cwd(), config.pgliteDir);
  if (config.pgliteDir !== "memory://" && !dir.startsWith("memory")) {
    fs.mkdirSync(dir, { recursive: true });
  }

  const client = await PGlite.create(config.pgliteDir, { extensions: { pg_trgm, unaccent } });
  const db = drizzle(client, { schema });
  const runner: SqlRunner = {
    exec: async (sql) => {
      await client.exec(sql);
    },
    query: async <T,>(sql: string, params?: unknown[]) => {
      const res = await client.query<T>(sql, params as unknown[] | undefined);
      return { rows: res.rows as T[] };
    },
    close: async () => {
      await client.close();
    },
  };
  return { db: db as unknown as Database, runner, mode: "embedded" };
}

async function createServer(url: string): Promise<Resolved> {
  const { default: postgres } = await import("postgres");
  const { drizzle } = await import("drizzle-orm/postgres-js");
  const client = postgres(url, {
    max: 5,
    idle_timeout: 20,
    prepare: false, // required for pooled Neon connections
    onnotice: () => {},
  });
  const db = drizzle(client, { schema });
  const runner: SqlRunner = {
    exec: async (sql) => {
      await client.unsafe(sql);
    },
    query: async <T,>(sql: string, params?: unknown[]) => {
      const rows = await client.unsafe(sql, (params ?? []) as never[]);
      return { rows: rows as unknown as T[] };
    },
    close: async () => {
      await client.end({ timeout: 5 });
    },
  };
  return { db: db as unknown as Database, runner, mode: "server" };
}

async function resolveDatabase(): Promise<Resolved> {
  const resolved = config.databaseUrl
    ? await createServer(config.databaseUrl)
    : await createEmbedded();

  if (config.runMigrationsOnBoot) {
    try {
      const { runMigrations } = await import("./migrate");
      const applied = await runMigrations(resolved.runner);
      if (applied.length) logger.info("db.migrations.applied", { count: applied.length, mode: resolved.mode });
      if (!config.databaseUrl || config.seedDemoData) {
        const { seedIfEmpty } = await import("./seed");
        const seeded = await seedIfEmpty(resolved.db, resolved.runner);
        if (seeded) logger.info("db.seed.applied", { mode: resolved.mode });
      }
    } catch (error) {
      logger.error("db.bootstrap.failed", { mode: resolved.mode, ...errorContext(error) });
      throw error;
    }
  }

  logger.info("db.ready", { mode: resolved.mode });
  return resolved;
}

/** Singleton resolved per process. Always `await` this — never at module load. */
export async function getDatabase(): Promise<Database> {
  return (await getResolved()).db;
}

export async function getResolved(): Promise<Resolved> {
  if (globalRef.__uiDbResolved) return globalRef.__uiDbResolved;
  if (!globalRef.__uiDb) {
    globalRef.__uiDb = resolveDatabase().then((r) => {
      globalRef.__uiDbResolved = r;
      return r;
    });
  }
  return globalRef.__uiDb;
}

export async function getRunner(): Promise<SqlRunner> {
  return (await getResolved()).runner;
}

export async function getDatabaseMode(): Promise<DatabaseMode> {
  return (await getResolved()).mode;
}

/** Test helper: drop the cached connection so a fresh isolated DB is created. */
export async function closeDatabase(): Promise<void> {
  if (globalRef.__uiDbResolved) {
    await globalRef.__uiDbResolved.runner.close().catch(() => {});
  }
  globalRef.__uiDbResolved = undefined;
  globalRef.__uiDb = undefined;
}

export { schema };
