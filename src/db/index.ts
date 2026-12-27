/**
 * ============================================================================
 * SECTION: POSTGRESQL CONNECTION POOL (OBJECT METHOD)
 * FILE:    src/db/index.ts
 * PURPOSE: Lazy singleton pg.Pool and Drizzle ORM client bound to src/db/schema.ts.
 * API/ENV: SQL_HOST, SQL_USER, SQL_PASSWORD, SQL_DB_NAME (never uses DATABASE_URL).
 * EDIT:    Import `{ db, isDatabaseConfigured }` in backend services for type-safe SQL queries.
 * ============================================================================
 */
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import * as schema from './schema.ts';

declare global {
  var _postgresPool: Pool | undefined;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(
    process.env['SQL_HOST'] &&
      process.env['SQL_USER'] &&
      process.env['SQL_PASSWORD'] &&
      process.env['SQL_DB_NAME'],
  );
}

export const createPool = () => {
  if (!global._postgresPool) {
    const useSsl = process.env['SQL_SSL'] === 'true';
    const port = process.env['SQL_PORT'] ? Number(process.env['SQL_PORT']) : undefined;
    global._postgresPool = new Pool({
      host: process.env['SQL_HOST'],
      port: Number.isFinite(port) ? port : undefined,
      user: process.env['SQL_USER'],
      password: process.env['SQL_PASSWORD'],
      database: process.env['SQL_DB_NAME'],
      ssl: useSsl ? { rejectUnauthorized: false } : false,
      max: 10,
      connectionTimeoutMillis: 15000,
    });

    global._postgresPool.on('error', (err) => {
      console.error('Unexpected error on idle SQL pool client:', err);
    });
  }
  return global._postgresPool;
};

const pool = createPool();
export const db = drizzle(pool, { schema });
