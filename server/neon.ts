import pg from 'pg';
import fs from 'node:fs';
import path from 'node:path';

const { Pool } = pg;

let pool: pg.Pool | null = null;

export function isNeonConfigured(): boolean {
  const url = process.env.DATABASE_URL?.trim();
  return Boolean(url && (url.startsWith('postgresql://') || url.startsWith('postgres://')));
}

export function getNeonPool(): pg.Pool | null {
  if (!isNeonConfigured()) return null;
  if (!pool) {
    pool = new Pool({
      connectionString: process.env.DATABASE_URL,
      ssl: { rejectUnauthorized: false },
      max: 10,
      idleTimeoutMillis: 30000,
    });
  }
  return pool;
}

/**
 * Ensures the Neon PostgreSQL schema and key-value state table exist when DATABASE_URL is provided.
 * Uses strictly parameterized queries and avoids logging connection credentials.
 */
export async function ensureNeonTables(): Promise<boolean> {
  const p = getNeonPool();
  if (!p) return false;
  const schemaPath = path.resolve(process.cwd(), 'sql', 'neon_schema.sql');
  try {
    if (fs.existsSync(schemaPath)) {
      const schemaSql = fs.readFileSync(schemaPath, 'utf-8');
      await p.query(schemaSql);
    }
    await p.query(`
      CREATE TABLE IF NOT EXISTS app_state_snapshots (
        state_key VARCHAR(64) PRIMARY KEY,
        payload JSONB NOT NULL,
        updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
      );
    `);
    return true;
  } catch (err) {
    console.error('[SIMTAHFIDZ] Failed to initialize Neon PostgreSQL schema:', (err as Error).message);
    return false;
  }
}

export async function loadNeonSnapshot<T>(key: string): Promise<T | null> {
  const p = getNeonPool();
  if (!p) return null;
  try {
    const res = await p.query('SELECT payload FROM app_state_snapshots WHERE state_key = $1', [key]);
    if (res.rows.length > 0 && res.rows[0].payload) {
      return res.rows[0].payload as T;
    }
    return null;
  } catch {
    return null;
  }
}

export async function saveNeonSnapshot<T>(key: string, payload: T): Promise<boolean> {
  const p = getNeonPool();
  if (!p) return false;
  try {
    await p.query(
      `INSERT INTO app_state_snapshots (state_key, payload, updated_at)
       VALUES ($1, $2::jsonb, NOW())
       ON CONFLICT (state_key)
       DO UPDATE SET payload = EXCLUDED.payload, updated_at = NOW()`,
      [key, JSON.stringify(payload)]
    );
    return true;
  } catch (err) {
    console.error('[SIMTAHFIDZ] Neon snapshot write error:', (err as Error).message);
    return false;
  }
}
