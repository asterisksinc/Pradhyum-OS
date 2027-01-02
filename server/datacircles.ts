import 'server-only';
import { createHash, randomUUID } from 'node:crypto';
import type { PoolClient } from 'pg';
import type { Row } from '../schema/entities';
import { clean } from '../schema/validate';
import { listIn, mapCompany, mapContact, mapDeal, mapInvoice } from '../lib/datacircles';
import { dayOf, diffDays } from '../lib/time';
import { HttpError } from './auth';
import { pool, tx } from './db';
import { upsert } from './repo';
/** Reads DataCircles with a read-only key that lives only in the server's environment. It never writes there. */
const key = () => process.env.DATACIRCLES_API_KEY?.trim(), base = () => process.env.DATACIRCLES_URL ?? 'https://app.datacircles.in/api/v1';
export const dcReady = () => !!key();
const WHY: Record<number, string> = { 401: 'DataCircles did not accept the key. It may be wrong or expired: make a new one and save it in Vercel.', 402: 'The DataCircles subscription is not active, so its API is off.', 403: 'The DataCircles plan or key does not allow this.', 429: 'The DataCircles call limit is used up. It will be tried again tomorrow.' };
async function get(path: string): Promise<any> {
  for (let i = 0; ; i++) {
    let r: Response; try { r = await fetch(base() + path, { headers: { authorization: `Bearer ${key()}`, accept: 'application/json' }, signal: AbortSignal.timeout(20000), redirect: 'error', cache: 'no-store' }); } catch { if (i < 2) { await new Promise((ok) => setTimeout(ok, 1500 * (i + 1))); continue; } throw new HttpError(502, 'DataCircles did not answer.', 'dc'); }
    if (r.ok) { const j = await r.json().catch(() => null); if (j === null) throw new HttpError(502, 'DataCircles sent something unreadable.', 'dc'); return j; }
    if (r.status >= 500 && i < 2) { await new Promise((ok) => setTimeout(ok, 1500 * (i + 1))); continue; } throw new HttpError(502, WHY[r.status] ?? `DataCircles answered with an error (${r.status}).`, 'dc');
  }
}
async function all(kind: string): Promise<any[]> { const out = new Map<string, any>(); for (let page = 1; page <= 50; page++) { const j = await get(`/${kind}?page=${page}&limit=100`), xs = listIn(j), n = out.size; for (const x of xs) out.set(String(x.id ?? x._id), x); const total = Number(j?.total ?? j?.pagination?.total ?? NaN); if (!xs.length || out.size === n || (Number.isFinite(total) ? out.size >= total : xs.length < 50)) break; } return [...out.values()]; }
/** The same record always gets the same id here, so an update never makes a double. */
const uid = (t: string, ext: string) => { const h = createHash('sha256').update(`${t}:${ext}`).digest('hex'); return `${h.slice(0, 8)}-${h.slice(8, 12)}-5${h.slice(13, 16)}-a${h.slice(17, 20)}-${h.slice(20, 32)}`; };
const run = (c: PoolClient, v: Record<string, unknown>) => { const now = new Date().toISOString(); return upsert(c, 'dc_runs', { ...clean('dc_runs', v), id: randomUUID(), created_at: now, updated_at: now, deleted_at: null } as Row); };
export async function syncDataCircles(by: string): Promise<{ ok: boolean; note: string }> {
  if (!dcReady()) throw new HttpError(409, 'DataCircles is not connected yet. Add the key in Vercel first.', 'dc_off');
  try {
    const today = dayOf(), [co, ct, de, iv] = [await all('companies'), await all('contacts'), await all('deals'), await all('invoices')], had = new Map<string, Row>((await pool().query('SELECT * FROM dc_companies')).rows.map((r: Row) => [r.ext_id, r]));
    const companies = []; for (const x of co) { const m = mapCompany(x), old = had.get(m.ext_id); if (!old?.detail_on || diffDays(old.detail_on, today) >= 7) { const j = await get(`/companies/${encodeURIComponent(m.ext_id)}`), d = mapCompany({ ...x, ...(j?.data ?? j?.company ?? j) }); companies.push({ ...d, ext_id: m.ext_id, name: m.name || d.name, detail_on: today }); } else companies.push({ ...old, name: m.name || old.name, email: m.email ?? old.email, website: m.website ?? old.website }); }
    const set: [string, Record<string, any>[]][] = [['dc_companies', companies], ['dc_contacts', ct.map(mapContact)], ['dc_deals', de.map(mapDeal)], ['dc_invoices', iv.map(mapInvoice)]], news: string[] = [];
    const note = await tx(async (c) => {
      await c.query('SELECT pg_advisory_xact_lock(727002)'); const now = new Date().toISOString();
      for (const [t, rows] of set) {
        const before = new Map<string, Row>((await c.query(`SELECT * FROM "${t}"`)).rows.map((r: Row) => [r.ext_id, r])), keep: string[] = [], first = before.size === 0;
        for (const r of rows) { if (!r.ext_id) continue; const b = before.get(r.ext_id); r.name ??= undefined; if ('name' in r && !r.name) r.name = 'No name'; if (t === 'dc_deals') { if (!r.title) r.title = 'No title'; const moved = b && b.status !== r.status; r.was = moved ? b.status : b?.was ?? null; r.changed_on = moved ? today : b?.changed_on ?? null; if (!first && !b) news.push(`New deal: ${r.title}${r.company ? `, ${r.company}` : ''}`); if (moved) news.push(`${r.title}: ${b.status ?? 'no status'} to ${r.status ?? 'no status'}`); } else if (!first && !b && t !== 'dc_contacts') news.push(t === 'dc_companies' ? `New company: ${r.name}` : `New invoice: ${r.number ?? 'no number'}`); const id = uid(t, r.ext_id); keep.push(id); await upsert(c, t, { ...clean(t, r), id, created_at: b?.created_at ?? now, updated_at: now, deleted_at: null } as Row); }
        await c.query(`UPDATE "${t}" SET deleted_at = now(), updated_at = now() WHERE deleted_at IS NULL AND NOT (id = ANY($1))`, [keep]);
      }
      const text = news.length ? news.slice(0, 40).join('\n') : 'Nothing new'; await run(c, { ok: true, by, companies: companies.length, contacts: ct.length, deals: de.length, invoices: iv.length, note: text }); return text;
    });
    await pool().query("DELETE FROM dc_runs WHERE created_at < now() - interval '90 days'"); return { ok: true, note };
  } catch (e) { const note = e instanceof HttpError ? e.message : 'The update stopped because of an unexpected record. Nothing was changed.'; if (!(e instanceof HttpError)) console.error('[datacircles]', (e as Error).message); await tx((c) => run(c, { ok: false, by, note })).catch(() => {}); return { ok: false, note }; }
}
export const hoursSince = async () => { const r = (await pool().query('SELECT max(created_at) AS at FROM dc_runs WHERE ok')).rows[0]?.at; return r ? (Date.now() - +new Date(r)) / 36e5 : Infinity; };
