import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { Pool } from 'pg';

async function main() {
  const connectionString = process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL;
  if (!connectionString) {
    console.error('Missing DATABASE_URL_DIRECT (or DATABASE_URL). Aborting migration.');
    process.exit(1);
  }

  const sqlPath = path.resolve(process.cwd(), 'drizzle/0000_initial.sql');
  const migrationSql = await readFile(sqlPath, 'utf8');

  const pool = new Pool({ connectionString, max: 1 });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    await client.query(migrationSql);
    await client.query('COMMIT');
    console.log('Migration 0000_initial.sql applied successfully.');
  } catch (error) {
    await client.query('ROLLBACK');
    console.error('Migration failed and was rolled back:', error);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

void main();
