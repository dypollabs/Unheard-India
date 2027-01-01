import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { describe, expect, it } from 'vitest';

describe('PostgreSQL Schema & Immutability Triggers (PGlite)', () => {
  it('enforces Case ID CHECK constraint, QR immutability, ID reservation, and append-only audit_events', async () => {
    const pg = new PGlite();
    const rawSql = await readFile(path.resolve(process.cwd(), 'drizzle/0000_initial.sql'), 'utf8');
    // PGlite in-memory runtime omits pg_trgm/unaccent by default; strip extension lines and trigram indexes for trigger verification.
    const compatibleSql = rawSql
      .replace(/^CREATE EXTENSION.*;$/gm, '')
      .replace(/^CREATE INDEX IF NOT EXISTS .*_trgm_idx.*;$/gm, '');
    await pg.exec(compatibleSql);

    // Invalid Case ID rejected by CHECK constraint
    await expect(
      pg.query(
        `INSERT INTO cases (case_id, title_en, short_description_en, overview_en, year_started, qr_payload)
         VALUES ('BAD-ID', 'Bad', 'Desc', 'Over', 2026, '{}')`,
      ),
    ).rejects.toThrow();

    // Valid Case ID succeeds and reserves ID automatically
    await pg.query(
      `INSERT INTO cases (case_id, title_en, short_description_en, overview_en, year_started, qr_payload)
       VALUES ('UI12AB34', 'Valid Test', 'Desc', 'Over', 2026, '{"id":"UI12AB34"}')`,
    );
    const reserved = await pg.query('SELECT case_id FROM reserved_case_ids WHERE case_id = $1', ['UI12AB34']);
    expect(reserved.rows).toHaveLength(1);

    // Changing immutable qr_payload rejected by trigger
    await expect(
      pg.query(`UPDATE cases SET qr_payload = '{"tampered":true}' WHERE case_id = 'UI12AB34'`),
    ).rejects.toThrow(/immutable/i);

    // Changing immutable case_id rejected by trigger
    await expect(
      pg.query(`UPDATE cases SET case_id = 'UI99ZZ99' WHERE case_id = 'UI12AB34'`),
    ).rejects.toThrow(/immutable/i);

    // audit_events UPDATE and DELETE blocked by trigger
    await pg.query(
      `INSERT INTO audit_events (correlation_id, actor_id, actor_type, action, target_entity, outcome)
       VALUES ('c1', 'usr_1', 'human_admin', 'test.write', 'case', 'success')`,
    );
    await expect(pg.query(`UPDATE audit_events SET action = 'tampered'`)).rejects.toThrow(/append-only/i);
    await expect(pg.query(`DELETE FROM audit_events`)).rejects.toThrow(/append-only/i);

    await pg.close();
  }, 20000);
});
