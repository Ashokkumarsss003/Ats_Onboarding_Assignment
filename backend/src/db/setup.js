import { readFile } from 'node:fs/promises';
import { pathToFileURL } from 'node:url';
import pg from 'pg';
import { pool, withTransaction } from './pool.js';
import { seed } from './seed.js';

/** Creates the database named in DATABASE_URL if it does not exist yet. */
async function ensureDatabase() {
  const url = new URL(process.env.DATABASE_URL);
  const name = decodeURIComponent(url.pathname.slice(1));
  url.pathname = '/postgres';
  const admin = new pg.Client({ connectionString: url.toString() });
  await admin.connect();
  try {
    const { rowCount } = await admin.query('SELECT 1 FROM pg_database WHERE datname = $1', [name]);
    if (!rowCount) await admin.query(`CREATE DATABASE ${admin.escapeIdentifier(name)}`);
  } finally {
    await admin.end();
  }
}

export async function setupDatabase({ reset = false } = {}) {
  await ensureDatabase();
  if (reset) {
    await pool.query(
      'DROP TABLE IF EXISTS onboarding_tasks, interviews, stage_history, candidates, jobs, tenants CASCADE',
    );
  }
  await pool.query(await readFile(new URL('./schema.sql', import.meta.url), 'utf8'));
  await withTransaction(seed);
}

if (import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    await setupDatabase({ reset: process.argv.includes('--reset') });
    console.log('Database is ready.');
  } catch (err) {
    console.error('Database setup failed:', err.message || err.code);
    process.exitCode = 1;
  } finally {
    await pool.end();
  }
}
