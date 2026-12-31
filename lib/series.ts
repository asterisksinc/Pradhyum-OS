/** Numbers for the interactive report: one value a day for each measure, grouped by day, week or month. Every value is added up from records. */
import { emptyData, type Data, type Row } from '../schema/entities';
import { by, firstDay, live, minutesByDay, protein, settings, sleepSummary, workLabel } from './engine';
import { addDays, addMonths, clock, daysInMonth, diffDays, dur, fMon, fMonth, fShort, hrs, monthOf, range, rs, rsShort, WD, weekday, weekStart } from './time';

export type Span = 'month' | 'quarter' | 'half';
export interface Metric { key: string; label: string; area: string; kind: 'bar' | 'line'; agg: 'sum' | 'mean' | 'last'; way: 'up' | 'down' | 'none'; unit: number; show: (n: number) => string; axis: (n: number) => string; go: string }
const num = (n: number) => (Math.round(n * 10) / 10).toLocaleString('en-IN'), M = (key: string, label: string, area: string, go: string, o: Partial<Metric> = {}): Metric => ({ key, label, area, go, kind: 'bar', agg: 'sum', way: 'up', unit: 1, show: num, axis: num, ...o });
const time = { unit: 60, show: (n: number) => dur(n), axis: (n: number) => `${hrs(n)}h` }, cash = { unit: 100, show: rs, axis: rsShort };
export const METRICS: Metric[] = [
  M('hours', 'Hours worked', 'Work', 'time', time), M('tasks', 'Tasks finished', 'Work', 'tasks'), M('outreach', 'Outreach sent', 'Sales', 'sales'),
  M('spent', 'Personal spending', 'Money', 'money', { ...cash, way: 'down' }), M('collected', 'Collected from clients', 'Money', 'money-business', cash), M('costs', 'Business costs', 'Money', 'money-business', { ...cash, way: 'down' }),
  M('sleep', 'Sleep', 'Sleep', 'sleep', { ...time, agg: 'mean' }), M('train', 'Time training', 'Body', 'fitness', time), M('protein', 'Protein', 'Body', 'nutrition', { agg: 'mean', show: (n) => `${Math.round(n)} g`, axis: (n) => `${Math.round(n)} g` }), M('water', 'Water', 'Body', 'nutrition', { agg: 'mean', unit: 1000, show: (n) => `${num(n / 1000)} L`, axis: (n) => `${num(n / 1000)} L` }), M('weight', 'Weight', 'Body', 'fitness', { kind: 'line', agg: 'last', way: 'none', show: (n) => `${num(n)} kg`, axis: num }),
  M('pages', 'Pages read', 'Mind', 'reading'), M('posts', 'Posts published', 'Content', 'content'), M('followers', 'Followers', 'Content', 'content', { kind: 'line', agg: 'last' }),
];
export const metricOf = (k: string) => METRICS.find((m) => m.key === k) ?? METRICS[0];
/** Report rows that open a chart when you click them. */
export const FROM_REPORT: Record<string, string> = { hours: 'hours', done: 'tasks', outreach: 'outreach', spent: 'spent', cash: 'collected', sleep: 'sleep', train: 'train', runs: 'train', sessions: 'train', weight: 'weight', water: 'water', pages: 'pages', posts: 'posts', followers: 'followers' };

/** One value for each day. Null means nothing is known; zero means the day was tracked and nothing happened. */
export function daily(D: Data, key: string, now = Date.now()): (day: string) => number | null {
  const S = settings(D), m = new Map<string, number>(), add = (d: string | null | undefined, n: number) => { if (d) m.set(d, (m.get(d) ?? 0) + n); }, exact = () => (d: string) => m.get(d) ?? null;
  switch (key) {
    case 'hours': minutesByDay(D, now).forEach((v, d) => m.set(d, v)); break;
    case 'tasks': live(D.tasks).forEach((t) => t.status === 'done' && add(t.completed_on, 1)); break;
    case 'outreach': live(D.sales_activities).forEach((a) => ['Outreach sent', 'Email sent'].includes(a.kind) && add(a.date, a.qty ?? 1)); break;
    case 'spent': live(D.transactions).forEach((t) => t.type === 'expense' && t.ledger === 'personal' && add(t.date, t.amount)); break;
    case 'costs': live(D.transactions).forEach((t) => t.type === 'expense' && t.ledger === 'business' && add(t.date, t.amount)); break;
    case 'collected': live(D.transactions).forEach((t) => t.type === 'income' && t.ledger === 'business' && add(t.date, t.amount)); break;
    case 'train': live(D.workouts).forEach((w) => add(w.date, w.minutes ?? 0)); break;
    case 'pages': live(D.reading_sessions).forEach((r) => add(r.date, r.pages ?? 0)); break;
    case 'posts': live(D.content_items).forEach((c) => c.stage === 'Published' && add(c.published_on, 1)); break;
    case 'sleep': sleepSummary(D, '9999-12-31', S).nights.forEach((n) => m.set(n.date, n.min)); return exact();
    case 'protein': new Set(live(D.meals).filter((x) => typeof x.protein_g === 'number').map((x) => x.date as string)).forEach((d) => m.set(d, protein(D, d, S).g)); return exact();
    case 'water': live(D.water_logs).forEach((w) => add(w.date, w.ml)); return exact();
    case 'weight': [...live(D.body_metrics)].sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((b) => b.weight_kg && m.set(b.date, b.weight_kg)); return exact();
    case 'followers': [...live(D.ig_stats)].filter((r) => r.handle === S.ig_handle).sort((a, b) => (a.date < b.date ? -1 : 1)).forEach((r) => typeof r.followers === 'number' && m.set(r.date, r.followers)); return exact();
  }
  const first = [firstDay(D), ...m.keys()].filter(Boolean).sort()[0]; return (d) => m.get(d) ?? (first && d >= first ? 0 : null);
}
export const known = (D: Data, key: string, now?: number) => { const f = daily(D, key, now), t: Record<string, string[]> = { hours: ['work_sessions'], tasks: ['tasks'], outreach: ['sales_activities'], spent: ['transactions'], costs: ['transactions'], collected: ['transactions'], train: ['workouts'], pages: ['reading_sessions'], posts: ['content_items'], sleep: ['sleep_logs'], protein: ['meals'], water: ['water_logs'], weight: ['body_metrics'], followers: ['ig_stats'] }; return t[key].some((x) => live(D[x]).some((r) => (f(r.date ?? r.completed_on ?? r.published_on ?? '') ?? 0) > 0)); };

export interface Bucket { from: string; to: string; label: string; name: string; value: number | null; was: number | null; wasName: string; ahead: boolean }
const roll = (m: Metric, v: (number | null)[]) => { const x = v.filter((n): n is number => n !== null); return !x.length ? null : m.agg === 'last' ? x.at(-1)! : m.agg === 'mean' ? x.reduce((a, b) => a + b, 0) / x.length : x.reduce((a, b) => a + b, 0); };
/** The bars of the chart, each with the matching stretch from the period before. */
export function buckets(D: Data, key: string, span: Span, month: string, today: string, now?: number): Bucket[] {
  const m = metricOf(key), f = daily(D, key, now), a = month + '-01', end = [addDays(a, daysInMonth(a) - 1), today].sort()[0], sumUp = (from: string, to: string) => (from > today ? null : roll(m, range(from, diffDays(from, to < today ? to : today) + 1).map(f)));
  const make = (from: string, to: string, pf: string, pt: string, label: string, name: string, wasName: string): Bucket => ({ from, to, label, name, value: sumUp(from, to), was: pf > pt ? null : sumUp(pf, pt), wasName, ahead: from > today });
  if (span === 'month') { const p = addMonths(a, -1), pn = daysInMonth(p); return range(a, daysInMonth(a)).map((d, i) => make(d, d, i < pn ? addDays(p, i) : '9', i < pn ? addDays(p, i) : '0', String(i + 1), `${WD[weekday(d)]} ${fShort(d)}`, i < pn ? fShort(addDays(p, i)) : '')); }
  if (span === 'quarter') { const last = weekStart(end); return Array.from({ length: 13 }, (_, i) => { const w = addDays(last, (i - 12) * 7), q = addDays(w, -91); return make(w, addDays(w, 6), q, addDays(q, 6), fShort(w), `Week of ${fShort(w)}`, `week of ${fShort(q)}`); }); }
  return Array.from({ length: 6 }, (_, i) => { const x = addMonths(a, i - 5), q = addMonths(x, -6); return make(x, addDays(x, daysInMonth(x) - 1), q, addDays(q, daysInMonth(q) - 1), fMon(x), fMonth(x), fMonth(q)); });
}
export interface Reading { total: number | null; was: number | null; change: number | null; best: Bucket | null; n: number }
export function readingOf(key: string, b: Bucket[]): Reading {
  const m = metricOf(key), past = b.filter((x) => !x.ahead), v = past.filter((x) => x.value !== null), both = past.filter((x) => x.value !== null && x.was !== null), t = roll(m, v.map((x) => x.value)), now = roll(m, both.map((x) => x.value)), was = roll(m, both.map((x) => x.was));
  const nz = v.filter((x) => x.value! > 0), best = m.kind === 'line' || !nz.length ? null : nz.reduce((a, x) => (x.value! > a.value! ? x : a)); return { total: t, was, change: both.length >= 3 && was && now !== null ? (now - was) / Math.abs(was) : null, best, n: v.length };
}
/** The usual figure for each day of the week, over the days shown. */
export function byWeekday(D: Data, key: string, from: string, to: string, today: string, now?: number) { const f = daily(D, key, now), end = to < today ? to : today, days = from > end ? [] : range(from, diffDays(from, end) + 1); return WD.map((label, i) => { const v = days.filter((d) => weekday(d) === i).map(f).filter((x): x is number => x !== null); return { label, value: v.length ? v.reduce((a, b) => a + b, 0) / v.length : null, n: v.length }; }); }

/** What happened on one day, in plain lines that open the right page. */
export function dayStory(D: Data, day: string, now?: number): { area: string; text: string; go: string }[] {
  const L: { area: string; text: string; go: string }[] = [], on = (t: string, k = 'date') => live(D[t]).filter((r) => r[k] === day), put = (area: string, text: string, go: string) => L.push({ area, text, go }), list = (x: string[], n = 3) => x.slice(0, n).join(', ') + (x.length > n ? ` and ${x.length - n} more` : '');
  const min = daily(D, 'hours', now)(day) ?? 0; if (min > 0) put('Work', `${dur(min)} on ${list([...new Set(on('work_sessions').map((s) => workLabel(D, s)))].filter(Boolean) as string[]) || 'work'}`, 'time');
  const done = live(D.tasks).filter((t) => t.status === 'done' && t.completed_on === day); if (done.length) put('Work', `Finished ${list(done.map((t) => t.title))}`, 'tasks');
  const sales = on('sales_activities'); if (sales.length) { const k = new Map<string, number>(); sales.forEach((a) => k.set(a.kind, (k.get(a.kind) ?? 0) + (a.qty ?? 1))); put('Sales', list([...k].map(([n, q]) => `${q} × ${n.toLowerCase()}`)), 'sales'); }
  const tx = on('transactions'), me = tx.filter((t) => t.type === 'expense' && t.ledger === 'personal').sort((a, b) => b.amount - a.amount), biz = tx.filter((t) => t.type === 'expense' && t.ledger === 'business'), inn = tx.filter((t) => t.type === 'income'), s = (x: Row[]) => x.reduce((n, t) => n + t.amount, 0), nm = (t: Row) => t.merchant || t.description || by(D.categories, t.category_id)?.name || 'no name';
  if (me.length) put('Money', `Spent ${rs(s(me))}: ${list(me.map((t) => `${nm(t)} ${rs(t.amount)}`))}`, 'money-transactions'); if (biz.length) put('Money', `Business paid ${rs(s(biz))}: ${list(biz.map(nm))}`, 'money-transactions'); if (inn.length) put('Money', `Received ${rs(s(inn))}: ${list(inn.map(nm))}`, 'money-transactions');
  const w = on('workouts'); if (w.length) put('Body', list(w.map((x) => `${x.type}${x.minutes ? `, ${dur(x.minutes)}` : ''}`)), 'fitness');
  const night = live(D.sleep_logs).filter((x) => x.date === day && x.woke_at); if (night.length) put('Sleep', `Slept ${dur(daily(D, 'sleep')(day) ?? 0)}, in bed at ${clock(night[0].bed_at)}`, 'sleep');
  const pr = daily(D, 'protein')(day), wt = daily(D, 'water')(day); if (pr !== null || wt !== null) put('Body', [pr !== null ? `${Math.round(pr)} g of protein` : '', wt !== null ? `${num(wt / 1000)} L of water` : ''].filter(Boolean).join(', '), 'nutrition');
  const pages = daily(D, 'pages')(day) ?? 0; if (pages > 0) put('Mind', `Read ${pages} pages`, 'reading'); if (on('journal_entries').length) put('Mind', 'Wrote in the journal', 'journal');
  const posts = live(D.content_items).filter((c) => c.stage === 'Published' && c.published_on === day); if (posts.length) put('Content', `Posted ${list(posts.map((c) => c.title))}`, 'content'); return L;
}

/** Spending added up through the month, against the limit you set. */
export function spendPace(D: Data, month: string, today: string) {
  const a = month + '-01', n = daysInMonth(a), f = daily(D, 'spent'), limit = live(D.budgets).find((b) => b.ledger === 'personal' && !b.category_id && b.period === 'month')?.amount ?? null; let run = 0;
  const days = range(a, n).map((d, i) => { const v = d > today ? null : f(d) ?? 0; if (v !== null) run += v; return { day: d, spent: v, total: v === null ? null : run, even: limit ? Math.round((limit * (i + 1)) / n / 100) * 100 : null }; });
  const rows = live(D.transactions).filter((t) => t.type === 'expense' && t.ledger === 'personal' && monthOf(t.date) === month), m = new Map<string, Row[]>(); rows.forEach((t) => m.set(t.category_id ?? '', [...(m.get(t.category_id ?? '') ?? []), t]));
  return { days, limit, total: run, cats: [...m].map(([id, r]) => ({ id, name: by(D.categories, id)?.name ?? 'No category', amount: r.reduce((x, t) => x + t.amount, 0), rows: r.sort((x, y) => y.amount - x.amount) })).sort((x, y) => y.amount - x.amount) };
}

/** Two measures on the same days. Speaks up only with two weeks of pairs, and never claims a cause. */
export function together(D: Data, xk: string, yk: string, from: string, to: string, now?: number) {
  const fx = daily(D, xk, now), fy = daily(D, yk, now), pts = from > to ? [] : range(from, diffDays(from, to) + 1).map((d) => ({ day: d, x: fx(d), y: fy(d) })).filter((p): p is { day: string; x: number; y: number } => p.x !== null && p.y !== null), n = pts.length, mx = pts.reduce((a, p) => a + p.x, 0) / (n || 1), my = pts.reduce((a, p) => a + p.y, 0) / (n || 1);
  const sxy = pts.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0), sx = pts.reduce((a, p) => a + (p.x - mx) ** 2, 0), sy = pts.reduce((a, p) => a + (p.y - my) ** 2, 0), r = n >= 14 && sx > 0 && sy > 0 ? sxy / Math.sqrt(sx * sy) : null, X = metricOf(xk).label.toLowerCase(), Y = metricOf(yk).label.toLowerCase();
  const say = n < 14 ? `${n} day${n === 1 ? '' : 's'} with both recorded. A pattern needs at least 14.` : r === null ? 'One of these never changes, so there is no pattern to see.' : Math.abs(r) < 0.25 ? `No clear link between ${X} and ${Y} over ${n} days.` : `Over ${n} days, more ${X} tends to come with ${r > 0 ? 'more' : 'less'} ${Y}. The link is ${Math.abs(r) < 0.5 ? 'weak' : Math.abs(r) < 0.75 ? 'fairly strong' : 'strong'}, and it does not prove a cause.`;
  return { pts, n, r, say, slope: r !== null ? { b: sxy / sx, a: my - (sxy / sx) * mx } : null };
}

/** Made-up records so the charts can be tried before there is a month of real ones. Never saved, never mixed with yours, always labelled on screen. */
export function sampleData(today: string): Data {
  const D = emptyData(); let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, id = () => `5a5a5a5a-0000-4000-8000-${String(++c).padStart(12, '0')}`; let c = 0; const add = (t: string, r: any) => { const x = { id: id(), created_at: r.date ? `${r.date}T06:00:00Z` : `${today}T06:00:00Z`, updated_at: `${today}T06:00:00Z`, deleted_at: null, ...r }; (D as any)[t].push(x); return x; };
  const S = settings(D), cats = ['Food', 'Transportation', 'Shopping', 'Entertainment', 'Rent and bills'].map((name) => add('categories', { name, ledger: 'personal', flow: 'expense' })), shop: Record<string, string[]> = { Food: ['Lunch', 'Groceries', 'Dinner out'], Transportation: ['Petrol', 'Auto'], Shopping: ['T-shirt', 'Shoes'], Entertainment: ['Movie', 'Cricket turf'], 'Rent and bills': ['Phone bill', 'Electricity'] }; add('budgets', { ledger: 'personal', period: 'month', amount: 2500000, category_id: null });
  let w = 76.4, fo = 240; const from = addDays(today, -200); for (let i = 0; i <= 200; i++) {
    const d = addDays(from, i), wd = weekday(d), sun = wd === 6, grow = i / 200, slept = Math.round(340 + rnd() * 130 + grow * 30), work = sun ? (rnd() < 0.25 ? 90 : 0) : Math.max(0, Math.round((slept - 300) * 1.5 + 90 + rnd() * 150));
    add('sleep_logs', { date: d, bed_at: `${addDays(d, -1)}T${String(17 + Math.floor(rnd() * 3)).padStart(2, '0')}:30:00Z`, woke_at: null }); const last = D.sleep_logs.at(-1)!; last.woke_at = new Date(+new Date(last.bed_at) + slept * 6e4).toISOString();
    if (work) add('work_sessions', { date: d, started_at: `${d}T04:30:00Z`, ended_at: new Date(+new Date(`${d}T04:30:00Z`) + work * 6e4).toISOString(), kind: 'delivery' }); for (let k = Math.floor(rnd() * (sun ? 1 : 4)); k > 0; k--) add('tasks', { title: ['Sample: homepage layout', 'Sample: client call notes', 'Sample: invoice', 'Sample: reel script'][k % 4], status: 'done', completed_on: d });
    if (!sun && rnd() < 0.45 + grow * 0.35) add('sales_activities', { date: d, kind: 'Outreach sent', qty: 1 + Math.floor(rnd() * 9) }); if (rnd() < 0.8) { const k = cats[Math.floor(rnd() * 4)]; add('transactions', { date: d, type: 'expense', ledger: 'personal', category_id: k.id, merchant: shop[k.name][Math.floor(rnd() * shop[k.name].length)], amount: Math.round((80 + rnd() * rnd() * 2400) / 10) * 1000, purpose: 'needed' }); } if (d.endsWith('-05')) add('transactions', { date: d, type: 'expense', ledger: 'personal', category_id: cats[4].id, merchant: 'Electricity', amount: 180000, purpose: 'needed' });
    if (d.endsWith('-08') || d.endsWith('-21')) add('transactions', { date: d, type: 'income', ledger: 'business', merchant: 'Sample client', amount: 1200000 + Math.floor(rnd() * 4) * 500000 }); if (rnd() < 0.3) add('transactions', { date: d, type: 'expense', ledger: 'business', merchant: 'Sample tool', amount: 50000 + Math.floor(rnd() * 5) * 25000 });
    if (!sun && rnd() < 0.75) add('workouts', { date: d, type: wd % 2 ? 'Run' : 'MMA', minutes: 20 + Math.floor(rnd() * 60) }); add('meals', { date: d, what: 'Sample meals', protein_g: Math.round(65 + grow * 35 + rnd() * 35) }); add('water_logs', { date: d, at: `${d}T09:00:00Z`, ml: Math.round((2000 + rnd() * 2200) / 250) * 250 }); if (rnd() < 0.5) add('reading_sessions', { date: d, pages: 5 + Math.floor(rnd() * 25) }); if (wd % 3 === 1 && rnd() < 0.7) add('content_items', { title: 'Sample reel', stage: 'Published', published_on: d });
    if (wd === 0) { w -= rnd() * 0.35 - 0.05; add('body_metrics', { date: d, weight_kg: Math.round(w * 10) / 10 }); fo += Math.floor(rnd() * 60 * (1 + grow * 3)); add('ig_stats', { date: d, handle: S.ig_handle, followers: fo }); }
  } return D;
}
