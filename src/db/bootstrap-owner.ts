import { randomUUID } from 'node:crypto';
import { hash } from '@node-rs/argon2';
import { Pool } from 'pg';

async function main() {
  const username = process.env.BOOTSTRAP_OWNER_USERNAME?.trim().toLowerCase();
  const displayName = process.env.BOOTSTRAP_OWNER_DISPLAY_NAME?.trim() || 'Platform Owner';
  const password = process.env.BOOTSTRAP_OWNER_PASSWORD;
  const connectionString = process.env.DATABASE_URL_DIRECT ?? process.env.DATABASE_URL;

  if (!connectionString || !username || !password) {
    console.error('Set DATABASE_URL_DIRECT, BOOTSTRAP_OWNER_USERNAME, and BOOTSTRAP_OWNER_PASSWORD.');
    process.exit(1);
  }
  if (password.length < 14) {
    console.error('BOOTSTRAP_OWNER_PASSWORD must be at least 14 characters.');
    process.exit(1);
  }

  const passwordHash = await hash(password, {
    algorithm: 2, // Argon2id
    memoryCost: 19456,
    timeCost: 2,
    parallelism: 1,
  });

  const pool = new Pool({ connectionString, max: 1 });
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const existingOwner = await client.query('SELECT id FROM admin_users WHERE is_owner = true LIMIT 1');
    if ((existingOwner.rowCount ?? 0) > 0) {
      console.error('An owner account already exists. One-time bootstrap refused.');
      await client.query('ROLLBACK');
      process.exit(1);
    }

    const userId = `usr_${randomUUID()}`;
    await client.query(
      `INSERT INTO admin_users (id, username, display_name, password_hash, is_owner, mfa_enabled)
       VALUES ($1, $2, $3, $4, true, false)`,
      [userId, username, displayName, passwordHash],
    );
    await client.query(
      `INSERT INTO roles (id, name, description)
       VALUES ('role-owner', 'owner', 'Full platform ownership')
       ON CONFLICT (id) DO NOTHING`,
    );
    await client.query(
      'INSERT INTO admin_user_roles (user_id, role_id, granted_by) VALUES ($1, $2, $3) ON CONFLICT DO NOTHING',
      [userId, 'role-owner', 'bootstrap'],
    );
    await client.query(
      `INSERT INTO audit_events (correlation_id, actor_id, actor_type, action, target_entity, target_id, outcome, summary_json)
       VALUES ($1, $2, 'system_job', 'owner.bootstrap', 'admin_user', $2, 'success', $3::jsonb)`,
      [randomUUID(), userId, JSON.stringify({ username })],
    );
    await client.query('COMMIT');
    console.log(`Owner account '${username}' provisioned. Remove BOOTSTRAP_OWNER_* env vars and enrol TOTP at /rstmc.`);
  } catch (err) {
    await client.query('ROLLBACK');
    console.error('Owner bootstrap failed:', err);
    process.exit(1);
  } finally {
    client.release();
    await pool.end();
  }
}

void main();
