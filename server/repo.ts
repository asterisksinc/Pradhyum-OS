import 'server-only';
import type { PoolClient } from 'pg';
import { randomUUID } from 'node:crypto';
import { emptyData, ENTITIES, TABLES, type Data, type Row } from '../schema/entities';
import { clean, crossCheck, InvalidRow } from '../schema/validate';
import { settings } from '../lib/engine';
import { setZone } from '../lib/time';
import { pool, tx } from './db';
import { HttpError } from './auth';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, cols = (t: string) => ['id', 'created_at', 'updated_at', 'deleted_at', ...Object.keys(ENTITIES[t].fields)];
const list = (t: string) => cols(t).map((c) => `"${c}"`).join(', ');
export async function loadAll(): Promise<Data> { const D = emptyData(); const r = await Promise.all(TABLES.map((t) => pool().query(`SELECT ${list(t)} FROM "${t}" WHERE deleted_at IS NULL${t === 'audit_log' ? ' ORDER BY created_at DESC LIMIT 1000' : ''}`))); TABLES.forEach((t, i) => { D[t] = r[i].rows; }); setZone(settings(D).timezone); return D; }
async function upsert(c: PoolClient, t: string, row: Row) { const k = cols(t); await c.query(`INSERT INTO "${t}" (${list(t)}) VALUES (${k.map((_, i) => `$${i + 1}`).join(', ')}) ON CONFLICT (id) DO UPDATE SET ${k.filter((x) => !['id', 'created_at'].includes(x)).map((x) => `"${x}" = EXCLUDED."${x}"`).join(', ')}`, k.map((x) => row[x] ?? (ENTITIES[t].fields[x]?.t === 'tags' ? [] : null))); }
const stamp = (v: unknown, d: string) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : d);
function shape(t: string, raw: any): Row { if (!ENTITIES[t] || t === 'audit_log') throw new HttpError(404, 'Unknown record type.'); if (!UUID.test(raw?.id)) throw new HttpError(400, 'This record has no valid id.'); const now = new Date().toISOString(); return { ...clean(t, raw), id: raw.id, created_at: stamp(raw.created_at, now), updated_at: now, deleted_at: raw.deleted_at ? stamp(raw.deleted_at, now) : null } as Row; }
/** Only the records this row points at, so rules are checked again on the server without loading everything. */
async function related(c: PoolClient, t: string, row: Row): Promise<Data> { const D = emptyData(); for (const [k, f] of Object.entries(ENTITIES[t].fields)) if (f.t === 'ref' && row[k]) D[f.ref!].push(...(await c.query(`SELECT ${list(f.ref!)} FROM "${f.ref}" WHERE id = $1 AND deleted_at IS NULL`, [row[k]])).rows); if (t === 'task_dependencies') D.task_dependencies = (await c.query('SELECT * FROM task_dependencies WHERE deleted_at IS NULL AND id <> $1', [row.id])).rows; if (t === 'goals') D.goals = (await c.query('SELECT * FROM goals WHERE deleted_at IS NULL')).rows; return D; }
const diff = (a: any, b: any) => JSON.stringify(Object.fromEntries(Object.entries(a ?? {}).filter(([k, v]) => !['updated_at', 'bytes'].includes(k) && JSON.stringify(v) !== JSON.stringify(b?.[k])))).slice(0, 8000);
export async function save(t: string, raw: any, actor: 'you' | 'claude') {
  const row = shape(t, raw);
  await tx(async (c) => {
    const before = (await c.query(`SELECT ${list(t)} FROM "${t}" WHERE id = $1 FOR UPDATE`, [row.id])).rows[0] as Row | undefined;
    if (!row.deleted_at) { const bad = crossCheck(t, row, await related(c, t, row)), hit = Object.fromEntries(Object.entries(bad).filter(([k]) => !before || JSON.stringify(before[k]) !== JSON.stringify(row[k]) || ENTITIES[t].fields[k]?.t !== 'ref')); if (Object.keys(hit).length) throw new InvalidRow(hit); }
    await upsert(c, t, row);
    if (ENTITIES[t].audit || actor === 'claude' || (row.deleted_at && !before?.deleted_at)) { const now = new Date().toISOString(); await upsert(c, 'audit_log', { id: randomUUID(), created_at: now, updated_at: now, deleted_at: null, actor, action: !before ? 'create' : row.deleted_at && !before.deleted_at ? 'delete' : before.deleted_at && !row.deleted_at ? 'restore' : 'update', tbl: t, row_id: row.id, before: before ? diff(before, row) : null, after: diff(row, before) } as Row); }
  });
}
export async function saveMany(rows: { table: string; row: any }[]) { if (!Array.isArray(rows) || rows.length > 1500) throw new HttpError(400, 'Send at most 1500 records at once.'); const now = new Date().toISOString(); await tx(async (c) => { await c.query('SET CONSTRAINTS ALL DEFERRED'); for (const { table, row } of rows) if (table !== 'audit_log') { if (table === 'settings') await c.query('DELETE FROM settings WHERE key = $1 AND id <> $2', [row?.key, UUID.test(row?.id) ? row.id : randomUUID()]); await upsert(c, table, shape(table, row)); } await upsert(c, 'audit_log', { id: randomUUID(), created_at: now, updated_at: now, deleted_at: null, actor: 'you', action: 'import', tbl: 'many', row_id: null, before: null, after: `${rows.length} records` } as Row); }); }
