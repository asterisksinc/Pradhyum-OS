import { TABLES, type Data, type Row } from '../schema/entities';

/** What makes two records the same thing even when their ids differ. Tables that are not listed are never merged. */
const norm = (s: unknown) => String(s ?? '').replace(/\([^)]*\)/g, '').replace(/\s+/g, ' ').trim().toLowerCase();
const by = (...ks: string[]) => (r: Row) => ks.map((k) => norm(r[k])).join('|');
const SAME: Record<string, (r: Row) => string> = {
  companies: by('name'), clients: by('name'), projects: by('name'), goals: by('title'), milestones: by('goal_id', 'title'), habits: by('name'), supplements: by('name'), pillars: by('name'),
  reminders: by('text'), categories: by('ledger', 'flow', 'name'), training_plans: by('weekday', 'type', 'name'), settings: by('key'), body_metrics: by('date'), wishes: by('title'), activities: by('title'),
  leads: by('name'), books: by('title'), ig_stats: by('handle', 'date'), trend_reels: by('url'), accounts: by('name'), payables: by('ledger', 'name'),
};
const empty = (v: unknown) => v === null || v === undefined || v === '' || (Array.isArray(v) && !v.length);

/**
 * Fits an export into data that is already there. A record the app already holds under another id is not added twice:
 * yours stays, its blank fields are filled from the file, and everything in the file that pointed to it is re-pointed.
 */
export function mergeImport(D: Data, rows: { table: string; row: Row }[]) {
  const map = new Map<string, string>(), out: { table: string; row: Row }[] = []; let matched = 0;
  const T = (t: string) => TABLES.indexOf(t as any), re = (r: Row): Row => { const x: any = { ...r }; for (const k in x) if (k !== 'id' && typeof x[k] === 'string' && map.has(x[k])) x[k] = map.get(x[k]); return x; };
  const sorted = [...rows].sort((a, b) => T(a.table) - T(b.table)), taken = new Set<string>();
  // Goals can point to other goals, so every match is found first and links are rewritten afterwards.
  for (const { table, row } of sorted) {
    const key = SAME[table], have = ((D as any)[table] ?? []) as Row[]; if (!key || row.deleted_at || have.some((h) => h.id === row.id && !h.deleted_at)) continue;
    const mine = have.filter((h) => !h.deleted_at && !taken.has(h.id)), k = key(re(row)); if (!k.replace(/\|/g, '')) continue;
    let hit = mine.find((h) => key(h) === k);
    if (!hit && table === 'accounts') { const kind = (r: Row) => !r.deleted_at && r.ledger === row.ledger && r.kind === row.kind, a = have.filter(kind), b = rows.filter((x) => x.table === 'accounts' && kind(x.row)); if (a.length === 1 && b.length === 1 && !taken.has(a[0].id)) hit = a[0]; }
    if (hit) { map.set(row.id, hit.id); taken.add(hit.id); }
  }
  for (const { table, row } of sorted) {
    const id = map.get(row.id), r = re(row); if (!id) { out.push({ table, row: r }); continue; }
    matched++; const h = ((D as any)[table] as Row[]).find((x) => x.id === id)!, add = Object.keys(r).filter((k) => !['id', 'created_at', 'updated_at', 'deleted_at'].includes(k) && empty(h[k]) && !empty(r[k]) && r[k] !== id);
    if (add.length) out.push({ table, row: { ...h, ...Object.fromEntries(add.map((k) => [k, r[k]])), updated_at: new Date().toISOString() } as Row });
  }
  return { rows: out, matched, added: rows.length - matched };
}

/**
 * Finds things that are in the app twice (an import on top of a finished setup) and works out how to make them one.
 * The copy that more records point to stays, blanks are filled from the other, links are moved, and the extra is put in the bin, not erased.
 */
export function mergeTwins(D: Data): { rows: { table: string; row: Row }[]; extra: number; by: Record<string, number> } {
  const map = new Map<string, string>(), fill = new Map<string, Record<string, unknown>>(), by: Record<string, number> = {}, refs = new Map<string, number>(), all = (t: string) => ((D as any)[t] ?? []) as Row[], alive = (t: string) => all(t).filter((r) => !r.deleted_at), now = new Date().toISOString();
  for (const t of TABLES) if (t !== 'audit_log') for (const r of alive(t)) for (const k in r) if (k !== 'id' && typeof r[k] === 'string' && r[k].length === 36) refs.set(r[k], (refs.get(r[k]) ?? 0) + 1);
  const re = (r: Row): Row => { const x: any = { ...r }; for (const k in x) if (k !== 'id' && typeof x[k] === 'string' && map.has(x[k])) x[k] = map.get(x[k]); return x; }, full = (r: Row) => Object.values(r).filter((v) => !empty(v)).length;
  const join = (t: string, g: Row[], best?: (a: Row, b: Row) => number) => { const s = [...g].sort(best ?? ((a, b) => (refs.get(b.id) ?? 0) - (refs.get(a.id) ?? 0) || full(b) - full(a) || (a.created_at! < b.created_at! ? 1 : -1))), [keep, ...rest] = s, add: Record<string, unknown> = {}; for (const r of rest) { map.set(r.id, keep.id); by[t] = (by[t] ?? 0) + 1; for (const k in r) if (!['id', 'created_at', 'updated_at', 'deleted_at'].includes(k) && empty(keep[k]) && !empty(r[k]) && empty(add[k])) add[k] = r[k]; } if (Object.keys(add).length) fill.set(keep.id, add); };
  for (const t of TABLES) {
    const key = SAME[t]; if (!key || t === 'settings' || t === 'accounts') continue; const g = new Map<string, Row[]>();
    for (const r of alive(t)) { const k = key(re(r)); if (k.replace(/\|/g, '')) g.set(k, [...(g.get(k) ?? []), r]); }
    for (const x of g.values()) if (x.length > 1) join(t, x, t === 'body_metrics' ? (a, b) => (a.updated_at! < b.updated_at! ? 1 : -1) : undefined);
  }
  // Two bank accounts are one only when the extra is untouched: nothing in it, no bank check, no payment.
  const kinds = new Map<string, Row[]>(); for (const a of alive('accounts')) { const k = `${a.ledger}|${a.kind}`; kinds.set(k, [...(kinds.get(k) ?? []), a]); }
  for (const g of kinds.values()) if (g.length > 1) { const used = g.filter((a) => a.opening_balance || refs.get(a.id)), idle = g.filter((a) => !used.includes(a)); if (used.length <= 1 && idle.length) join('accounts', used.length ? [used[0], ...idle] : idle); }
  const rows: { table: string; row: Row }[] = []; if (!map.size) return { rows, extra: 0, by };
  for (const t of TABLES) if (t !== 'audit_log') for (const r of alive(t)) {
    if (map.has(r.id)) { rows.push({ table: t, row: { ...r, deleted_at: now, updated_at: now } }); continue; }
    const x: any = { ...re(r), ...Object.fromEntries(Object.entries(fill.get(r.id) ?? {}).map(([k, v]) => [k, typeof v === 'string' && map.has(v) ? map.get(v) : v])) }; for (const k in x) if (k !== 'id' && x[k] === r.id) x[k] = null;
    if (Object.keys(x).some((k) => x[k] !== r[k])) rows.push({ table: t, row: { ...x, updated_at: now } });
  }
  return { rows, extra: map.size, by };
}
