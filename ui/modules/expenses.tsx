import { Plus } from 'lucide-react';
import { carrying, spend, type trail } from '../../lib/spend';
import { daily } from '../../lib/daily';
import { upcoming } from '../../lib/engine';
import { addDays, addMonths, fMonth, fShort, monthOf, rel, rs } from '../../lib/time';
import { go, sheet, today as T, useData } from '../store';
import { addExpense, payNow } from '../actions';
import { Bar, Btn, Card, Chip, Empty } from '../kit';

const Big = ({ v, bad }: { v: string; bad?: boolean }) => <p className="num" style={{ fontSize: 38, fontWeight: 300, letterSpacing: '-.028em', lineHeight: 1.1, color: bad ? 'var(--red-t)' : undefined }}>{v}</p>;
const working = (x: ReturnType<typeof trail>) => `${rs(x.base)} on ${fShort(x.on)}${x.in ? `, plus ${rs(x.in)} in` : ''}${x.out ? `, minus ${rs(x.out)} out` : ''}${!x.in && !x.out ? ', nothing recorded since' : ''}`;

/** What is left in the bank after everything recorded, with the sum written out. */
export function BalanceCard() {
  const c = carrying(useData()), one = c.bank.length === 1 ? c.bank[0] : null;
  return <Card pad title={one ? one.a.name : 'Your bank accounts'} right={<Btn k="sm" onClick={() => sheet('bank')}>Bank check</Btn>}>
    {!c.bank.length ? <Empty title="No personal bank account" action={<Btn onClick={() => go('money-accounts')}>Open accounts</Btn>} /> : <><Big v={rs(c.bankTotal)} bad={c.bankTotal < 0} /><p className="sub">{one ? working(one) : 'Left across your bank accounts'}</p>
      <ul className="bal">{!one && c.bank.map((x) => <li key={x.a.id}><span>{x.a.name}</span><b className="num">{rs(x.bal)}</b></li>)}{c.cash.map((x) => <li key={x.a.id}><span>{x.a.name} in hand</span><b className="num" style={{ color: x.bal < 0 ? 'var(--red-t)' : undefined }}>{rs(x.bal)}</b></li>)}{c.others.map((x) => <li key={x.a.id}><span>{x.a.name}</span><b className="num" style={{ color: x.bal < 0 ? 'var(--red-t)' : undefined }}>{rs(x.bal)}</b></li>)}</ul>
      {c.cash.some((x) => x.bal < 0) && <p className="sub" style={{ marginTop: 8 }}>You have paid more in cash than you recorded taking out. Use Bank check to enter the cash you have now.</p>}
      {!c.known && <p className="sub" style={{ marginTop: 8 }}>Enter your real balance once with Bank check and this stays right as you log expenses.</p>}</>}</Card>;
}

/** The month in one number, then whose money it was. */
export function MonthCard({ m }: { m: string }) {
  const D = useData(), s = spend(D, m), day = m + '-01', top = Math.max(1, s.total);
  return <Card pad title={`Spent in ${fMonth(day)}`} right={<Btn k="sm" onClick={() => go('money-expenses')}>See expenses</Btn>}><Big v={rs(s.total)} /><p className="sub">{s.last ? `${rs(s.last)} in the whole of ${fMonth(addMonths(day, -1)).split(' ')[0]}` : s.total ? 'Everything you and the company paid' : 'Nothing recorded yet this month'}</p>
    <div className="stack" style={{ marginTop: 16, gap: 12 }}>{([['Personal', s.personal.total, 'var(--accent)'], ['Asterisks.Inc', s.business.total, 'var(--violet)']] as const).map(([l, v, c]) => <div key={l}><div className="row" style={{ marginBottom: 6 }}><span>{l}</span><span className="sp num">{rs(v)}</span></div><Bar v={v / top} c={c} label={`${l} share of spending`} /></div>)}</div></Card>;
}

/** Bills from both books, soonest first. */
export function DueNext({ days = 14 }: { days?: number }) {
  const D = useData(), today = T(), rows = upcoming(D, today, days);
  return <Card title="Due next" right={<Btn k="sm" onClick={() => go('money-bills')}>All bills</Btn>}>{rows.length ? <ul className="list">{rows.slice(0, 5).map((x) => <li key={x.id}><div className="bd"><span className="tt">{x.name}</span><div className="mt"><span style={x.due_date < today ? { color: 'var(--red-t)' } : undefined}>{x.due_date < today ? 'Was due ' : ''}{rel(x.due_date, today)}</span><Chip>{x.ledger === 'business' ? 'Asterisks.Inc' : 'Personal'}</Chip></div></div><b className="num" style={{ fontWeight: 400 }}>{rs(x.amount)}</b><Btn k="sm" aria-label={`Mark ${x.name} as paid`} onClick={() => payNow(x)}>Paid</Btn></li>)}</ul> : <Empty title={`Nothing due in the next ${days} days`} />}</Card>;
}

/** Personal and company spending side by side. The list itself is rendered below by the ledger. */
export function ExpenseSummary({ m }: { m: string }) {
  const D = useData(), today = T(), s = spend(D, m), day = m + '-01', now = m === monthOf(today), end = addDays(addMonths(day, 1), -1), left = now ? upcoming(D, today, 31).filter((p) => p.due_date <= end).reduce((n, p) => n + p.amount, 0) : 0;
  const book = (name: string, b: typeof s.personal, ledger: string) => <Card title={`${name}: ${rs(b.total)}`} right={<Btn k="sm" icon={Plus} aria-label={`Add ${name} expense`} onClick={() => addExpense({ ledger })}>Add</Btn>}>{b.cats.length ? <ul className="list">{b.cats.slice(0, 6).map((c) => <li key={c.id || 'none'}><div className="bd"><div className="row" style={{ marginBottom: 6 }}><span>{c.name}</span><span className="sp num">{rs(c.amount)} <span className="dim">{Math.round((c.amount / b.total) * 100)}%</span></span></div><Bar v={c.amount / b.total} c={ledger === 'business' ? 'var(--violet)' : 'var(--accent)'} label={c.name} /></div></li>)}</ul> : <p className="sub" style={{ padding: '0 20px 18px' }}>Nothing spent in {fMonth(day)}.{b.last > 0 && ` The month before was ${rs(b.last)}.`}</p>}</Card>;
  return <><Card pad><div className="grid split" style={{ gap: 34, alignItems: 'center' }}><div><p className="sub">Total spent in {fMonth(day)}</p><Big v={rs(s.total)} /><p className="sub">{s.last > 0 ? `${rs(s.last)} in the whole month before.` : ''}{left > 0 ? ` ${rs(left)} of bills still to pay this month.` : ''}</p></div>
    <dl className="mac big" style={{ margin: 0 }}><div><dt>From account</dt><dd className="num">{rs(s.account)}</dd></div><div><dt>In cash</dt><dd className="num">{rs(s.cash)}</dd></div><div><dt>Payments</dt><dd className="num">{s.rows.length}</dd></div></dl></div>{s.loose > 0 && <p className="sub" style={{ marginTop: 12 }}>{rs(s.loose)} has no account on it, so it is not taken off any balance. Open the expense and pick one.</p>}</Card>
    <div className="grid g2">{book('Personal', s.personal, 'personal')}{book('Asterisks.Inc', s.business, 'business')}</div><p className="sub">A bill you mark as Paid is counted here. Moving money between your own accounts and paying yourself are not expenses, so they are left out.</p></>;
}

/** The line on the Command Centre that keeps the balance in sight. */
export function CarryStrip() {
  const D = useData(), today = T(), c = carrying(D), s = spend(D, monthOf(today)), d = daily(D, today), due = upcoming(D, today, 7).reduce((n, p) => n + p.amount, 0);
  const cells: [string, string, string, string, boolean?][] = [
    ['In your bank', c.known || c.bankTotal ? rs(c.bankTotal) : 'Not entered', c.known || c.bankTotal ? 'after every expense recorded' : 'tap to enter it', c.known || c.bankTotal ? 'money' : 'sheet:bank', c.bankTotal < 0],
    ['Cash in hand', rs(c.cashTotal), c.cashTotal < 0 ? 'enter what you have' : 'in your wallet', c.cashTotal < 0 ? 'sheet:bank' : 'money', c.cashTotal < 0],
    ['Spent this month', rs(s.total), `you ${rs(s.personal.total)}, company ${rs(s.business.total)}`, 'money-expenses'],
    ['Bills in 7 days', rs(due), d ? `${d.left >= 0 ? `${rs(d.left)} left to spend today` : `${rs(-d.left)} over today`}` : 'both books', 'money-bills', !!d && d.left < 0]];
  return <section className="card carry" aria-label="What you are carrying">{cells.map(([l, v, n, to, bad]) => <button key={l} type="button" onClick={() => (to.startsWith('sheet:') ? sheet(to.slice(6)) : go(to))}><span>{l}</span><b className="num" style={bad && !l.startsWith('Bills') ? { color: 'var(--red-t)' } : undefined}>{v}</b><small style={bad && l.startsWith('Bills') ? { color: 'var(--red-t)' } : undefined}>{n}</small></button>)}</section>;
}
