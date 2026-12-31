import { useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import StarterKit from '@tiptap/starter-kit';
import { Placeholder } from '@tiptap/extensions';
import { Bold, Heading2, ImagePlus, Italic, List, ListOrdered, Quote, Redo2, Trash2, Undo2 } from 'lucide-react';
import { ENTITIES, MUSCLES, type Field, type Row } from '../schema/entities';
import { clean, findDuplicate, InvalidRow } from '../schema/validate';
import { live } from '../lib/engine';
import { rs, toPaise, today as _t } from './form-util';
import { backend, create, data, fail, remove, toast, ui, update, useData, useUI, type FormReq } from './store';
import { shrink } from './backend';
import { reschedule } from './actions';
import { Btn, Go, Ib, Modal } from './kit';

export function Rich({ value, on, placeholder, bare, label }: { value: string; on: (html: string) => void; placeholder?: string; bare?: boolean; label: string }) {
  const cb = useRef(on); cb.current = on;
  const e = useEditor({ immediatelyRender: false, extensions: [StarterKit.configure({ heading: { levels: [2, 3] }, link: { openOnClick: false, protocols: ['https', 'http', 'mailto'] } }), Placeholder.configure({ placeholder: placeholder ?? '' })], content: value, editorProps: { attributes: { 'aria-label': label, role: 'textbox', 'aria-multiline': 'true' } }, onUpdate: ({ editor }: any) => cb.current(editor.isEmpty ? '' : editor.getHTML()), shouldRerenderOnTransaction: true } as any);
  useEffect(() => { if (e && !e.isFocused && value !== (e.isEmpty ? '' : e.getHTML())) e.commands.setContent(value, { emitUpdate: false }); }, [value, e]);
  if (!e) return <div className="rt"><div className="tiptap" /></div>;
  const c = () => e.chain().focus() as any, T = (icon: any, l: string, run: () => void, on = false) => <Ib sm label={l} icon={icon} className={on ? 'on' : ''} aria-pressed={on} onMouseDown={(x) => x.preventDefault()} onClick={run} />;
  return <div className={`rt ${bare ? 'bare' : ''}`}><div className="tools" role="toolbar" aria-label="Formatting">{T(Bold, 'Bold', () => c().toggleBold().run(), e.isActive('bold'))}{T(Italic, 'Italic', () => c().toggleItalic().run(), e.isActive('italic'))}{T(Heading2, 'Heading', () => c().toggleHeading({ level: 2 }).run(), e.isActive('heading'))}{T(List, 'Bullet list', () => c().toggleBulletList().run(), e.isActive('bulletList'))}{T(ListOrdered, 'Numbered list', () => c().toggleOrderedList().run(), e.isActive('orderedList'))}{T(Quote, 'Quote', () => c().toggleBlockquote().run(), e.isActive('blockquote'))}{T(Undo2, 'Undo', () => c().undo().run())}{T(Redo2, 'Redo', () => c().redo().run())}</div><EditorContent editor={e} /></div>;
}
export function ImageField({ value, on, label }: { value: string | null; on: (id: string | null) => void; label: string }) {
  const [busy, set] = useState(false);
  return <div className="row wrap">{value && <a href={backend.fileUrl(value)} target="_blank" rel="noreferrer"><img src={backend.fileUrl(value)} alt={label} style={{ height: 72, borderRadius: 8, display: 'block' }} /></a>}<label className="btn sm" style={{ cursor: 'pointer' }}><ImagePlus size={15} aria-hidden /> {busy ? 'Saving image…' : value ? 'Replace' : 'Add image'}<input className="sr" type="file" accept="image/*" disabled={busy} onChange={async (e) => { const f = e.target.files?.[0]; e.target.value = ''; if (!f) return; set(true); try { on(await backend.upload(await shrink(f))); } catch (x) { fail(x); } finally { set(false); } }} /></label>{value && <Btn k="sm ghost" onClick={() => on(null)}>Remove</Btn>}</div>;
}
export const refOptions = (f: Field, v: Record<string, any>, key: string, table: string) => {
  let r = live(data()[f.ref!]).filter((x) => !x.archived && x.id !== v.id);
  if (table === 'transactions') { if (key === 'category_id') r = r.filter((x) => x.ledger === v.ledger && x.flow === v.type); if (key === 'account_id') r = r.filter((x) => x.ledger === v.ledger); if (key === 'invoice_id') r = r.filter((x) => x.status === 'issued'); }
  if ((table === 'budgets' || table === 'payables') && key === 'category_id') r = r.filter((x) => x.ledger === v.ledger && x.flow === 'expense');
  if (table === 'tasks' && key === 'project_id' && v.company_id) r = r.filter((x) => !x.company_id || x.company_id === v.company_id);
  const t = ENTITIES[f.ref!].title, n = (x: Row) => f.ref === 'invoices' ? `${x.client} ${x.number ?? ''} ${rs(x.amount)}` : f.ref === 'accounts' ? `${x.name} (${x.ledger})` : String(x[t] ?? '');
  return r.sort((a, b) => (a.sort ?? 0) - (b.sort ?? 0) || n(a).localeCompare(n(b))).map((x) => ({ id: x.id, name: n(x) }));
};
export function Input({ table, k, v, set, err, first, idp = 'f' }: { table: string; k: string; v: Record<string, any>; set: (k: string, x: any) => void; err?: string; first?: boolean; idp?: string }) {
  const f = ENTITIES[table].fields[k], id = `${idp}-${table}-${k}`, x = v[k] ?? '', desc = err ? id + '-e' : f.hint ? id + '-h' : undefined, a = { id, 'aria-invalid': !!err, 'aria-describedby': desc, 'data-first': first ? '' : undefined, required: f.req } as any, wide = ['long', 'rich', 'file', 'tags'].includes(f.t) || first;
  if (k === 'muscles') { const on: string[] = Array.isArray(x) ? x : []; return <div className="fld w" role="group" aria-labelledby={id + '-l'}><span className="lb" id={id + '-l'}>{f.label}</span><div className="row wrap" style={{ gap: 6 }}>{MUSCLES.map((m) => <button key={m} type="button" className="pill" aria-pressed={on.includes(m)} onClick={() => set(k, on.includes(m) ? on.filter((y) => y !== m) : [...on, m])}><span>{cap(m)}</span></button>)}</div><span className="hint">{f.hint}. Leave empty and it uses what this kind of session usually works.</span></div>; }
  if (f.t === 'bool') return <div className="fld w"><label className="chk"><input id={id} type="checkbox" checked={!!v[k]} onChange={(e) => set(k, e.target.checked)} />{f.label}</label></div>;
  const el = f.t === 'long' ? <textarea {...a} rows={3} value={x} onChange={(e) => set(k, e.target.value)} />
    : f.t === 'rich' ? <Rich label={f.label} value={x} on={(h) => set(k, h)} /> : f.t === 'file' ? <ImageField label={f.label} value={v[k] ?? null} on={(i) => set(k, i)} />
    : f.t === 'enum' ? <select {...a} value={x} onChange={(e) => set(k, e.target.value)}>{f.opts!.map((o) => <option key={o} value={o}>{cap(o)}</option>)}</select>
    : f.t === 'ref' ? <select {...a} value={x} onChange={(e) => set(k, e.target.value || null)}><option value="">{f.req ? 'Choose…' : 'None'}</option>{refOptions(f, v, k, table).map((o) => <option key={o.id} value={o.id}>{o.name}</option>)}</select>
    : f.t === 'money' ? <div className="moneyin"><input {...a} inputMode="decimal" autoComplete="off" value={x} onChange={(e) => set(k, e.target.value)} placeholder="0" /></div>
    : <input {...a} type={{ date: 'date', time: 'time', int: 'text', num: 'text', url: 'text' }[f.t as string] ?? 'text'} inputMode={f.t === 'int' ? 'numeric' : f.t === 'num' ? 'decimal' : undefined} autoComplete="off" value={Array.isArray(x) ? x.join(', ') : x} onChange={(e) => set(k, e.target.value)} placeholder={f.t === 'tags' ? 'Separate with commas' : undefined} />;
  return <div className={`fld ${wide ? 'w' : ''}`}>{['rich', 'file'].includes(f.t) ? <span className="lb">{f.label}</span> : <label htmlFor={id}>{f.label}{!f.req && f.t !== 'enum' && <span className="dim" style={{ fontWeight: 400 }}> (optional)</span>}</label>}{el}{err ? <span className="err" id={id + '-e'} role="alert">{err}</span> : f.hint && <span className="hint" id={id + '-h'}>{f.hint}</span>}</div>;
}
export const cap = (s: string) => (s ? s[0].toUpperCase() + s.slice(1) : s);
/** Turns what was typed into stored values. */
export function parse(table: string, v: Record<string, any>, keys: string[]) {
  const out: Record<string, any> = {}, err: Record<string, string> = {};
  for (const k of keys) { const f = ENTITIES[table].fields[k]; let x = v[k]; if (f.t === 'money' && x !== '' && x !== null && x !== undefined) { const p = toPaise(x); if (p === null) { err[k] = 'Enter an amount such as 1,250 or 99.50'; continue; } x = p; } if (['int', 'num'].includes(f.t) && typeof x === 'string') { x = x.replace(/,/g, '').trim(); if (x && !Number.isFinite(Number(x))) { err[k] = `${f.label} must be a number`; continue; } } out[k] = x; }
  if (Object.keys(err).length) throw new InvalidRow(err); return out;
}
export const toForm = (table: string, r: Record<string, any>) => Object.fromEntries(Object.entries(r).map(([k, x]) => [k, ENTITIES[table].fields[k]?.t === 'money' && typeof x === 'number' ? String(x / 100) : x]));
const HIDE = ['sort', 'original_due', 'postpone_count', 'completed_on', 'completed_at', 'currency', 'paid_on', 'manual'];
export function defaults(table: string, preset: Record<string, unknown> = {}) { const v: Record<string, any> = {}; for (const [k, f] of Object.entries(ENTITIES[table].fields)) v[k] = f.def ?? (f.req && f.t === 'date' ? _t() : f.t === 'tags' ? [] : null); return toForm(table, { ...v, ...preset }); }

export function FormHost() { const { form } = useUI(); return form ? <EntityForm key={form.table + (form.row?.id ?? 'new')} {...form} /> : null; }
function EntityForm({ table, row, preset, fields, more, title, onSaved }: FormReq) {
  const E = ENTITIES[table], all = Object.keys(E.fields).filter((k) => !HIDE.includes(k)), main = fields ?? all, extra = more ?? []; useData();
  const [v, setV] = useState<Record<string, any>>(() => (row ? toForm(table, row) : defaults(table, preset))), [err, setErr] = useState<Record<string, string>>({}), [open, setOpen] = useState(!!row && extra.some((k) => row[k] && row[k] !== 'none' && String(row[k]).length)), [dup, setDup] = useState(false), form = useRef<HTMLFormElement>(null);
  const keys = useMemo(() => [...main, ...extra], [main, extra]), set = (k: string, x: any) => { setV((o) => ({ ...o, [k]: x, ...(table === 'transactions' && (k === 'ledger' || k === 'type') ? { category_id: null, account_id: null, invoice_id: null, to_account_id: null } : {}) })); setErr((e) => ({ ...e, [k]: '' })); setDup(false); };
  const close = () => ui({ form: null });
  const save = async () => {
    try {
      const p = parse(table, v, keys), base = row ? {} : { ...preset }; let r: Row;
      if (table === 'transactions' && !dup) { const full = clean(table, { ...row, ...base, ...p }); if (findDuplicate({ ...full, id: row?.id }, data())) { setDup(true); return; } }
      if (row) { const { due_date, ...rest } = p; if (table === 'tasks' && 'due_date' in p && (due_date || null) !== (row.due_date ?? null)) { r = await update(table, row.id, rest); await reschedule(r, due_date || null, 'Changed while editing'); } else r = await update(table, row.id, p); } else r = await create(table, { ...base, ...p });
      close(); toast(`${E.label} saved`); onSaved?.(r);
    } catch (e) { if (e instanceof InvalidRow) { setErr(e.errors); if (Object.keys(e.errors).some((k) => extra.includes(k))) setOpen(true); const hid = Object.keys(e.errors).find((k) => !keys.includes(k)); if (hid) toast(e.errors[hid], { bad: true }); setTimeout(() => form.current?.querySelector<HTMLElement>('[aria-invalid=true]')?.focus()); } else throw e; }
  };
  return <Modal title={title ?? `${row ? 'Edit' : 'New'} ${E.label.toLowerCase()}`} onClose={close} foot={<>{row && <Btn k="ghost bad" icon={Trash2} style={{ marginRight: 'auto' }} onClick={() => { close(); remove(table, row.id).catch(fail); }}>Delete</Btn>}<Btn onClick={close}>Cancel</Btn><Go k="pri" on={save}>{dup ? 'Save anyway' : 'Save'}</Go></>}>
    <form ref={form} className="form" noValidate onSubmit={(e) => { e.preventDefault(); save().catch(fail); }}>{main.map((k, i) => <Input key={k} table={table} k={k} v={v} set={set} err={err[k]} first={i === 0} />)}{extra.length > 0 && !open && <div className="w"><Btn k="sm ghost" onClick={() => setOpen(true)}>More details</Btn></div>}{open && extra.map((k) => <Input key={k} table={table} k={k} v={v} set={set} err={err[k]} />)}{dup && <p className="w chip yellow" style={{ whiteSpace: 'normal', padding: '8px 12px' }} role="alert">The same amount on the same day is already recorded. Save it only if this is a second payment.</p>}<button type="submit" hidden /></form>
  </Modal>;
}
