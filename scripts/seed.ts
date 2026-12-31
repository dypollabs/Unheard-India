/* Apply migrations and (optionally) load the fictional demonstration dataset.
 *
 *   npm run db:seed            # migrations + demo data when SEED_DEMO_DATA is on
 *   SEED_DEMO_DATA=false ...   # schema only
 *
 * There is no path here that writes researched-looking facts: the dataset in
 * src/db/seed-data.ts is explicitly labelled demonstration content.
 */
import { getResolved } from "../src/db/client";
import { runMigrations } from "../src/db/migrate";
import { seedIfEmpty } from "../src/db/seed";
import { refreshSearchIndex } from "../src/lib/search";
import { config } from "../src/lib/env";

async function main() {
  const { db, runner, mode } = await getResolved();
  const applied = await runMigrations(runner);
  let seeded = false;
  if (config.seedDemoData) {
    seeded = await seedIfEmpty(db, runner);
  }
  const indexed = await refreshSearchIndex(runner);
  console.log(JSON.stringify({ mode, applied, seeded, searchDocuments: indexed }, null, 2));
  await runner.close();
}

main().catch((error) => {
  console.error("seed failed:", error instanceof Error ? error.message : error);
  process.exit(1);
});
