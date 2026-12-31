import { useState } from 'react';
import { Pencil, Plus, Trash2, X } from 'lucide-react';
import type { Row } from '../../schema/entities';
import { amountOf, categoryFor, firstDue, fixedCosts, lineOf } from '../../lib/fixed';
import { live } from '../../lib/engine';
import { fShort, monthOf, rel, rs, toPaise } from '../../lib/time';
import { create, fail, openForm, remove, run, sheet, today as T, toast, useData } from '../store';
import { payNow } from '../actions';
import { Btn, Card, Empty, Go, Ib, Modal, More, nameOf, Stat } from '../kit';

const NAME: Record<string, string> = { business: 'Asterisks.Inc', personal: 'Personal' };
const edit = (p: Row) => openForm({ table: 'payables', title: 'Edit fixed cost', row: p, fields: ['name', 'amount', 'ledger', 'category_id', 'due_date', 'day'] });

export function Fixed() {
  const D = useData(), today = T(), F = fixedCosts(D, today), month = monthOf(today);
  const list = (ledger: 'business' | 'personal') => { const f = F[ledger]; return <Card title={`${NAME[ledger]}: ${rs(f.total)} a month`} right={<Btn k="sm" icon={Plus} onClick={() => sheet('fixed', { ledger })}>Add</Btn>}>{f.rows.length ? <ul className="list">{f.rows.map((p) => { const late = p.due_date < today, done = p.paid_on && monthOf(p.paid_on) === month && monthOf(p.due_date) > month; return <li key={p.id}><div className="bd"><button type="button" className="tt" onClick={() => edit(p)}>{p.name}</button><div className="mt"><span style={late ? { color: 'var(--red-t)' } : undefined}>{done ? `Paid ${fShort(p.paid_on)}, next ${fShort(p.due_date)}` : late ? `Was due ${rel(p.due_date, today).toLowerCase()}` : `Due ${fShort(p.due_date)}`}</span><span>{nameOf(D.categories, p.category_id) || 'No category'}</span></div></div><b className="num" style={{ fontWeight: 400 }}>{rs(p.amount)}</b>{!done && <Btn k="sm" aria-label={`Mark ${p.name} as paid`} onClick={() => payNow(p)}>Paid</Btn>}<More label={`More for ${p.name}`} items={[{ label: 'Edit', icon: Pencil, run: () => edit(p) }, null, { label: 'Remove', icon: Trash2, bad: true, run: () => run(remove('payables', p.id)) }]} /></li>; })}</ul> : <Empty title={ledger === 'business' ? 'No fixed business costs yet' : 'No fixed personal costs yet'} action={<Btn onClick={() => sheet('fixed', { ledger })}>Add fixed costs</Btn>}>{ledger === 'business' ? 'Rent, tools and team: what the company pays whether or not a client does.' : 'EMIs, rent, insurance and memberships.'}</Empty>}</Card>; };
  return <div className="stack"><Card pad><Stat items={[{ label: 'Fixed costs a month', value: rs(F.total), note: `${rs(F.total * 12)} a year` }, { label: 'To pay in the next 7 days', value: rs(F.business.left + F.personal.left), note: F.business.late.length + F.personal.late.length ? `${F.business.late.length + F.personal.late.length} late` : undefined }, { label: 'Recurring client income', value: rs(F.recurring), note: 'Retainers running today' }, { label: F.gap < 0 ? 'Business short by' : 'Left after business costs', value: <span style={F.gap < 0 ? { color: 'var(--red-t)' } : undefined}>{rs(Math.abs(F.gap))}</span>, note: 'Recurring income minus fixed business costs' }]} />{F.business.total > 0 && F.gap < 0 && <p className="sub" style={{ marginTop: 14 }}>Before you pay yourself, one-off work has to bring in {rs(-F.gap)} every month to cover the business.</p>}</Card>
    <div className="grid g2">{list('business')}{list('personal')}</div><p className="sub">These are plans. An amount counts as spent only when you press Paid.</p></div>;
}

type Line = { name: string; amount: string; ledger: string; day: string; category_id: string | null };
/** Add one or many at once. Paste a list such as "Office rent: 15k" into the first name box and it splits into rows. */
export function FixedSheet({ preset, close }: { preset?: any; close: () => void }) {
  const D = useData(), today = T(), blank = (o: Partial<Line> = {}): Line => ({ name: '', amount: '', ledger: preset?.ledger ?? 'business', day: '1', category_id: null, ...o });
  const [L, setL] = useState<Line[]>([blank({ name: preset?.name ?? '', amount: preset?.amount ?? '', category_id: preset?.category_id || null })]), [err, setErr] = useState<Record<string, string>>({});
  const set = (i: number, p: Partial<Line>) => { setErr({}); setL(L.map((l, k) => (k === i ? { ...l, ...p, ...(p.ledger && p.ledger !== l.ledger ? { category_id: null } : {}) } : l))); }, amt = (s: string) => amountOf(s) ?? toPaise(s), cat = (l: Line) => l.category_id ?? categoryFor(D, l.name, l.ledger);
  const split = (i: number, text: string) => { const xs = text.split(/\r?\n/).map(lineOf).filter((x): x is { name: string; amount: string } => !!x); if (xs.length < 2 && !xs[0]?.amount) return false; setErr({}); setL([...L.slice(0, i), ...xs.map((x) => blank({ ...x, ledger: L[i].ledger, day: L[i].day })), ...L.slice(i + 1)]); return true; };
  const add = () => { setL([...L, blank({ ledger: L.at(-1)?.ledger, day: L.at(-1)?.day })]); setTimeout(() => document.getElementById(`fx-n-${L.length}`)?.focus(), 0); };
  const rows = L.map((l, i) => ({ l, i })).filter(({ l }) => l.name.trim() || l.amount.trim()), total = rows.reduce((n, { l }) => n + (amt(l.amount) ?? 0), 0);
  const save = async () => {
    const e: Record<string, string> = {}, seen = new Set(live(D.payables).filter((p) => p.repeats === 'monthly').map((p) => p.ledger + p.name.trim().toLowerCase())); if (!rows.length) e.n0 = 'What is it for?';
    for (const { l, i } of rows) { const k = l.ledger + l.name.trim().toLowerCase(), d = Number(l.day); if (!l.name.trim()) e['n' + i] = 'What is it for?'; else if (seen.has(k)) e['n' + i] = 'Already in your list'; seen.add(k); if (!((amt(l.amount) ?? 0) > 0)) e['a' + i] = 'Such as 15k or 2,500'; if (!(Number.isInteger(d) && d >= 1 && d <= 31)) e['d' + i] = '1 to 31'; }
    if (Object.keys(e).length) return setErr(e);
    let n = 0; try { for (const { l } of rows) { const c = cat(l); await create('payables', { name: l.name.trim(), ledger: l.ledger, amount: amt(l.amount), repeats: 'monthly', day: Number(l.day), due_date: firstDue(Number(l.day), today), category_id: c, is_subscription: ['Software', 'Hosting', 'Subscriptions'].includes(nameOf(D.categories, c)) }); n++; } } catch (x) { if (n) setL(rows.slice(n).map(({ l }) => l)); throw x; }
    close(); toast(n === 1 ? 'Fixed cost added' : `${n} fixed costs added`);
  };
  return <Modal big title="Fixed monthly expenses" onClose={close} foot={<><span className="sub" style={{ marginRight: 'auto' }}>{total ? `${rs(total)} a month` : ''}</span><Btn onClick={close}>Cancel</Btn><Go k="pri" on={save}>{rows.length > 1 ? `Save ${rows.length}` : 'Save'}</Go></>}>
    <form className="stack" onSubmit={(e) => { e.preventDefault(); save().catch(fail); }}><p className="sub">Money that goes out every month. Paste a list, one per line, such as “Office rent: 15k”.</p>
      {L.map((l, i) => <div key={i} className="fixrow" role="group" aria-label={l.name || `Cost ${i + 1}`}>
        <div className="fld n"><label htmlFor={`fx-n-${i}`}>What</label><input id={`fx-n-${i}`} data-first={i ? undefined : true} value={l.name} autoComplete="off" placeholder="Office rent" aria-invalid={!!err['n' + i]} onPaste={(e) => { if (split(i, e.clipboardData.getData('text'))) e.preventDefault(); }} onChange={(e) => set(i, { name: e.target.value })} />{err['n' + i] && <span className="err" role="alert">{err['n' + i]}</span>}</div>
        <div className="fld"><label htmlFor={`fx-a-${i}`}>A month</label><div className="moneyin"><input id={`fx-a-${i}`} value={l.amount} autoComplete="off" placeholder="15k" aria-invalid={!!err['a' + i]} onChange={(e) => set(i, { amount: e.target.value })} /></div>{err['a' + i] ? <span className="err" role="alert">{err['a' + i]}</span> : /[a-z]/i.test(l.amount) && amt(l.amount) ? <span className="hint">{rs(amt(l.amount)!)}</span> : null}</div>
        <div className="fld"><label htmlFor={`fx-l-${i}`}>Paid by</label><select id={`fx-l-${i}`} value={l.ledger} onChange={(e) => set(i, { ledger: e.target.value })}><option value="business">Asterisks.Inc</option><option value="personal">Me</option></select></div>
        <div className="fld c"><label htmlFor={`fx-c-${i}`}>Category</label><select id={`fx-c-${i}`} value={cat(l) ?? ''} onChange={(e) => set(i, { category_id: e.target.value || null })}>{live(D.categories).filter((c) => c.ledger === l.ledger && c.flow === 'expense').sort((a, b) => a.sort - b.sort).map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}</select></div>
        <div className="fld d"><label htmlFor={`fx-d-${i}`}>Day due</label><input id={`fx-d-${i}`} inputMode="numeric" value={l.day} aria-invalid={!!err['d' + i]} onChange={(e) => set(i, { day: e.target.value })} />{err['d' + i] && <span className="err" role="alert">{err['d' + i]}</span>}</div>
        <Ib label={`Remove ${l.name || 'this row'}`} icon={X} disabled={L.length === 1} onClick={() => { setErr({}); setL(L.filter((_, k) => k !== i)); }} /></div>)}
      <div><Btn k="sm" icon={Plus} onClick={add}>Add another</Btn></div><button type="submit" hidden /></form></Modal>;
}
