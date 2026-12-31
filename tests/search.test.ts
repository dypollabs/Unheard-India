import { beforeAll, describe, expect, it } from "vitest";
import "./setup";
import { getDatabase, getRunner } from "@/db/client";
import { refreshSearchIndex, search, suggest } from "@/lib/search";
import type { SqlRunner } from "@/db/client";

/**
 * Search behaviour, including a regression test for operator precedence in the
 * SQL: `title ~~ '%' || $2 || '%'` parses as `(title ~~ '%') || …`, which
 * PostgreSQL rejects as "argument of AND must be type boolean, not type text".
 * The public page swallowed that error, so it could only be caught here.
 */
describe("archive search", () => {
  let runner: SqlRunner;

  beforeAll(async () => {
    await getDatabase();
    runner = await getRunner();
    await refreshSearchIndex(runner);
  });

  it("finds a record by keyword", async () => {
    const result = await search(runner, "chalk", { limit: 5 });
    expect(result.hits.length).toBeGreaterThan(0);
    expect(result.hits[0].caseRef).toMatch(/^#UI/);
  });

  it("tolerates typos without merging distinct records", async () => {
    const result = await search(runner, "witnes", { limit: 10 });
    expect(result.hits.length).toBeGreaterThan(0);
    const titles = result.hits.map((hit) => `${hit.entityType}:${hit.entityId}`);
    // Each row is one entity: duplicates would indicate a join fan-out.
    expect(new Set(titles).size).toBe(titles.length);
  });

  it("resolves a pasted Case ID to exactly one record", async () => {
    const first = await search(runner, "chalk", { limit: 1 });
    const caseRef = first.hits[0].caseRef as string;
    const byId = await search(runner, caseRef.replace("#", "").toLowerCase(), { limit: 5 });
    expect(byId.hits.length).toBe(1);
    expect(byId.hits[0].caseRef).toBe(caseRef);
    expect(byId.hits[0].matchKind).toBe("identifier");
  });

  it("returns an empty result rather than an error for unmatched input", async () => {
    const result = await search(runner, "zzzzqqqxyz", { limit: 5 });
    expect(result.hits).toEqual([]);
    expect(result.total).toBe(0);
  });

  it("never throws for punctuation, very long input or SQL fragments", async () => {
    for (const query of ["100%", "a_b", "'; drop table cases; --", "x".repeat(400), "%", "_"]) {
      const result = await search(runner, query, { limit: 3 });
      expect(result.hits.length).toBeLessThanOrEqual(3);
    }
  });

  it("suggests completions for a prefix", async () => {
    const suggestions = await suggest(runner, "dev", 5);
    expect(suggestions.length).toBeGreaterThan(0);
  });
});
