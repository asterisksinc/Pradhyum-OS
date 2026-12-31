import { useState } from 'react';
import { Plus } from 'lucide-react';
import { daily } from '../../lib/daily';
import { rs, rsShort, fShort, toPaise, WD, weekday } from '../../lib/time';
import { create, today as T, toast, update, useData } from '../store';
import { addExpense } from '../actions';
import { Bar, Btn, Card, Go, Modal } from '../kit';
import { Columns } from '../charts';
/** What is left today, the last two weeks against the limit, and how long you have held it. */
export function DailyCard({ narrow }: { narrow?: boolean }) {
  const D = useData(), today = T(), d = daily(D, today), [edit, setEdit] = useState(false);
  if (!d) return <><Card pad title="Daily limit" right={<Btn k="sm" onClick={() => setEdit(true)}>Set a daily limit</Btn>}><p className="sub">Pick the most you want to spend on yourself in a day. The app stops you before you record anything that goes over it.</p></Card>{edit && <Edit close={() => setEdit(false)} />}</>;
  const over = d.left < 0, c = over ? 'var(--red)' : d.pct >= 0.8 ? 'var(--yellow)' : 'var(--green)';
  return <><Card pad title="Daily limit" right={<Btn k="sm" onClick={() => setEdit(true)}>Change</Btn>}><div className={narrow ? 'stack' : 'grid split'} style={narrow ? undefined : { gap: 34, alignItems: 'center' }}><div style={{ order: narrow ? 1 : 0 }}><Columns label="Your spending on each of the last 14 days" h={narrow ? 120 : 130} unit={100} show={rs} axis={rsShort} every={narrow ? 6 : 1} target={{ v: d.limit, label: '' }} data={d.days.map((x) => ({ key: x.day, label: x.day === today ? 'Today' : narrow ? String(+x.day.slice(8)) : WD[weekday(x.day)], name: `${WD[weekday(x.day)]} ${fShort(x.day)}`, value: x.v, color: x.over ? 'var(--red)' : x.judged ? 'var(--accent)' : 'var(--dot)' }))} /></div>
    <div><p style={{ fontSize: 38, fontWeight: 300, letterSpacing: '-.028em', lineHeight: 1.1, color: over ? 'var(--red-t)' : undefined }}>{rs(Math.abs(d.left))}</p><p className="sub">{over ? `over today’s ${rs(d.limit)}` : `left of ${rs(d.limit)} today`}</p><div style={{ margin: '12px 0' }}><Bar v={d.pct} c={c} label="Daily limit used" /></div><p className="sub" style={{ marginBottom: 12 }}>{over ? 'Nothing more today. Tomorrow starts fresh.' : `${d.run} day${d.run === 1 ? '' : 's'} in a row inside your limit.`}{d.over.length > 0 && ` Over on ${d.over.length} day${d.over.length === 1 ? '' : 's'} since ${fShort(d.since)}.`} Fixed costs such as your EMI are not counted.</p><Btn k="sm" icon={Plus} onClick={() => addExpense()}>Add expense</Btn></div></div></Card>{edit && <Edit close={() => setEdit(false)} />}</>;
}
function Edit({ close }: { close: () => void }) {
  const D = useData(), b = daily(D, T())?.b, [v, set] = useState(b ? String(b.amount / 100) : '1000'), n = toPaise(v), bad = !n || n < 100;
  const save = async () => { if (bad) return; if (b) await update('budgets', b.id, { amount: n }); else await create('budgets', { ledger: 'personal', period: 'day', category_id: null, amount: n }); close(); toast(`Daily limit set to ${rs(n)}`); };
  return <Modal title="Daily limit" onClose={close} foot={<><Btn onClick={close}>Cancel</Btn><Go k="pri" disabled={bad} on={save}>Save limit</Go></>}><form onSubmit={(e) => { e.preventDefault(); save(); }}><div className="fld"><label htmlFor="dl-a">Most you want to spend in a day</label><div className="moneyin"><input id="dl-a" data-first inputMode="decimal" value={v} aria-invalid={bad} onChange={(e) => set(e.target.value)} /></div><span className="hint">{bad ? 'Enter an amount such as 1,000' : `About ${rs(n! * 30)} a month, before fixed costs.`}</span></div><button type="submit" hidden /></form></Modal>;
}
