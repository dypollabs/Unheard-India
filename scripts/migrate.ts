/* Standalone migration runner: `npm run db:migrate` (uses DATABASE_URL or the
 * embedded local database). Run this from CI before a production deploy. */
import { getResolved } from "../src/db/client";
import { runMigrations, migrationStatus } from "../src/db/migrate";

async function main() {
  const { runner, mode } = await getResolved();
  const applied = await runMigrations(runner);
  const status = await migrationStatus(runner);
  console.log(JSON.stringify({ mode, applied, pending: status.pending }, null, 2));
  await runner.close();
}

main().catch((error) => {
  console.error("migration failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
