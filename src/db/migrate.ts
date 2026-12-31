import fs from "node:fs/promises";
import path from "node:path";
import type { SqlRunner } from "./client";

// SQL files are read at runtime; next.config.ts scopes file tracing to ./drizzle.
const MIGRATIONS_DIR = path.join(/* turbopackIgnore: true */ process.cwd(), "drizzle");

/**
 * Idempotent, ordered SQL migration runner. Drizzle-generated table DDL and the
 * hand-authored platform migration are applied in filename order and recorded
 * in `ui_migrations`. Each file runs in its own transaction (except where a
 * statement cannot run transactionally, e.g. CREATE EXTENSION).
 */
export async function runMigrations(runner: SqlRunner, dir = MIGRATIONS_DIR): Promise<string[]> {
  await runner.exec(`
    create table if not exists ui_migrations (
      name text primary key,
      applied_at timestamptz not null default now()
    );
  `);
  const files = (await fs.readdir(/* turbopackIgnore: true */ dir)).filter((f) => f.endsWith(".sql")).sort();
  const applied = new Set(
    (await runner.query<{ name: string }>("select name from ui_migrations")).rows.map((r) => r.name),
  );
  const newlyApplied: string[] = [];
  for (const file of files) {
    if (applied.has(file)) continue;
    const sql = await fs.readFile(/* turbopackIgnore: true */ path.join(dir, file), "utf8");
    await runner.exec(sql);
    await runner.query("insert into ui_migrations (name) values ($1)", [file]);
    newlyApplied.push(file);
  }
  return newlyApplied;
}

/** Applied/expected migration state for the admin health page. */
export async function migrationStatus(runner: SqlRunner) {
  const files = (await fs.readdir(/* turbopackIgnore: true */ MIGRATIONS_DIR)).filter((f) => f.endsWith(".sql")).sort();
  const appliedRows = (
    await runner.query<{ name: string; applied_at: string }>(
      "select name, applied_at from ui_migrations order by name",
    )
  ).rows;
  const appliedNames = new Set(appliedRows.map((r) => r.name));
  return {
    files,
    appliedRows,
    pending: files.filter((f) => !appliedNames.has(f)),
  };
}
