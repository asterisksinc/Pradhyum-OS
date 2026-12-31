import { ENTITIES, type Data, type Row } from './entities';

const DATE = /^\d{4}-\d{2}-\d{2}$/, TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const LIMIT: Record<string, number> = { text: 500, long: 20000, rich: 200000, url: 2000, file: 200 };
export const isDate = (s: unknown) => typeof s === 'string' && DATE.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && new Date(s + 'T00:00:00Z').toISOString().startsWith(s);

export class InvalidRow extends Error { constructor(public errors: Record<string, string>) { super(Object.values(errors)[0] ?? 'Invalid'); } }

/** Checks and normalises input against the entity. `partial` is used for updates. Unknown fields are dropped. */
export function clean(table: string, input: Record<string, unknown>, partial = false): Record<string, unknown> {
  const def = ENTITIES[table];
  if (!def) throw new InvalidRow({ _: `Unknown table ${table}` });
  const out: Record<string, unknown> = {}, err: Record<string, string> = {};
  for (const [k, fd] of Object.entries(def.fields)) {
    if (partial && !(k in input)) continue;
    let v = input[k];
    if (v === undefined) v = fd.def ?? null;
    if (typeof v === 'string' && !['long', 'rich'].includes(fd.t)) v = v.trim();
    if (v === '' || v === null) {
      if (fd.req) { err[k] = `${fd.label.replace(/\?$/, '')} is needed`; continue; }
      out[k] = fd.t === 'enum' ? fd.def : fd.t === 'bool' ? false : fd.t === 'tags' ? [] : ['long', 'rich'].includes(fd.t) && v === '' ? '' : null;
      continue;
    }
    switch (fd.t) {
      case 'int': case 'money': case 'num': {
        const n = typeof v === 'number' ? v : Number(v);
        if (!Number.isFinite(n) || (fd.t !== 'num' && !Number.isInteger(n))) { err[k] = `${fd.label} must be a ${fd.t === 'num' ? '' : 'whole '}number`; break; }
        if (Math.abs(n) > 9e14) { err[k] = `${fd.label} is too large`; break; }
        if (fd.min !== undefined && n < fd.min) err[k] = fd.t === 'money' ? `${fd.label} must be more than zero` : `${fd.label} must be at least ${fd.min}`;
        else if (fd.max !== undefined && n > fd.max) err[k] = `${fd.label} can be at most ${fd.max}`;
        else out[k] = n; break;
      }
      case 'date': if (isDate(v)) out[k] = v; else err[k] = `${fd.label} is not a valid date`; break;
      case 'time': if (TIME.test(String(v))) out[k] = v; else err[k] = `${fd.label} must look like 09:30`; break;
      case 'ts': { const d = new Date(String(v)); if (Number.isNaN(+d)) err[k] = `${fd.label} is not a valid time`; else out[k] = d.toISOString(); break; }
      case 'bool': out[k] = v === true || v === 'true'; break;
      case 'enum': if (fd.opts!.includes(String(v))) out[k] = v; else err[k] = `${fd.label} must be one of: ${fd.opts!.join(', ')}`; break;
      case 'tags': out[k] = (Array.isArray(v) ? v : String(v).split(',')).map((s) => String(s).trim().slice(0, 60)).filter(Boolean).slice(0, 30); break;
      case 'url': { const s = /^[a-z]+:/i.test(String(v)) ? String(v) : 'https://' + v; if (/^https?:\/\/[^\s]+$/i.test(s)) out[k] = s; else err[k] = `${fd.label} must be a web address`; break; }
      default: { const s = String(v), max = LIMIT[fd.t] ?? 500; if (s.length > max) err[k] = `${fd.label} is longer than ${max} characters`; else out[k] = s; }
    }
  }
  if (Object.keys(err).length) throw new InvalidRow(err);
  return out;
}

/** Rules that need other records. Runs in the browser and again on the server. Returns field errors. */
export function crossCheck(table: string, row: Record<string, any>, D: Data): Record<string, string> {
  const err: Record<string, string> = {};
  const find = (t: string, id: unknown) => (id ? D[t]?.find((r) => r.id === id && !r.deleted_at) : undefined);
  for (const [k, fd] of Object.entries(ENTITIES[table].fields))
    if (fd.t === 'ref' && row[k] && !find(fd.ref!, row[k])) err[k] = `${fd.label} no longer exists`;
  if (table === 'transactions') {
    const a = find('accounts', row.account_id), b = find('accounts', row.to_account_id), c = find('categories', row.category_id);
    if (row.type === 'transfer') {
      if (!a) err.account_id = 'Choose the account the money leaves';
      if (!b) err.to_account_id = 'Choose the account the money reaches';
      if (a && b && a.id === b.id) err.to_account_id = 'Choose two different accounts';
      if (a && a.ledger !== row.ledger) err.account_id = `This account is not in the ${row.ledger} ledger`;
    } else {
      if (row.to_account_id) err.to_account_id = 'Only transfers have a second account';
      if (a && a.ledger !== row.ledger) err.account_id = `${a.name} is a ${a.ledger} account. Personal and business money stay separate.`;
      if (c && (c.ledger !== row.ledger || c.flow !== row.type)) err.category_id = `${c.name} is a ${c.ledger} ${c.flow} category`;
    }
    if (row.invoice_id && (row.type !== 'income' || row.ledger !== 'business')) err.invoice_id = 'Only business income can pay an invoice';
  }
  if (table === 'budgets') { const c = find('categories', row.category_id); if (c && (c.ledger !== row.ledger || c.flow !== 'expense')) err.category_id = 'Choose an expense category from the same ledger'; }
  if (table === 'work_sessions' && row.ended_at) {
    const ms = +new Date(row.ended_at) - +new Date(row.started_at);
    if (ms < 0) err.ended_at = 'Punch-out must be after punch-in'; else if (ms > 864e5) err.ended_at = 'A session cannot be longer than 24 hours';
  }
  if (table === 'sleep_logs' && row.woke_at) {
    const ms = +new Date(row.woke_at) - +new Date(row.bed_at);
    if (ms <= 0) err.woke_at = 'You must wake up after going to bed'; else if (ms > 20 * 36e5) err.woke_at = 'One night cannot be longer than 20 hours';
  }
  if (table === 'books' && row.total_pages && row.current_page > row.total_pages) err.current_page = 'Current page is past the end of the book';
  if (table === 'goals' && row.parent_id) {
    let p: Row | undefined = find('goals', row.parent_id), n = 0;
    while (p && n++ < 20) { if (p.id === row.id) { err.parent_id = 'A goal cannot roll up to itself'; break; } p = find('goals', p.parent_id); }
  }
  if (table === 'task_dependencies') {
    const seen = new Set<string>(), walk = (id: string): boolean => { if (id === row.task_id) return true; if (seen.has(id)) return false; seen.add(id); return D.task_dependencies.some((d) => !d.deleted_at && d.task_id === id && walk(d.depends_on_id)); };
    if (walk(row.depends_on_id)) err.depends_on_id = 'That would make two tasks wait for each other';
  }
  return err;
}

/** Same ledger, type, amount and day, with matching merchant or description. */
export const findDuplicate = (row: Record<string, any>, D: Data) => D.transactions.find((t) => t.id !== row.id && !t.deleted_at && t.type === row.type && t.ledger === row.ledger && t.amount === row.amount && t.date === row.date
  && ((t.merchant || t.description || '').trim().toLowerCase() === (row.merchant || row.description || '').trim().toLowerCase()));
