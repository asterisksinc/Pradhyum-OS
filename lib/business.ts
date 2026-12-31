/** Clients, projects and the wishlist. Six kinds of money are kept apart: confirmed, possible, signed, collected, owed and proposed. */
import { STEPS as STEPS_, WISH_CAT, type Data, type Row } from '../schema/entities';
import { by, clientOf, invoiceState, isOpen, live, mrrOn, OPEN, personal, position, sessionMinutes, settings, upcoming } from './engine';
import { addDays, addMonths, monthOf } from './time';
const STEPS = STEPS_ as readonly string[], sum = <T,>(a: T[], f: (x: T) => number) => a.reduce((n, x) => n + f(x), 0);

export function projectState(D: Data, p: Row) {
  const inv = new Set(live(D.invoices).filter((i) => i.project_id === p.id).map((i) => i.id)), got = (p.received_before ?? 0) + sum(live(D.transactions).filter((t) => t.type === 'income' && (t.project_id === p.id || inv.has(t.invoice_id))), (t) => t.amount), stages = live(D.stages).filter((s) => s.project_id === p.id).sort((a, b) => STEPS.indexOf(a.before) - STEPS.indexOf(b.before)), at = STEPS.indexOf(p.step);
  const tasks = live(D.tasks).filter((t) => isOpen(t) && t.project_id === p.id), gate = stages.find((s) => s.status !== 'received' && STEPS.indexOf(s.before) <= at + 1) ?? null;
  return { p, client: by(D.clients, p.client_id), got, left: Math.max(0, (p.value ?? 0) - got), stages, at, tasks, gate, blocked: !!gate && STEPS.indexOf(gate.before) <= at };
}
/** Cash first: money you can collect soon, then paid work, then products. */
export const projectList = (D: Data) => live(D.projects).map((p) => projectState(D, p)).sort((a, b) => Number(b.p.status === 'active') - Number(a.p.status === 'active') || a.p.sort - b.p.sort || b.left - a.left);

export interface Scenario { name: 'Conservative' | 'Expected' | 'Ambitious'; rule: string; monthly: number; once: number; close: Row[] }
export function revenue(D: Data, today: string) {
  const open = live(D.leads).filter(OPEN), sure = open.filter((l) => !l.unverified), pr = projectList(D).filter((x) => x.p.value > 0), now = mrrOn(D, today), owed = sum(pr, (x) => x.left), pick = (min: number) => sure.filter((l) => (l.probability ?? 0) >= min && ((l.monthly ?? 0) > 0 || (l.value ?? 0) > 0));
  const S = (name: Scenario['name'], rule: string, close: Row[]): Scenario => ({ name, rule, close, monthly: now + sum(close, (l) => l.monthly ?? 0), once: owed + sum(close, (l) => l.value ?? 0) });
  return { confirmed: now, possible: sum(sure, (l) => l.monthly ?? 0), proposed: sum(sure, (l) => l.value ?? 0), signed: sum(pr, (x) => x.p.value), collected: sum(pr, (x) => x.got), owed, unverified: open.filter((l) => l.unverified), open: [...sure].sort((a, b) => (b.monthly ?? 0) - (a.monthly ?? 0) || (b.value ?? 0) - (a.value ?? 0)),
    scenarios: [S('Conservative', 'Only what is agreed today', []), S('Expected', 'Adds deals you rate 50% or better', pick(50)), S('Ambitious', 'Every open deal closes', pick(0))] };
}
/** The road to a net worth of ₹10 lakh by the end of 2027. A pace, not a forecast. */
export function wealth(D: Data, today: string, target = 100000000, end = '2027-12-31') { const now = position(D).total, checked = live(D.balance_checks).length > 0, months = Math.max(1, (+end.slice(0, 4) - +today.slice(0, 4)) * 12 + +end.slice(5, 7) - +today.slice(5, 7)); return { target, now, checked, months, need: Math.max(0, Math.ceil((target - now) / months / 100) * 100) }; }

/** Affordability uses the bank balance you entered and income you actually drew. Hoped-for money never counts. */
export function wishlist(D: Data, today: string, S = settings(D)) {
  const price = (w: Row) => w.high || w.low || 0, order = (w: Row) => (WISH_CAT as readonly string[]).indexOf(w.category) * 100 + (w.sort ?? 0), rows = live(D.wishes).filter((w) => w.status === 'wanted').sort((a, b) => order(a) - order(b)), pos = position(D), last3 = [1, 2, 3].map((i) => personal(D, monthOf(addMonths(today.slice(0, 8) + '01', -i)))).filter((m) => m.income > 0 || m.expenses > 0), income = last3.length ? sum(last3, (m) => m.income) / last3.length : 0, spend = last3.length ? sum(last3, (m) => m.expenses) / last3.length : 0;
  const bills = sum(upcoming(D, today, 30).filter((x) => x.ledger === 'personal'), (x) => x.amount), buffer = Math.max(spend, live(D.budgets).find((b) => b.ledger === 'personal' && !b.category_id && b.period === 'month')?.amount ?? 0), checked = live(D.balance_checks).some((c) => by(D.accounts, c.account_id)?.ledger === 'personal'), saved = sum(rows, (w) => w.saved ?? 0), free = pos.personalCash - bills - buffer - saved, monthly = Math.round((income * S.wish_pct) / 100);
  let wait = 0; const items = rows.map((w) => { const cost = price(w), left = Math.max(0, cost - (w.saved ?? 0)), ok = checked && buffer > 0 && cost > 0 && left <= Math.max(0, free); wait += left; const n = monthly > 0 && cost ? Math.ceil(wait / monthly) : null; return { w, cost, left, ok, when: ok ? today : n !== null && n < 60 ? addMonths(today, n) : null }; });
  return { items, total: sum(items, (x) => x.cost), saved, left: sum(items, (x) => x.left), unpriced: items.filter((x) => !x.cost).length, free, bills, buffer, monthly, income, checked, bought: live(D.wishes).filter((w) => w.status === 'bought') };
}
export const clientTasks = (D: Data, id: string) => live(D.tasks).filter((t) => isOpen(t) && clientOf(D, t) === id);
export const lateNights = (D: Data, today: string, n = 30) => live(D.night_logs).filter((x) => x.date > addDays(today, -n)).sort((a, b) => (a.date < b.date ? 1 : -1));

/** Everything clients owe: what is left on signed projects, plus unpaid invoices that belong to no project. */
export const owedAll = (D: Data, today: string) => revenue(D, today).owed + sum(live(D.invoices).filter((i) => i.status === 'issued' && !i.project_id), (i) => invoiceState(D, i, today).left);
/** What a project really earns: money received, less costs booked to it, over the hours tracked on it. */
export function earning(D: Data, p: Row, now = Date.now()) { const ps = projectState(D, p), cost = sum(live(D.transactions).filter((t) => t.type === 'expense' && t.project_id === p.id), (t) => t.amount), min = sum(live(D.work_sessions).filter((s) => s.project_id === p.id), (s) => sessionMinutes(s, D, now)); return { got: ps.got, cost, min, kept: ps.got - cost, hour: min >= 60 && ps.got > 0 ? Math.round((ps.got - cost) / (min / 60)) : null, atPrice: min >= 60 && p.value ? Math.round((p.value - cost) / (min / 60)) : null }; }
