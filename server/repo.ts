import 'server-only';
import type { PoolClient } from 'pg';
import { randomUUID } from 'node:crypto';
import { emptyData, ENTITIES, MIRROR, TABLES, type Data, type Row } from '../schema/entities';
import { clean, crossCheck, InvalidRow } from '../schema/validate';
import { settings } from '../lib/engine';
import { setZone } from '../lib/time';
import { pool, tx } from './db';
import { HttpError } from './auth';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, cols = (t: string) => ['id', 'created_at', 'updated_at', 'deleted_at', ...Object.keys(ENTITIES[t].fields)];
const list = (t: string) => cols(t).map((c) => `"${c}"`).join(', ');
export async function loadAll(): Promise<Data> { const D = emptyData(); const r = await Promise.all(TABLES.map((t) => pool().query(`SELECT ${list(t)} FROM "${t}" WHERE deleted_at IS NULL${t === 'audit_log' ? ' ORDER BY created_at DESC LIMIT 1000' : t === 'dc_runs' ? ' ORDER BY created_at DESC LIMIT 30' : ''}`))); TABLES.forEach((t, i) => { D[t] = r[i].rows; }); setZone(settings(D).timezone); return D; }
export async function upsert(c: PoolClient, t: string, row: Row) { const k = cols(t); await c.query(`INSERT INTO "${t}" (${list(t)}) VALUES (${k.map((_, i) => `$${i + 1}`).join(', ')}) ON CONFLICT (id) DO UPDATE SET ${k.filter((x) => !['id', 'created_at'].includes(x)).map((x) => `"${x}" = EXCLUDED."${x}"`).join(', ')}`, k.map((x) => row[x] ?? (ENTITIES[t].fields[x]?.t === 'tags' ? [] : null))); }
const stamp = (v: unknown, d: string) => (typeof v === 'string' && !Number.isNaN(Date.parse(v)) ? new Date(v).toISOString() : d);
function shape(t: string, raw: any): Row { if (!ENTITIES[t] || t === 'audit_log' || MIRROR.includes(t)) throw new HttpError(404, 'Unknown record type.'); if (!UUID.test(raw?.id)) throw new HttpError(400, 'This record has no valid id.'); const now = new Date().toISOString(); return { ...clean(t, raw), id: raw.id, created_at: stamp(raw.created_at, now), updated_at: now, deleted_at: raw.deleted_at ? stamp(raw.deleted_at, now) : null } as Row; }
/** Only the records this row points at, so rules are checked again on the server without loading everything. */
async function related(c: PoolClient, t: string, row: Row): Promise<Data> { const D = emptyData(); for (const [k, f] of Object.entries(ENTITIES[t].fields)) if (f.t === 'ref' && row[k]) D[f.ref!].push(...(await c.query(`SELECT ${list(f.ref!)} FROM "${f.ref}" WHERE id = $1 AND deleted_at IS NULL`, [row[k]])).rows); if (t === 'task_dependencies') D.task_dependencies = (await c.query('SELECT * FROM task_dependencies WHERE deleted_at IS NULL AND id <> $1', [row.id])).rows; if (t === 'goals') D.goals = (await c.query('SELECT * FROM goals WHERE deleted_at IS NULL')).rows; return D; }
/** Only sending and signing may move a document past draft, and nobody can edit what a client has received. */
function guardDocument(before: Row | undefined, row: Row) {
  const LOCK = ['kind', 'client_name', 'client_company', 'client_email', 'client_phone', 'client_address', 'date', 'valid_until', 'data'], MARK = ['sent_at', 'viewed_at', 'signed_at', 'signer_name', 'emailed_at'], was = before?.status ?? 'draft', same = (k: string) => String(before?.[k] ?? '') === String(row[k] ?? '');
  if (row.status !== was && !(row.status === 'cancelled' && was !== 'signed')) throw new HttpError(409, was === 'signed' ? 'This document is signed. It cannot be changed.' : 'Only sending and signing can change this status.'); if (MARK.some((k) => !same(k))) throw new HttpError(409, 'Dates of sending and signing are set by the system.');
  if (was !== 'draft' && LOCK.some((k) => !same(k))) throw new HttpError(409, 'This document has already gone to the client. Make a new version to change it.');
}
const diff = (a: any, b: any) => JSON.stringify(Object.fromEntries(Object.entries(a ?? {}).filter(([k, v]) => !['updated_at', 'bytes'].includes(k) && JSON.stringify(v) !== JSON.stringify(b?.[k])))).slice(0, 8000);
export async function save(t: string, raw: any, system = false) {
  const row = shape(t, raw);
  await tx(async (c) => {
    const before = (await c.query(`SELECT ${list(t)} FROM "${t}" WHERE id = $1 FOR UPDATE`, [row.id])).rows[0] as Row | undefined; if (t === 'documents') guardDocument(before, row); if (!system && t === 'messages' && !before && row.channel === 'email' && row.status === 'sent') throw new HttpError(409, 'An email is only marked as sent when it was sent from here.');
    if (!row.deleted_at) { const bad = crossCheck(t, row, await related(c, t, row)), hit = Object.fromEntries(Object.entries(bad).filter(([k]) => !before || JSON.stringify(before[k]) !== JSON.stringify(row[k]) || ENTITIES[t].fields[k]?.t !== 'ref')); if (Object.keys(hit).length) throw new InvalidRow(hit); }
    await upsert(c, t, row);
    if (ENTITIES[t].audit || (row.deleted_at && !before?.deleted_at)) { const now = new Date().toISOString(); await upsert(c, 'audit_log', { id: randomUUID(), created_at: now, updated_at: now, deleted_at: null, actor: 'you', action: !before ? 'create' : row.deleted_at && !before.deleted_at ? 'delete' : before.deleted_at && !row.deleted_at ? 'restore' : 'update', tbl: t, row_id: row.id, before: before ? diff(before, row) : null, after: diff(row, before) } as Row); }
  });
}
export async function saveMany(rows: { table: string; row: any }[]) { if (!Array.isArray(rows) || rows.length > 1500) throw new HttpError(400, 'Send at most 1500 records at once.'); const now = new Date().toISOString(); await tx(async (c) => { await c.query('SET CONSTRAINTS ALL DEFERRED'); for (const { table, row } of rows) if (table !== 'audit_log' && !MIRROR.includes(table)) { if (table === 'documents' && (await c.query("SELECT 1 FROM documents WHERE id = $1 AND status <> 'draft'", [UUID.test(row?.id) ? row.id : randomUUID()])).rowCount) continue; if (table === 'settings') await c.query('DELETE FROM settings WHERE key = $1 AND id <> $2', [row?.key, UUID.test(row?.id) ? row.id : randomUUID()]); await upsert(c, table, shape(table, row)); } await upsert(c, 'audit_log', { id: randomUUID(), created_at: now, updated_at: now, deleted_at: null, actor: 'you', action: 'import', tbl: 'many', row_id: null, before: null, after: `${rows.length} records` } as Row); }); }
