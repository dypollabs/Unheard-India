import { beforeAll, describe, expect, it } from "vitest";
import "./setup";
import { getDatabase, getRunner } from "@/db/client";
import { refreshSearchIndex } from "@/lib/search";

describe("database bootstrap, schema and demo seed", () => {
  beforeAll(async () => {
    await getDatabase();
  });

  it("creates every table from the migrations", async () => {
    const runner = await getRunner();
    const { rows } = await runner.query<{ count: string }>(
      "select count(*)::text as count from information_schema.tables where table_schema = 'public'",
    );
    expect(Number(rows[0].count)).toBeGreaterThan(30);
  });

  it("seeds published demo cases with permanent identities", async () => {
    const runner = await getRunner();
    const cases = await runner.query<{ permanent_id: string; is_demo: boolean }>(
      "select permanent_id, is_demo from cases where workflow_state = 'published'",
    );
    expect(cases.rows.length).toBe(10);
    for (const row of cases.rows) {
      expect(row.permanent_id).toMatch(/^#UI\d{2}[A-Z]{2}\d{2}$/);
      expect(row.is_demo).toBe(true);
    }
    const identities = await runner.query<{ count: string }>("select count(*)::text as count from case_identities");
    expect(Number(identities.rows[0].count)).toBe(cases.rows.length);
  });

  it("pins the identity payload hash and blocks mutation at the database level", async () => {
    const runner = await getRunner();
    await expect(
      runner.query("update case_identities set payload_hash = 'tampered'", []),
    ).rejects.toThrow(/immutable/i);
    await expect(runner.query("delete from case_identities", [])).rejects.toThrow(/append-only/i);
  });

  it("keeps the audit log append-only", async () => {
    const runner = await getRunner();
    await runner.query(
      "insert into audit_log (actor_type, action, outcome) values ('system', 'test.append', 'success')",
    );
    await expect(runner.query("update audit_log set outcome = 'tampered'", [])).rejects.toThrow(/append-only/i);
    await expect(runner.query("delete from audit_log", [])).rejects.toThrow(/append-only/i);
  });

  it("supports every case having multiple documented locations", async () => {
    const runner = await getRunner();
    const { rows } = await runner.query<{ case_id: string; states: string }>(
      `select cl.case_id, count(distinct l.state_code)::text as states
         from case_locations cl join locations l on l.id = cl.location_id
        group by cl.case_id having count(distinct l.state_code) > 1`,
    );
    expect(rows.length).toBeGreaterThan(0);
  });

  it("builds a search index for every case entity", async () => {
    const runner = await getRunner();
    const count = await refreshSearchIndex(runner);
    expect(count).toBeGreaterThan(40);
  });
});
