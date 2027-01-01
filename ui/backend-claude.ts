/** Storage for the page version, used by the browser tests: records live in the page's own database. */
import { emptyData, ENTITIES, TABLES, type Data, type Row } from '../schema/entities';
import { BackendError, type Backend } from './backend';

const use = (n: string): Promise<any> => (globalThis as any).claude?.use?.(n) ?? Promise.resolve(null);
const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const say = (e: any) => new BackendError(e?.code === 'quota_exceeded' ? 'Storage is full. Export your data in Settings, then delete old records.' : e?.code === 'resource_exhausted' ? 'Too many changes at once. Wait a moment and try again.' : e?.code === 'revoked' || e?.code === 'not_granted' ? 'This page lost access to its storage. Reload it.' : e?.message ?? 'That could not be saved.', e?.code);
/** Records that rarely change are read once, because a page may keep only 64 live connections open. */
const ONCE = new Set(['audit_log', 'content_versions', 'categories', 'companies', 'pillars', 'training_plans', 'reminders', 'supplements', 'dismissals', 'watch_creators', 'reviews', 'reports', 'commitments', 'workout_sets', 'book_notes', 'task_dependencies', 'balance_checks', 'body_metrics', 'budgets', 'accounts', 'lessons', 'memories', 'questions', 'ai_threads', 'ai_messages']);
let local: (table: string, row: Row) => void = () => {};
let db: any; const queue = new Map<string, Promise<unknown>>();
const write = (path: string, body: Record<string, unknown>) => {
  const run = async () => { for (let i = 0; ; i++) try { return await db.doc(path).set(body); } catch (e: any) { if (i < 3 && (e?.code === 'unavailable' || e?.code === 'resource_exhausted')) await wait(400 * 2 ** i + Math.random() * 300); else throw say(e); } };
  const p = (queue.get(path) ?? Promise.resolve()).catch(() => {}).then(run); queue.set(path, p); return p.finally(() => { if (queue.get(path) === p) queue.delete(path); });
};
const slim = (r: Row) => Object.fromEntries(Object.entries(r).filter(([, v]) => v !== undefined));

export const claudeBackend: Backend = {
  kind: 'claude',
  async load(onChange, onFail) {
    db = await use('db'); if (!db) throw new BackendError('Storage is not available in this view. Open the page while signed in to Claude.', 'no_db');
    const D: Data = emptyData(), seen = new Set<string>(); let ready = false, t: any;
    const emit = () => { clearTimeout(t); t = setTimeout(() => onChange({ ...D }), 30); };
    local = (table, row) => { if (!ONCE.has(table)) return; const i = D[table].findIndex((r) => r.id === row.id); D[table] = i < 0 ? [...D[table], row] : D[table].map((r) => (r.id === row.id ? row : r)); if (ready) emit(); };
    const first = await new Promise<Data>((ok, no) => {
      const slow = setTimeout(() => { if (!ready) no(new BackendError('Your data is taking too long to load. Check the connection and try again.', 'slow')); }, 25000), fill = (table: string, docs: any[]) => { D[table] = docs.map((d: any) => ({ ...d.data(), id: d.id })); }, done = (table: string) => { seen.add(table); if (!ready && seen.size === TABLES.length) { ready = true; clearTimeout(slow); ok({ ...D }); } }, bad = (e: any) => { if (!ready) { clearTimeout(slow); no(say(e)); } else onFail('Live updates stopped. Reload the page to continue.'); };
      for (const table of TABLES) if (ONCE.has(table)) db.collection(table).get().then((s: any) => { fill(table, s.docs); done(table); }, bad); else db.collection(table).onSnapshot((s: any) => { fill(table, s.docs); if (!s.metadata.fromCache) done(table); if (ready) emit(); }, bad);
    });
    // Bundles Claude left for you, such as your first setup. Each is unpacked once and never overwrites a record that exists.
    try { const box = await db.collection('inbox').get(); for (const d of box.docs) { const v = d.data(); if (v.done || !Array.isArray(v.rows)) continue; const rows = v.rows.filter((x: any) => x?.row?.id && D[x.table] && !D[x.table].some((r) => r.id === x.row.id)); await this.bulk(rows); rows.forEach((x: any) => { if (!D[x.table].some((r) => r.id === x.row.id)) D[x.table] = [...D[x.table], x.row]; }); await write(`inbox/${d.id}`, { done: true, at: new Date().toISOString(), count: rows.length }); } return { ...D }; } catch (e) { console.warn('inbox', e); return first; }
  },
  async put(table, row, before) { const actor = 'you';
    await write(`${table}/${row.id}`, slim(row)); local(table, row);
    const finance = ENTITIES[table].audit, removed = row.deleted_at && !before?.deleted_at;
    if (finance || removed) { const at = new Date().toISOString(), id = crypto.randomUUID(); const diff = (a: any, b: any) => JSON.stringify(Object.fromEntries(Object.entries(a ?? {}).filter(([k, v]) => k !== 'updated_at' && JSON.stringify(v) !== JSON.stringify(b?.[k])))).slice(0, 4000);
      await write(`audit_log/${id}`, { id, created_at: at, updated_at: at, deleted_at: null, actor, action: !before ? 'create' : removed ? 'delete' : before.deleted_at && !row.deleted_at ? 'restore' : 'update', tbl: table, row_id: row.id, before: before ? diff(before, row) : null, after: diff(row, before) }); }
  },
  async bulk(rows) { for (let i = 0; i < rows.length; i += 8) { await Promise.all(rows.slice(i, i + 8).map(({ table, row }) => write(`${table}/${row.id}`, slim(row)).then(() => local(table, row)))); if (rows.length > 40) await wait(120); } },
  async dictation() { return use('dictation'); },
  async speak(text) { const t = await use('tts'); if (!t) throw new BackendError('Voice is not available in this view.', 'no_tts'); await t.speak(text.slice(0, 1900), { language: 'en', rate: 0.92 }).catch((e: any) => { if (e?.code === 'rate_limited') throw new BackendError('Too many voice requests. Wait a moment.'); }); },
  async upload(blob) { const a = await use('assets'); if (!a) throw new BackendError('Image storage is not available in this view.'); try { return (await a.upload(blob)).id; } catch (e: any) { throw new BackendError(e?.message ?? 'The image could not be saved.'); } },
  fileUrl: (id) => '/_blob/' + encodeURIComponent(id),
  async download(name, text, type) { const d = await use('downloads'); if (!d) throw new BackendError('Downloads are not available in this view.'); try { await d.save({ filename: name, data: new Blob([text], { type }) }); } catch (e: any) { if (e?.code !== 'declined') throw new BackendError(e?.message ?? 'The file could not be saved.'); } },
};
