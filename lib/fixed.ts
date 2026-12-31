/** Expenses that come every month: rent, tools, team, EMIs. Planned money only: nothing counts as spent until it is marked paid. */
import type { Data, Row } from '../schema/entities';
import { live, mrrOn } from './engine';
import { addDays, addMonths, monthOf } from './time';

/** Reads amounts the way people type them: 15k, 2.5k, 1.2 lakh, ₹7,500. Returns paise. */
export function amountOf(s: string): number | null {
  const m = /^(?:₹|rs\.?|inr)?\s*(\d[\d,]*(?:\.\d+)?)\s*(k|thousand|l|lakh|lakhs|lac)?\s*(?:(?:\/|per|a)\s*month|pm|\/-)?$/i.exec(s.trim()); if (!m) return null;
  const n = Number(m[1].replace(/,/g, '')) * (!m[2] ? 1 : /^(k|t)/i.test(m[2]) ? 1e3 : 1e5), p = Math.round(n * 100); return p > 0 && Number.isSafeInteger(p) ? p : null;
}
/** "Office rent: 15k" becomes a name and an amount. */
export function lineOf(s: string): { name: string; amount: string } | null {
  const t = s.replace(/^[-*•\s]+/, '').trim(); if (!t) return null; const m = /^(.*?)[\s:=,–-]+((?:₹|rs\.?|inr)?\s*\d[\d,.]*\s*(?:k|thousand|l|lakhs?|lac)?(?:\s*(?:\/|per|a)\s*month)?)$/i.exec(t);
  return m && m[1].trim() && amountOf(m[2]) ? { name: m[1].trim(), amount: m[2].trim() } : { name: t, amount: '' };
}
const GUESS: [RegExp, string, string][] = [[/claude|gemini|chatgpt|figma|adobe|software|cursor|canva|notion|github|workspace/i, 'Software', 'Subscriptions'], [/host|domain|vercel|server|aws/i, 'Hosting', 'Subscriptions'], [/team|salary|salaries|employee|staff|intern/i, 'Employee salaries', 'Other'], [/freelanc|contractor/i, 'Freelancer payments', 'Other'], [/rent|electric|internet|wifi|power|maintenance/i, 'Office expenses', 'Rent and bills'], [/\bemi\b|loan|insurance/i, 'Other', 'Rent and bills'], [/gym|mma|coach/i, 'Other', 'Fitness'], [/\bca\b|accountant|legal/i, 'Professional services', 'Other']];
export const categoryFor = (D: Data, name: string, ledger: string) => { const g = GUESS.find(([r]) => r.test(name)), want = g ? g[ledger === 'business' ? 1 : 2] : 'Other'; return live(D.categories).find((c) => c.ledger === ledger && c.flow === 'expense' && c.name === want)?.id ?? null; };

const lastDay = (month: string) => +addDays(addMonths(month + '-01', 1), -1).slice(8);
export const onDay = (month: string, day: number) => `${month}-${String(Math.min(day, lastDay(month))).padStart(2, '0')}`;
/** The first time it falls due: later this month, or next month if the day has gone. */
export const firstDue = (day: number, today: string) => { const d = onDay(monthOf(today), day); return d >= today ? d : onDay(monthOf(addMonths(today.slice(0, 8) + '01', 1)), day); };

export function fixedCosts(D: Data, today: string) {
  const end = addDays(today, 7), rows = live(D.payables).filter((p) => p.repeats === 'monthly').sort((a, b) => (a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : b.amount - a.amount));
  const of = (ledger: string) => { const r = rows.filter((p) => p.ledger === ledger), sum = (x: Row[]) => x.reduce((n, p) => n + p.amount, 0); return { rows: r, total: sum(r), left: sum(r.filter((p) => p.due_date <= end)), late: r.filter((p) => p.due_date < today) }; };
  const business = of('business'), personal = of('personal'), recurring = mrrOn(D, today);
  return { business, personal, total: business.total + personal.total, recurring, gap: recurring - business.total };
}
