import { useSyncExternalStore } from 'react';
import { emptyData, ENTITIES, type Data, type Row } from '../schema/entities';
import { clean, crossCheck, InvalidRow } from '../schema/validate';
import { live, settings } from '../lib/engine';
import { dayOf, setZone } from '../lib/time';
import { BackendError, type Backend } from './backend';

export interface Toast { id: number; text: string; bad?: boolean; undo?: () => void; why?: string; act?: { label: string; run: () => void } }
interface State { data: Data; status: 'loading' | 'ready' | 'failed'; error: string; toasts: Toast[]; saving: number }
let S: State = { data: emptyData(), status: 'loading', error: '', toasts: [], saving: 0 };
const subs = new Set<() => void>(), pending = new Map<string, Row>();
const set = (p: Partial<State>) => { S = { ...S, ...p }; subs.forEach((f) => f()); };
const sub = (f: () => void) => { subs.add(f); return () => subs.delete(f); };
export const useStore = () => useSyncExternalStore(sub, () => S, () => S);
export const useData = () => useStore().data;
export const data = () => S.data;
export let backend: Backend;

const overlay = (D: Data) => { if (!pending.size) return D; const out = { ...D }; for (const [k, row] of pending) { const t = k.split('/')[0]; out[t] = [...(out[t] ?? []).filter((r) => r.id !== row.id), row]; } return out; };
export async function boot(b: Backend) {
  backend = b; set({ status: 'loading', error: '' });
  try { const d = await b.load((x) => { set({ data: overlay({ ...emptyData(), ...x }) }); setZone(settings(S.data).timezone); }, (m) => toast(m, { bad: true })); setZone(settings({ ...emptyData(), ...d }).timezone); set({ data: overlay({ ...emptyData(), ...d }), status: 'ready' }); }
  catch (e) { set({ status: 'failed', error: (e as Error).message }); }
}

let tid = 0;
export function toast(text: string, o: Omit<Toast, 'id' | 'text'> = {}) {
  const t = { id: ++tid, text, ...o }; set({ toasts: [...S.toasts.slice(-2), t] });
  setTimeout(() => dropToast(t.id), o.why ? 12000 : o.undo ? 7000 : o.bad ? 6500 : 3000);
}
export const dropToast = (id: number) => set({ toasts: S.toasts.filter((t) => t.id !== id) });
export const fail = (e: unknown) => toast(e instanceof InvalidRow ? Object.values(e.errors)[0] : e instanceof Error ? e.message : 'That did not work.', { bad: true });

const place = (table: string, row: Row | null, id: string) => { const rest = S.data[table].filter((r) => r.id !== id); set({ data: { ...S.data, [table]: row ? [...rest, row] : rest } }); };
/** Saves wait for earlier saves of the same record, and of any record they point at, so nothing arrives out of order. */
const inflight = new Map<string, Promise<unknown>>();
async function save(table: string, row: Row, before: Row | null, actor: 'you' | 'claude') {
  const k = `${table}/${row.id}`; pending.set(k, row); place(table, row, row.id); set({ saving: S.saving + 1 });
  const wait = [row.id, ...Object.entries(ENTITIES[table].fields).filter(([, f]) => f.t === 'ref').map(([n]) => row[n] as string)].map((id) => inflight.get(id)).filter(Boolean);
  const job = Promise.allSettled(wait).then(() => backend.put(table, row, before, actor)); inflight.set(row.id, job);
  try { await job; }
  catch (e) { if (pending.get(k) === row) { pending.delete(k); place(table, before, row.id); } throw e instanceof BackendError ? e : new BackendError((e as Error)?.message ?? 'Not saved'); }
  finally { if (inflight.get(row.id) === job) inflight.delete(row.id); if (pending.get(k) === row) pending.delete(k); set({ saving: S.saving - 1 }); }
}
type Opt = { actor?: 'you' | 'claude' };
/** Validates, shows the change at once, then saves. Rejects (and rolls back) if saving fails. */
export async function create(table: string, input: Record<string, unknown>, o: Opt = {}): Promise<Row> {
  const now = new Date().toISOString(), row = { ...clean(table, input), id: (input.id as string) ?? crypto.randomUUID(), created_at: now, updated_at: now, deleted_at: null } as Row;
  const bad = crossCheck(table, row, S.data); if (Object.keys(bad).length) throw new InvalidRow(bad);
  await save(table, row, null, o.actor ?? 'you'); return row;
}
export async function update(table: string, id: string, patch: Record<string, unknown>, o: Opt = {}): Promise<Row> {
  const before = S.data[table].find((r) => r.id === id); if (!before) throw new BackendError(`This ${ENTITIES[table].label.toLowerCase()} no longer exists.`);
  const row = { ...before, ...clean(table, patch, true), updated_at: new Date().toISOString() } as Row, bad = crossCheck(table, row, S.data);
  const touched = Object.fromEntries(Object.entries(bad).filter(([k]) => k in patch || ENTITIES[table].fields[k]?.t !== 'ref')); if (Object.keys(touched).length) throw new InvalidRow(touched);
  await save(table, row, before, o.actor ?? 'you'); return row;
}
const setDeleted = (table: string, id: string, at: string | null) => { const b = S.data[table].find((r) => r.id === id)!; return save(table, { ...b, deleted_at: at, updated_at: new Date().toISOString() }, b, 'you'); };
/** Hides the record and offers undo. Nothing is erased. */
export async function remove(table: string, id: string) { await setDeleted(table, id, new Date().toISOString()); toast(`${ENTITIES[table].label} deleted`, { undo: () => setDeleted(table, id, null).catch(fail) }); }
export const restore = (table: string, id: string) => setDeleted(table, id, null);
/** Hides a record without a message, for changes that are part of something larger. */
export const erase = (table: string, id: string) => setDeleted(table, id, new Date().toISOString());
export const run = (p: Promise<unknown>) => p.catch(fail);
export async function setSetting(key: string, value: unknown) { const r = live(S.data.settings).find((x) => x.key === key), v = JSON.stringify(value); return r ? update('settings', r.id, { value: v }) : create('settings', { key, value: v }); }
export const today = () => dayOf();

/* ---------- tiny UI state shared across screens ---------- */
type UI = { form: null | FormReq; ask: null | AskReq; palette: boolean; menu: null | MenuReq; sheet: null | { name: string; arg?: any }; clock: number };
export interface FormReq { table: string; row?: Row; preset?: Record<string, unknown>; fields?: string[]; more?: string[]; title?: string; onSaved?: (r: Row) => void }
export interface AskReq { mode: any; prompt?: string; title?: string; shareJournal?: boolean; key: number }
export interface MenuReq { x: number; y: number; items: (MenuItem | null)[] }
export interface MenuItem { label: string; icon?: any; run: () => void; bad?: boolean }
let U: UI = { form: null, ask: null, palette: false, menu: null, sheet: null, clock: Date.now() };
const us = new Set<() => void>(); export const ui = (p: Partial<UI>) => { U = { ...U, ...p }; us.forEach((f) => f()); };
export const useUI = () => useSyncExternalStore((f) => { us.add(f); return () => us.delete(f); }, () => U, () => U);
export const openForm = (f: FormReq) => ui({ form: f, menu: null });
let ak = 0; export const ask = (a: Omit<AskReq, 'key'>) => ui({ ask: { ...a, key: ++ak }, menu: null, palette: false });
/** Closes only the window it was made for, so a slow save cannot shut one opened after it. */
export const closerOf = (s: UI['sheet']) => () => { if (U.sheet === s) ui({ sheet: null }); };
export const sheet = (name: string, arg?: any) => ui({ sheet: { name, arg }, menu: null });

/* ---------- routes ---------- */
export const routeMode = { hash: false };
const read = () => (routeMode.hash ? location.hash.slice(1) : location.pathname.slice(1)) || 'now';
let R = 'now'; const rs = new Set<() => void>(); const sync = () => { R = read(); rs.forEach((f) => f()); };
export const initRoute = (hash: boolean) => { routeMode.hash = hash; sync(); addEventListener(hash ? 'hashchange' : 'popstate', sync); };
export const go = (r: string) => { if (r === R) return; if (routeMode.hash) location.hash = r; else history.pushState(null, '', '/' + r); sync(); scrollTo(0, 0); };
export const useRoute = () => useSyncExternalStore((f) => { rs.add(f); return () => rs.delete(f); }, () => R, () => 'now');
