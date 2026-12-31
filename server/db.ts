import 'server-only';
import pg from 'pg';
pg.types.setTypeParser(1082, (v) => v); // date stays YYYY-MM-DD
pg.types.setTypeParser(20, (v) => Number(v)); // bigint paise: safe up to 9e15
pg.types.setTypeParser(1184, (v) => new Date(v).toISOString());
const url = () => process.env.DATABASE_URL || process.env.POSTGRES_URL;
export const hasDb = () => !!url();
const g = globalThis as { __pool?: pg.Pool };
export const pool = () => (g.__pool ??= new pg.Pool({ connectionString: url(), max: 5, idleTimeoutMillis: 10000, connectionTimeoutMillis: 10000 }));
export async function tx<T>(fn: (c: pg.PoolClient) => Promise<T>): Promise<T> { const c = await pool().connect(); try { await c.query('BEGIN'); const r = await fn(c); await c.query('COMMIT'); return r; } catch (e) { await c.query('ROLLBACK').catch(() => {}); throw e; } finally { c.release(); } }
