/** Where the money went in a month, and what is left in hand. Only real expenses count: moving money between your own accounts and paying yourself are never spending. */
import type { Data, Row } from '../schema/entities';
import { balance, lastCheck, live } from './engine';
import { addMonths, monthOf } from './time';
const sum = (r: Row[]) => r.reduce((n, t) => n + t.amount, 0);
export const isCash = (D: Data, t: Row) => { const a = live(D.accounts).find((x) => x.id === t.account_id); return a ? a.kind === 'cash' : t.method === 'Cash'; };
export function spend(D: Data, month: string) {
  const all = live(D.transactions).filter((t) => t.type === 'expense'), at = (m: string, l?: string) => all.filter((t) => monthOf(t.date) === m && (!l || t.ledger === l)), last = monthOf(addMonths(month + '-01', -1));
  const book = (l: string) => { const rows = at(month, l), by = new Map<string, number>(); rows.forEach((t) => by.set(t.category_id ?? '', (by.get(t.category_id ?? '') ?? 0) + t.amount)); return { rows, total: sum(rows), last: sum(at(last, l)), cats: [...by].map(([id, amount]) => ({ id, name: live(D.categories).find((c) => c.id === id)?.name ?? 'No category', amount })).sort((a, b) => b.amount - a.amount) }; };
  const personal = book('personal'), business = book('business'), rows = [...personal.rows, ...business.rows], cash = sum(rows.filter((t) => isCash(D, t))), none = rows.filter((t) => !t.account_id && t.method !== 'Cash');
  return { rows, total: personal.total + business.total, last: personal.last + business.last, personal, business, cash, loose: sum(none), account: personal.total + business.total - cash - sum(none) };
}
/** A balance with its working: the figure you last gave, what came in and what went out since. */
export function trail(D: Data, a: Row) {
  const c = lastCheck(D, a), bal = balance(D, a), base = (c ? c.amount : a.opening_balance) || 0, on = c ? c.date : a.opening_date;
  const since = live(D.transactions).filter((t) => t.account_id === a.id && t.type !== 'income' && (c ? t.date > c.date || (t.date === c.date && t.created_at! > c.created_at!) : t.date >= a.opening_date)), out = sum(since);
  return { a, bal, base, on, out, in: bal - base + out, known: !!c || !!a.opening_balance };
}
/** What he is carrying: his own bank and cash first, then the company's. */
export function carrying(D: Data) {
  const t = live(D.accounts).map((a) => trail(D, a)), pick = (l: string, k: string) => t.filter((x) => x.a.ledger === l && x.a.kind === k), n = (x: { bal: number }[]) => x.reduce((s, y) => s + y.bal, 0);
  const bank = pick('personal', 'bank'), cash = pick('personal', 'cash');
  return { bank, cash, bankTotal: n(bank), cashTotal: n(cash), mine: n(bank) + n(cash), business: n(pick('business', 'bank')) + n(pick('business', 'cash')), others: t.filter((x) => !bank.includes(x) && !cash.includes(x)), known: bank.some((x) => x.known) };
}
