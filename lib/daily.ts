/** The daily spending limit. Fixed monthly costs such as an EMI are planned, so they are left out; everything else counts on the day it was paid. */
import type { Data, Row } from '../schema/entities';
import { live } from './engine';
import { addDays, dayOf, diffDays, range } from './time';

export const dayLimit = (D: Data, ledger = 'personal') => live(D.budgets).find((b) => b.ledger === ledger && b.period === 'day' && !b.category_id) as Row | undefined;
export const daySpent = (D: Data, day: string, ledger = 'personal') => live(D.transactions).reduce((n, t) => n + (t.type === 'expense' && t.ledger === ledger && t.date === day && !t.fixed ? t.amount : 0), 0);
export function daily(D: Data, today: string) {
  const b = dayLimit(D); if (!b) return null; const since = b.created_at ? dayOf(b.created_at) : today, spent = daySpent(D, today), limit = b.amount as number, inside = (d: string) => daySpent(D, d) <= limit;
  // Days before the limit existed are never judged. Today counts only as long as it holds.
  let run = 0; for (let d = today; d >= since && inside(d); d = addDays(d, -1)) run++;
  const kept = range(since, diffDays(since, today) + 1), over = kept.filter((d) => !inside(d));
  return { b, limit, spent, left: limit - spent, pct: spent / limit, run, since, over, days: range(addDays(today, -13), 14).map((day) => { const v = daySpent(D, day); return { day, v, judged: day >= since, over: day >= since && v > limit }; }) };
}
