import { STEPS } from '../schema/entities';
import { intake, NUTRIENTS, show } from './nutrients';
/**
 * Every number in the app comes from this file. Pure functions over stored records:
 * no guesses, no AI, same result in the browser, on the server and in tests.
 */
import type { Data, Row } from '../schema/entities';
import { addDays, addMonths, dayOf, daysInMonth, diffDays, dur, fShort, hm, hrs, minuteOf, monthOf, range, rel, relIn, rs, toMin, weekday, weekStart, fMonth } from './time';

export const live = (rows: Row[] | undefined) => (rows ?? []).filter((r) => !r.deleted_at);
const sum = <T,>(xs: T[], fn: (x: T) => number) => xs.reduce((a, x) => a + (fn(x) || 0), 0);
export const by = (rows: Row[], id: unknown) => rows.find((r) => r.id === id);

/* ---------- settings ---------- */
export const DEFAULTS = {
  my_foods: {} as Record<string, number>, // protein you typed for a food the list did not know
  owner: 'Pradhyumn', timezone: 'Asia/Kolkata', day_start: '09:00', day_end: '21:00', target_min: 480, min_workday: 120, workdays: [0, 1, 2, 3, 4, 5], work_grace: 1,
  sales_targets: { 'Prospect researched': 5, 'Outreach sent': 5, 'Follow-up': 3 } as Record<string, number>,
  posts_per_week: 3, workouts_per_week: 5, salary: 0, warn: [70, 90, 100], cooling_days: 7, cooling_from: 200000, theme: 'light', portrait: '', becoming: 'Someone the people around me are proud of. Someone others look up to, follow and trust, and whose decisions they respect.', onboarded: false, capacity: 0.8, sales_block: '10:00', workout_time: '18:30', growth_time: '21:30', ig_handle: 'pradhyum.dhondi', niche: 'agency building, design business, MMA, entrepreneurship in India', water_ml: 4000, water_train_ml: 0, glass_ml: 250, protein_g: 0, bedtime: '23:30', bedtime_late: '', wake_time: '07:30', night_lock: true, wish_pct: 10, sleep_min: 480, nudges: 'sometimes', break_every: 50, walk_min: 30, max_day: 600, chime: true, com_start: '', level: 'intermediate',
};
export type Settings = typeof DEFAULTS;
export function settings(D: Data): Settings {
  const s: any = { ...DEFAULTS };
  for (const r of live(D.settings)) if (r.key in s) try { s[r.key] = JSON.parse(r.value); } catch { /* unreadable value: keep the default */ }
  return s;
}

/* ---------- time ---------- */
export const sessionMinutes = (s: Row, D: Data, now = Date.now()) => {
  const end = s.ended_at ? +new Date(s.ended_at) : now, start = +new Date(s.started_at);
  const off = sum(live(D.breaks).filter((b) => b.session_id === s.id), (b) => Math.max(0, Math.min(b.ended_at ? +new Date(b.ended_at) : end, end) - Math.max(+new Date(b.started_at), start)));
  return Math.max(0, (end - start - off) / 60000);
};
export const openSession = (D: Data) => live(D.work_sessions).filter((s) => !s.ended_at).sort((a, b) => (a.started_at < b.started_at ? 1 : -1))[0];
export const openBreak = (D: Data, s?: Row) => s && live(D.breaks).find((b) => b.session_id === s.id && !b.ended_at);
export function minutesByDay(D: Data, now = Date.now()) {
  const m = new Map<string, number>();
  for (const s of live(D.work_sessions)) m.set(s.date, (m.get(s.date) ?? 0) + sessionMinutes(s, D, now));
  return m;
}
export const taskMinutes = (D: Data, id: string, now = Date.now()) => sum(live(D.work_sessions).filter((s) => s.task_id === id), (s) => sessionMinutes(s, D, now));
export function timeBreakdown(D: Data, from: string, to: string, key: 'company_id' | 'client_id' | 'kind', now = Date.now()) {
  const m = new Map<string, number>();
  for (const s of live(D.work_sessions)) if (s.date >= from && s.date <= to) { const k = (key === 'client_id' ? clientOf(D, s) : s[key]) ?? ''; m.set(k, (m.get(k) ?? 0) + sessionMinutes(s, D, now)); }
  return [...m].map(([id, min]) => ({ id, name: key === 'company_id' ? by(D.companies, id)?.name ?? 'No company' : key === 'client_id' ? by(D.clients, id)?.name ?? 'Not client work' : id || 'other', color: by(D[key === 'client_id' ? 'clients' : 'companies'], id)?.color, min })).sort((a, b) => b.min - a.min);
}

/* ---------- clients ---------- */
/** The client a session or task belongs to, directly or through its project or task. */
export function clientOf(D: Data, r?: Row | null): string | null { if (!r) return null; return r.client_id ?? by(D.projects, r.project_id)?.client_id ?? (r.task_id ? clientOf(D, by(D.tasks, r.task_id)) : null); }
const sameName = (a: unknown, b: unknown) => String(a ?? '').trim().toLowerCase() === String(b ?? '').trim().toLowerCase();
export function clientSummary(D: Data, today: string, now = Date.now()) {
  const ws = weekStart(today), mo = monthOf(today), order = { active: 0, paused: 1, past: 2 } as Record<string, number>;
  return live(D.clients).map((c) => {
    const ss = live(D.work_sessions).filter((s) => clientOf(D, s) === c.id), mins = (f: (d: string) => boolean) => sum(ss.filter((s) => f(s.date)), (s) => sessionMinutes(s, D, now)), last = ss.map((s) => s.date as string).sort().at(-1) ?? null;
    const projects = live(D.projects).filter((p) => p.client_id === c.id), ids = new Set(projects.map((p) => p.id)), inv = live(D.invoices).filter((i) => i.status === 'issued' && (ids.has(i.project_id) || sameName(i.client, c.name)));
    return { c, projects, today: mins((d) => d === today), week: mins((d) => d >= ws && d <= today), month: mins((d) => monthOf(d) === mo), last, quiet: c.status === 'active' ? (last ? diffDays(last, today) : null) : null, open: live(D.tasks).filter((t) => isOpen(t) && clientOf(D, t) === c.id), owed: sum(inv, (i) => invoiceState(D, i, today).left), mrr: sum(live(D.retainers).filter((r) => sameName(r.client, c.name) && r.start_date <= today && (!r.end_date || r.end_date >= today)), (r) => r.amount) };
  }).sort((a, b) => order[a.c.status] - order[b.c.status] || b.week - a.week || a.c.sort - b.c.sort);
}
/** What a session is for, in a few words. */
export const workLabel = (D: Data, s?: Row | null) => { if (!s) return ''; const c = by(D.clients, clientOf(D, s)), p = by(D.projects, s.project_id); return c ? (p ? `${c.name}, ${p.name}` : c.name) : p?.name ?? (s.task_id ? by(D.tasks, s.task_id)?.title : null) ?? ({ sales: 'Sales', creative: 'Content', learning: 'Learning', admin: 'Admin' } as any)[s.kind] ?? by(D.companies, s.company_id)?.name ?? ''; };

/* ---------- breaks, walking and time off ---------- */
const REAL_BREAK = 4; // minutes: anything shorter does not count as getting up
/** Unbroken stretches of work, joining sessions that follow each other without a real pause. */
export function stretches(D: Data, from: string, to: string, now = Date.now()) {
  const bits: [number, number][] = [];
  for (const s of live(D.work_sessions)) { if (s.date < from || s.date > to) continue; let a = +new Date(s.started_at); const z = s.ended_at ? +new Date(s.ended_at) : now; for (const b of live(D.breaks).filter((x) => x.session_id === s.id).sort((x, y) => (x.started_at < y.started_at ? -1 : 1))) { const bs = +new Date(b.started_at), be = b.ended_at ? +new Date(b.ended_at) : now; if (bs > a) bits.push([a, bs]); a = Math.max(a, be); } if (z > a) bits.push([a, z]); }
  bits.sort((x, y) => x[0] - y[0]); const out: [number, number][] = [];
  for (const [a, z] of bits) { const l = out.at(-1); if (l && a - l[1] < REAL_BREAK * 6e4) l[1] = Math.max(l[1], z); else out.push([a, z]); }
  return out.map(([a, z]) => ({ from: a, to: z, min: (z - a) / 6e4 }));
}
export function moveState(D: Data, today: string, now: number, S = settings(D)) {
  const s = openSession(D), b = openBreak(D, s), all = stretches(D, addDays(today, -1), today, now), cur = all.at(-1), sitting = s && !b && cur && now - cur.to < 6e4 ? cur.min : 0, mine = stretches(D, today, today, now);
  const ids = new Set(live(D.work_sessions).filter((x) => x.date === today).map((x) => x.id)), br = live(D.breaks).filter((x) => ids.has(x.session_id)), len = (x: Row) => ((x.ended_at ? +new Date(x.ended_at) : now) - +new Date(x.started_at)) / 6e4;
  const walked = sum(br.filter((x) => x.kind === 'walk'), len) + sum(live(D.workouts).filter((w) => w.date === today && w.type === 'Walk'), (w) => w.minutes ?? 0);
  return { sitting, over: sitting >= S.break_every, onBreak: b ?? null, breakMin: b ? len(b) : 0, breaks: br.filter((x) => x.ended_at && len(x) >= REAL_BREAK).length, walked, longest: Math.max(0, ...mine.map((x) => x.min)), worked: minutesByDay(D, now).get(today) ?? 0, sinceOff: daysSinceOff(D, today, now) };
}
export const OFF = 60; // a day with less than an hour of work counts as time off
/** Working days in a row up to today. Zero when today or yesterday was off, or nothing is tracked yet. */
export function daysSinceOff(D: Data, today: string, now = Date.now()) { const m = minutesByDay(D, now), first = [...m.keys()].sort()[0]; if (!first) return 0; let d = (m.get(today) ?? 0) >= OFF ? today : addDays(today, -1), n = 0; while (d >= first && (m.get(d) ?? 0) >= OFF) { n++; d = addDays(d, -1); } return n; }

/* ---------- sleep ---------- */
export const CYCLE = 90, SETTLE = 15; // minutes: a typical cycle, and time to fall asleep. Both are averages, not measurements.
export const cyclesIn = (min: number) => Math.max(0, Math.floor((min - SETTLE) / CYCLE));
export const sleepMinutes = (r: Row) => (r.woke_at ? Math.max(0, (+new Date(r.woke_at) - +new Date(r.bed_at)) / 60000) : 0);
export const openSleep = (D: Data, now = Date.now()) => live(D.sleep_logs).filter((r) => !r.woke_at && now - +new Date(r.bed_at) < 20 * 36e5).sort((a, b) => (a.bed_at < b.bed_at ? 1 : -1))[0];
const fromNoon = (m: number) => (m - 720 + 1440) % 1440;
export const bedLate = (r: Row, S: Settings) => fromNoon(minuteOf(r.bed_at)) - fromNoon(toMin(S.bedtime));
/** Where you are against tonight's bedtime. `late` is null when it is not bedtime, or you have already slept. */
export function bedState(D: Data, now: number, S = settings(D)) {
  const nm = minuteOf(now), eve = weekday(nm < 720 ? addDays(dayOf(now), -1) : dayOf(now)), bed = toMin(S.bedtime_late && (eve === 4 || eve === 5) ? S.bedtime_late : S.bedtime), win = (toMin(S.wake_time) - bed + 1440) % 1440, since = (nm - bed + 1440) % 1440, woke = Math.max(0, ...live(D.sleep_logs).filter((r) => r.woke_at).map((r) => +new Date(r.woke_at))), slept = now - woke < 6 * 36e5;
  const late = !slept && since < win ? since : null; return { late, left: since < win ? win - since : win, until: (bed - nm + 1440) % 1440, slept, asleep: openSleep(D, now) };
}
export function sleepSummary(D: Data, today: string, S = settings(D)) {
  const m = new Map<string, { date: string; min: number; main: Row; rows: Row[] }>();
  for (const r of live(D.sleep_logs)) if (r.woke_at && r.date <= today) { const x = m.get(r.date); if (!x) m.set(r.date, { date: r.date, min: sleepMinutes(r), main: r, rows: [r] }); else { x.min += sleepMinutes(r); x.rows.push(r); if (sleepMinutes(r) > sleepMinutes(x.main)) x.main = r; } }
  const nights = [...m.values()].sort((a, b) => (a.date < b.date ? 1 : -1)), week = nights.filter((n) => diffDays(n.date, today) < 7), n = week.length, beds = week.map((x) => fromNoon(minuteOf(x.main.bed_at))), avgBed = n ? sum(beds, (x) => x) / n : null;
  return { nights, week, last: m.get(today) ?? null, avg: n ? sum(week, (x) => x.min) / n : null, debt: sum(week, (x) => Math.max(0, S.sleep_min - x.min)), bed: avgBed === null ? null : hm(Math.round(avgBed + 720) % 1440), swing: n > 1 ? Math.max(...beds) - Math.min(...beds) : null, onTime: week.filter((x) => bedLate(x.main, S) <= 30).length, enough: week.filter((x) => x.min >= S.sleep_min - 30).length };
}

/** The first day with anything recorded. Nothing before it is ever judged. */
export function firstDay(D: Data): string | null { const on = live(D.settings).find((x) => x.key === 'onboarded'), ds = ['work_sessions', 'transactions', 'workouts', 'journal_entries', 'sales_activities', 'sleep_logs'].flatMap((t) => live(D[t]).map((r) => r.date as string)); if (on?.created_at) ds.push(dayOf(on.created_at)); return ds.filter(Boolean).sort()[0] ?? null; }

/** Runs are counted on their own; recovery work never counts as a session. */
export const isSession = (w: Row) => !['Recovery', 'Run', 'Walk'].includes(w.type);

/** What each kind of training usually works. Strength has no usual answer, so it waits for exercises or your own choice. */
const USUAL: Record<string, string[]> = { MMA: ['shoulders', 'arms', 'forearms', 'core', 'legs', 'neck'], Run: ['legs'], Push: ['chest', 'shoulders', 'arms'], Pull: ['back', 'arms', 'forearms'], Legs: ['legs', 'core'], Arms: ['arms', 'forearms'], 'Abs and core': ['core'], Conditioning: ['legs', 'core', 'shoulders'], Cardio: ['legs'] };
const MOVES: [RegExp, string[]][] = [[/bench|push.?up|fly|chest|\bdip/i, ['chest', 'arms']], [/row|pull.?up|chin.?up|lat |deadlift|back/i, ['back', 'arms']], [/overhead|shoulder|lateral|military|press.?up|arnold/i, ['shoulders']], [/curl|tricep|bicep|skull|push.?down/i, ['arms']], [/wrist|grip|forearm|farmer/i, ['forearms']], [/crunch|plank|sit.?up|leg raise|hollow|ab |abs|twist|core/i, ['core']], [/squat|lunge|leg press|calf|calves|hamstring|quad|hip thrust|deadlift/i, ['legs']], [/shrug|neck/i, ['neck']]];
/** Today's sessions from the weekly plan, and which of them are already logged. */
export const trainingToday = (D: Data, today: string) => { const wd = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][weekday(today)], done = new Set(live(D.workouts).filter((w) => w.date === today).map((w) => w.type)); return { any: live(D.training_plans).length > 0, rows: live(D.training_plans).filter((p) => p.weekday === wd).sort((a, b) => (a.type === 'Run' ? -1 : 0) - (b.type === 'Run' ? -1 : 0)).map((p) => ({ p, done: done.has(p.type) })) }; };
/** The most recent training day up to today, and the muscles it worked. */
export function lastTraining(D: Data, today: string) {
  const ws = live(D.workouts).filter((w) => w.date <= today), date = ws.map((w) => w.date as string).sort().at(-1); if (!date) return null;
  const rows = ws.filter((w) => w.date === date), m = new Set<string>(); let usual = false;
  for (const w of rows) { const sets = live(D.workout_sets).filter((s) => s.workout_id === w.id).flatMap((s) => MOVES.filter(([r]) => r.test(s.exercise + ' ')).flatMap(([, x]) => x)); if (w.muscles?.length) w.muscles.forEach((x: string) => m.add(x)); else if (sets.length) sets.forEach((x) => m.add(x)); else { (USUAL[w.type] ?? []).forEach((x) => m.add(x)); usual ||= !!USUAL[w.type]; } }
  return { date, rows, muscles: [...m], minutes: sum(rows, (w) => w.minutes ?? 0), usual };
}

/* ---------- streaks ---------- */
export interface Streak { current: number; best: number; missed30: number; rate30: number; today: boolean }
/** Days in a row. `grace` misses are forgiven per calendar week; days outside `days` never count against you; an unfinished today never breaks a streak. */
export function streak(done: Set<string>, today: string, grace = 0, days: number[] = [0, 1, 2, 3, 4, 5, 6]): Streak {
  const first = [...done].sort()[0];
  const base = { current: 0, best: 0, missed30: 0, rate30: 0, today: done.has(today) };
  if (!first) return base;
  let run = 0, best = 0, week = '', used = 0;
  for (const d of range(first, diffDays(first, today) + 1)) {
    const w = weekStart(d); if (w !== week) { week = w; used = 0; }
    if (done.has(d)) { run++; best = Math.max(best, run); } else if (d !== today && days.includes(weekday(d)) && ++used > grace) run = 0;
  }
  const since = first > addDays(today, -29) ? first : addDays(today, -29);
  const due = range(since, diffDays(since, today) + 1).filter((d) => days.includes(weekday(d)) && (d !== today || done.has(d)));
  const hit = due.filter((d) => done.has(d)).length;
  return { ...base, current: run, best, missed30: due.length - hit, rate30: due.length ? hit / due.length : 0 };
}
/** Weeks in a row that reached the target. The current week counts once reached and never breaks the streak. */
export function weekStreak(dates: string[], today: string, target: number) {
  const m = new Map<string, number>(); dates.forEach((d) => m.set(weekStart(d), (m.get(weekStart(d)) ?? 0) + 1));
  let w = weekStart(today), n = 0; if ((m.get(w) ?? 0) >= target) n++;
  while ((m.get((w = addDays(w, -7))) ?? 0) >= target) n++;
  return { current: n, thisWeek: m.get(weekStart(today)) ?? 0, target };
}

export function doneDays(D: Data, source: string, S = settings(D), now = Date.now()): Set<string> {
  const d = (rows: Row[], k = 'date') => new Set(live(rows).map((r) => r[k]).filter(Boolean) as string[]);
  switch (source) {
    case 'work': return new Set([...minutesByDay(D, now)].filter(([, m]) => m >= S.min_workday).map(([k]) => k));
    case 'planning': return d(D.plan_blocks);
    case 'journal': return new Set(live(D.journal_entries).filter(journalWritten).map((r) => r.date));
    case 'reading': return d(D.reading_sessions);
    case 'workout': return new Set(live(D.workouts).filter(isSession).map((r) => r.date));
    case 'run': return new Set(live(D.workouts).filter((w) => w.type === 'Run').map((r) => r.date));
    case 'sales': return new Set(live(D.sales_activities).map((r) => r.date).filter((x) => salesDay(D, x, S).done));
    case 'content': return d(live(D.content_items).filter((c) => c.stage === 'Published'), 'published_on');
    case 'expenses': return d(live(D.transactions).filter((t) => t.type === 'expense' && t.ledger === 'personal'));
    case 'vitamins': return new Set([...new Set(live(D.supplement_logs).map((r) => r.date))].filter((x) => vitamins(D, x).every((v) => v.taken)));
    case 'water': return new Set([...new Set(live(D.water_logs).map((r) => r.date))].filter((x) => water(D, x, 1440, S).enough));
    case 'learning': return new Set([...live(D.learning).map((x) => x.done_on), ...live(D.speaking).map((x) => x.date), ...live(D.cards).map((x) => x.seen_on)].filter(Boolean) as string[]);
    case 'sleep': return new Set(sleepSummary(D, '9999-12-31', S).nights.filter((n) => n.min >= S.sleep_min - 30 && bedLate(n.main, S) <= 30).map((n) => n.date));
    case 'protein': return new Set([...new Set(live(D.meals).map((r) => r.date))].filter((x) => protein(D, x, S).g >= protein(D, x, S).target));
    default: return new Set();
  }
}
export const JOURNAL_QS = ['q_accomplished', 'q_failed', 'q_procrastinated', 'q_distraction', 'q_learned', 'q_grateful', 'q_improve', 'q_tomorrow'];
export const plain = (h: unknown) => String(h ?? '').replace(/<\/(p|li|h\d|blockquote)>|<br\s*\/?>/g, '\n').replace(/<[^>]*>/g, '').replace(/&nbsp;/g, ' ').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&').replace(/\n{3,}/g, '\n\n').trim();
export const journalWritten = (j: Row) => !!plain(j.body) || !!(j.title ?? '').trim() || JOURNAL_QS.some((q) => (j[q] ?? '').trim());

export function habitState(D: Data, h: Row, today: string, S = settings(D), now = Date.now()) {
  const days = h.source === 'manual' ? new Set<string>() : new Set(doneDays(D, h.source, S, now));
  live(D.habit_logs).filter((l) => l.habit_id === h.id).forEach((l) => days.add(l.date));
  const ws = weekStart(today), week = range(ws, 7).filter((d) => days.has(d)).length;
  const s = streak(days, today, h.grace ?? 0), wk = weekStreak([...days], today, h.target || 1);
  return { days, week, ...s, unit: h.frequency === 'weekly' ? 'weeks' : 'days', current: h.frequency === 'weekly' ? wk.current : s.current };
}

/* ---------- nutrition ---------- */
const trains = (D: Data, day: string) => live(D.workouts).some((w) => w.date === day && w.type !== 'Recovery') || live(D.training_plans).some((p) => p.weekday === ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][weekday(day)]);
export function vitamins(D: Data, day: string) {
  return live(D.supplements).filter((s) => s.active && (!s.created_at || dayOf(s.created_at) <= day) && (s.weekdays === 'every day' || (s.weekdays === 'training days' ? trains(D, day) : weekday(day) === 6))).map((s) => ({ s, log: live(D.supplement_logs).find((l) => l.supplement_id === s.id && l.date === day) })).map((x) => ({ ...x, taken: !!x.log })).sort((a, b) => ((a.s.time ?? '') < (b.s.time ?? '') ? -1 : 1));
}
/** Drinking this much of the target counts as enough water for the day. */
export const WATER_ENOUGH = 0.8;
/** `behind` compares you with an even pace across the waking day, so the nudge comes while it can still help. */
export function water(D: Data, day: string, nowMin: number, S = settings(D)) {
  const rows = live(D.water_logs).filter((w) => w.date === day), ml = sum(rows, (w) => w.ml), training = trains(D, day), target = S.water_ml + (training ? S.water_train_ml : 0), a = toMin(S.day_start) - 60, z = 22 * 60;
  const pace = Math.round(target * Math.max(0, Math.min(1, (nowMin - a) / (z - a)))), lastHour = sum(rows.filter((w) => { const m = minuteOf(w.at); return m > nowMin - 60 && m <= nowMin; }), (w) => w.ml);
  return { rows, ml, target, training, pct: ml / target, enough: ml >= target * WATER_ENOUGH, pace, behind: ml >= target * WATER_ENOUGH ? 0 : Math.max(0, pace - ml), tooFast: lastHour > 1000 };
}
export const weightNow = (D: Data) => live(D.body_metrics).sort((a, b) => (a.date < b.date ? 1 : -1))[0]?.weight_kg as number | undefined;
/** 1.6 g per kg of body weight unless you set your own number: the middle of the usual 1.4–2.0 range for people who train hard. */
/** The other nutrients in one line for Claude. Estimates from food only; his vitamin tablets are not in them. */
const foodLine = (D: Data, today: string) => { const x = intake(live(D.meals), today, 7); return x.days ? `Estimated from food on an average logged day (${x.days} of the last 7, tablets not counted${x.partial ? ', some foods missing' : ''}): ${NUTRIENTS.map((n) => `${n.label} ${show(n, x.v[n.k])}${n.day ? ` of ${n.day}` : ''}`).join(', ')}. ` : ''; };
export function protein(D: Data, day: string, S = settings(D)) { const rows = live(D.meals).filter((m) => m.date === day), kg = weightNow(D); return { rows, g: sum(rows, (m) => m.protein_g), target: S.protein_g || (kg ? Math.round((kg * 1.6) / 5) * 5 : 120), unknown: rows.filter((m) => m.protein_g === null || m.protein_g === undefined).length }; }

/* ---------- sales ---------- */
export function salesDay(D: Data, day: string, S = settings(D)) {
  const rows = live(D.sales_activities).filter((a) => a.date === day);
  const items = Object.entries(S.sales_targets).filter(([, t]) => t > 0).map(([kind, target]) => {
    const n = sum(rows.filter((r) => r.kind === kind || (kind === 'Outreach sent' && r.kind === 'Email sent')), (r) => r.qty);
    return { kind, target, n, left: Math.max(0, target - n) };
  });
  const want = sum(items, (i) => i.target), got = sum(items, (i) => Math.min(i.n, i.target));
  return { items, want, got, pct: want ? got / want : 1, done: items.every((i) => !i.left), any: rows.length > 0 };
}
export const OPEN = (l: Row) => !['Won', 'Lost'].includes(l.stage);
export function salesSummary(D: Data, today: string) {
  const leads = live(D.leads), open = leads.filter(OPEN), ws = weekStart(today), acts = live(D.sales_activities);
  const wk = acts.filter((a) => a.date >= ws && a.date <= today), n = (k: string) => sum(wk.filter((a) => a.kind === k), (a) => a.qty);
  const won = leads.filter((l) => l.stage === 'Won' && l.won_on && monthOf(l.won_on) === monthOf(today));
  const last = acts.map((a) => a.date).sort().at(-1);
  return { open, pipeline: sum(open, (l) => (l.unverified ? 0 : l.value ?? 0)), weighted: sum(open, (l) => Math.round(((l.value || 0) * (l.probability || 0)) / 100)), due: open.filter((l) => l.next_follow_up && l.next_follow_up <= today).sort((a, b) => (a.next_follow_up < b.next_follow_up ? -1 : 1)),
    newLeads: leads.filter((l) => l.created_at && dayOf(l.created_at) >= ws).length, contacted: n('Outreach sent') + n('Email sent'), followups: n('Follow-up'), calls: n('Call booked') + n('Call held'), proposals: open.filter((l) => l.stage === 'Proposal sent' || l.proposal_status === 'sent').length,
    won, wonValue: sum(won, (l) => (l.unverified ? 0 : l.value ?? 0)), idleDays: last ? diffDays(last, today) : null };
}

/* ---------- money ---------- */
const tx = (D: Data) => live(D.transactions);
const ledgerOf = (D: Data, id: unknown) => by(D.accounts, id)?.ledger;
/** Money that crossed from the business to you. Never new income for the two ledgers combined. */
export const isDraw = (D: Data, t: Row) => t.type === 'transfer' && ledgerOf(D, t.account_id) === 'business' && ledgerOf(D, t.to_account_id) === 'personal';
export const isPutIn = (D: Data, t: Row) => t.type === 'transfer' && ledgerOf(D, t.account_id) === 'personal' && ledgerOf(D, t.to_account_id) === 'business';
export const isSaving = (D: Data, t: Row) => t.type === 'transfer' && ['savings', 'investment'].includes(by(D.accounts, t.to_account_id)?.kind) && !['savings', 'investment'].includes(by(D.accounts, t.account_id)?.kind);

/** The latest number you read off the bank is the truth; everything logged after it is added on top. */
export const lastCheck = (D: Data, a: Row, upTo?: string) => live(D.balance_checks).filter((c) => c.account_id === a.id && (!upTo || c.date <= upTo)).sort((x, y) => (x.date + x.created_at < y.date + y.created_at ? 1 : -1))[0] as Row | undefined;
export function balance(D: Data, a: Row, upTo?: string) {
  const c = lastCheck(D, a, upTo);
  return tx(D).filter((t) => (c ? t.date > c.date || (t.date === c.date && t.created_at! > c.created_at!) : t.date >= a.opening_date) && (!upTo || t.date <= upTo)).reduce((b, t) => {
    if (t.account_id === a.id) b += t.type === 'income' ? t.amount : -t.amount;
    if (t.type === 'transfer' && t.to_account_id === a.id) b += t.amount;
    return b;
  }, c ? c.amount : a.opening_balance || 0);
}
export function invoiceState(D: Data, i: Row, today: string) {
  const paid = sum(tx(D).filter((t) => t.invoice_id === i.id && t.type === 'income'), (t) => t.amount), left = Math.max(0, i.amount - paid);
  return { paid, left, status: i.status !== 'issued' ? i.status : !left ? 'paid' : i.due_date && i.due_date < today ? 'overdue' : paid ? 'part paid' : 'unpaid' };
}
export function personal(D: Data, month: string) {
  const m = tx(D).filter((t) => monthOf(t.date) === month);
  const salary = sum(m.filter((t) => isDraw(D, t)), (t) => t.amount), other = sum(m.filter((t) => t.ledger === 'personal' && t.type === 'income'), (t) => t.amount);
  const ex = m.filter((t) => t.ledger === 'personal' && t.type === 'expense'), expenses = sum(ex, (t) => t.amount), putIn = sum(m.filter((t) => isPutIn(D, t)), (t) => t.amount);
  const income = salary + other, net = income - expenses - putIn;
  return { salary, other, income, expenses, putIn, net, saved: sum(m.filter((t) => isSaving(D, t)), (t) => t.amount), rate: income ? net / income : null, impulse: sum(ex.filter((t) => t.purpose === 'impulse'), (t) => t.amount), byCat: catTotals(D, ex) };
}
export function catTotals(D: Data, rows: Row[]) {
  const m = new Map<string, number>(); rows.forEach((t) => m.set(t.category_id ?? '', (m.get(t.category_id ?? '') ?? 0) + t.amount));
  return [...m].map(([id, amount]) => ({ id, name: by(D.categories, id)?.name ?? 'No category', amount })).sort((a, b) => b.amount - a.amount);
}
export function business(D: Data, month: string, today: string) {
  const m = tx(D).filter((t) => monthOf(t.date) === month), inc = m.filter((t) => t.ledger === 'business' && t.type === 'income'), ex = m.filter((t) => t.ledger === 'business' && t.type === 'expense');
  const cat = (n: string) => sum(ex.filter((t) => by(D.categories, t.category_id)?.name === n), (t) => t.amount);
  const refunds = cat('Refunds'), invs = live(D.invoices).filter((i) => i.status === 'issued');
  const invoiced = sum(invs.filter((i) => monthOf(i.issue_date) === month), (i) => i.amount), direct = sum(inc.filter((t) => !t.invoice_id), (t) => t.amount);
  const collected = sum(inc, (t) => t.amount), spent = sum(ex, (t) => t.amount), costs = spent - refunds, earned = invoiced + direct - refunds;
  const ownerPay = sum(m.filter((t) => isDraw(D, t)), (t) => t.amount), putIn = sum(m.filter((t) => isPutIn(D, t)), (t) => t.amount);
  const open = invs.map((i) => ({ i, ...invoiceState(D, i, today) })).filter((x) => x.left > 0);
  return { invoiced, direct, refunds, earned, collected, costs, employees: cat('Employee salaries'), freelancers: cat('Freelancer payments'), ownerPay, putIn, profit: earned - costs, profitAfterPay: earned - costs - ownerPay, cashFlow: collected - spent - ownerPay + putIn,
    receivable: sum(open, (x) => x.left), overdue: open.filter((x) => x.status === 'overdue'), open, byCat: catTotals(D, ex), retainers: sum(invs.filter((i) => i.kind === 'retainer' && monthOf(i.issue_date) === month), (i) => i.amount) };
}
/** Monthly recurring revenue: retainers running on that day. One-off projects never count. */
export const mrrOn = (D: Data, day: string) => sum(live(D.retainers).filter((r) => r.start_date <= day && (!r.end_date || r.end_date >= day)), (r) => r.amount);
export const MRR_STEPS = [10000000, 50000000, 100000000, 300000000, 1000000000];
export function mrrPath(D: Data, today: string) {
  const now = mrrOn(D, today), run_ = live(D.retainers).filter((r) => r.start_date <= today && (!r.end_date || r.end_date >= today)), next = MRR_STEPS.find((x) => x > now) ?? null, avg = run_.length ? Math.round(now / run_.length) : 0, gap = next ? next - now : 0;
  const leads = live(D.leads), closed = leads.filter((l) => !OPEN(l)).length, won = leads.filter((l) => l.stage === 'Won').length, clients = avg && gap ? Math.ceil(gap / avg) : null;
  return { now, count: run_.length, next, gap, avg, clients, winRate: closed >= 5 ? won / closed : null, proposals: clients && closed >= 5 && won ? Math.ceil(clients / (won / closed)) : null, last: mrrOn(D, addMonths(today, -1)) };
}
export function position(D: Data) {
  const a = live(D.accounts).map((r) => ({ r, bal: balance(D, r) })), s = (l: string, liquid = false) => sum(a.filter((x) => x.r.ledger === l && (!liquid || ['bank', 'cash'].includes(x.r.kind))), (x) => x.bal);
  return { accounts: a, personal: s('personal'), business: s('business'), personalCash: s('personal', true), businessCash: s('business', true), savings: sum(a.filter((x) => x.r.ledger === 'personal' && ['savings', 'investment'].includes(x.r.kind)), (x) => x.bal), debt: -sum(a.filter((x) => x.bal < 0), (x) => x.bal), total: s('personal') + s('business') };
}
export interface BudgetLine { b: Row; name: string; spent: number; limit: number; left: number; pct: number; level: 'ok' | 'warn' | 'high' | 'full' | 'over'; perDay: number; projected: number }
export function budgets(D: Data, today: string, S = settings(D)): BudgetLine[] {
  return live(D.budgets).map((b) => {
    const one = b.period === 'day', from = one ? today : b.period === 'week' ? weekStart(today) : today.slice(0, 8) + '01', days = one ? 1 : b.period === 'week' ? 7 : daysInMonth(today), gone = diffDays(from, today) + 1;
    const spent = sum(tx(D).filter((t) => t.type === 'expense' && t.ledger === b.ledger && t.date >= from && t.date <= addDays(from, days - 1) && !(one && t.fixed) && (!b.category_id || t.category_id === b.category_id)), (t) => t.amount);
    const pct = spent / b.amount, [w, h, f] = S.warn.map((x) => x / 100), left = b.amount - spent;
    return { b, name: one ? `${b.category_id ? `${by(D.categories, b.category_id)?.name ?? 'Category'} in a day` : b.ledger === 'personal' ? 'Daily limit' : 'Business daily limit'}` : b.category_id ? by(D.categories, b.category_id)?.name ?? 'Category' : b.ledger === 'personal' ? 'All personal spending' : 'All business spending', spent, limit: b.amount, left, pct, level: pct > f ? 'over' : pct >= f ? 'full' : pct >= h ? 'high' : pct >= w ? 'warn' : 'ok', perDay: Math.max(0, Math.floor(left / Math.max(1, days - gone + 1))), projected: Math.round((spent / gone) * days) } as BudgetLine;
  }).sort((a, b) => Number(!!a.b.category_id) - Number(!!b.b.category_id) || b.pct - a.pct);
}
export const upcoming = (D: Data, today: string, days = 30) => live(D.payables).filter((p) => p.due_date <= addDays(today, days) && !(p.repeats === 'none' && p.paid_on)).sort((a, b) => (a.due_date < b.due_date ? -1 : 1));
export const subscriptionsMonthly = (D: Data, ledger = 'personal') => sum(live(D.payables).filter((p) => p.is_subscription && p.ledger === ledger), (p) => (p.repeats === 'yearly' ? Math.round(p.amount / 12) : p.amount));

/** The purchase verdict. A fixed set of rules, so it can always be explained and never depends on AI being available. */
export function judgePurchase(D: Data, p: Row, today: string, S = settings(D)) {
  const L = budgets(D, today, S), overall = L.find((x) => x.b.ledger === p.ledger && !x.b.category_id && x.b.period === 'month'), pos = position(D), why: string[] = [];
  const today1 = L.find((x) => x.b.ledger === p.ledger && !x.b.category_id && x.b.period === 'day'), noDay = !!today1 && p.amount > today1.left; const cash = p.ledger === 'business' ? pos.businessCash : pos.personalCash, hasCash = pos.accounts.some((a) => a.r.ledger === p.ledger && ['bank', 'cash'].includes(a.r.kind));
  const due = sum(upcoming(D, today, 30).filter((x) => x.ledger === p.ledger), (x) => x.amount), free = cash - due;
  const classification = p.ledger === 'business' && p.earns ? 'Business investment' : p.necessary && !p.owns_similar ? 'Essential' : p.earns && !p.owns_similar ? 'Productive investment' : p.owns_similar ? 'Unnecessary' : !String(p.reason ?? '').trim() || (p.urgent && !p.necessary) ? 'Impulsive purchase' : 'Useful but optional';
  const good = ['Essential', 'Productive investment', 'Business investment'].includes(classification);
  const noCash = hasCash && p.amount > free, noBudget = !!overall && p.amount > overall.left;
  if (hasCash) why.push(`You have ${rs(cash)} in ${p.ledger} cash and ${rs(due)} due in the next 30 days, so ${rs(free)} is free. This would leave ${rs(free - p.amount)}.`);
  else why.push(`No ${p.ledger} account is set up, so I cannot check whether you have the cash.`);
  if (overall) why.push(`You have used ${Math.round(overall.pct * 100)}% of this month's limit. ${noBudget ? `This would put you ${rs(p.amount - overall.left)} over.` : `This would take it to ${Math.round(((overall.spent + p.amount) / overall.limit) * 100)}%.`}`);
  else why.push('There is no monthly limit set, so there is nothing to stop this from drifting.');
  if (today1) why.push(noDay ? (p.amount > today1.limit ? `It costs ${Math.ceil(p.amount / today1.limit)} days of your ${rs(today1.limit)} daily limit.` : `Only ${rs(Math.max(0, today1.left))} is left of today's ${rs(today1.limit)}.`) : `It fits inside today's ${rs(today1.limit)} limit.`);
  if (p.owns_similar) why.push('You already own something that does this job.');
  if (p.urgent && !p.necessary) why.push('You marked it urgent but not needed. That is usually the feeling, not the deadline.');
  if (!String(p.reason ?? '').trim()) why.push('You gave no reason for buying it.');
  const pay = p.ledger === 'personal' && S.salary > 0 ? p.amount / S.salary : 0; if (pay >= 0.1) why.push(`It costs ${Math.round(pay * 100)}% of a month's salary.`);
  const g = live(D.goals).find((x) => x.category === 'Financial' && x.status === 'active' && x.target_value); if (g && !good) why.push(`The same money could go to "${g.title}".`);
  let verdict = good ? (noCash ? (p.necessary ? 'Find a cheaper option' : 'Buy later') : noBudget && !p.necessary ? 'Buy later' : 'Buy') : p.owns_similar || noCash ? 'Do not buy' : classification === 'Impulsive purchase' ? (p.amount >= S.cooling_from || noBudget ? 'Do not buy' : 'Buy later') : noBudget ? 'Do not buy' : p.amount >= S.cooling_from ? 'Buy later' : 'Buy';
  if (noDay && !p.necessary && verdict === 'Buy') verdict = 'Buy later';
  return { classification, verdict, why, cooling_until: verdict === 'Buy later' ? addDays(today, S.cooling_days) : null, free, noCash, noBudget };
}

/* ---------- what to do now ---------- */
const BASE: Record<string, number> = { P1: 40, P2: 25, P3: 12, P4: 2 };
export const isOpen = (t: Row) => t.status !== 'done';
export const waitingOn = (D: Data, t: Row) => live(D.task_dependencies).filter((d) => d.task_id === t.id).map((d) => live(D.tasks).find((x) => x.id === d.depends_on_id)).filter((x): x is Row => !!x && isOpen(x));
export interface Pick { task: Row; score: number; reasons: string[] }
export function rankTasks(D: Data, today: string, nowMin: number, S = settings(D)): Pick[] {
  const sales = salesDay(D, today, S), left = Math.max(0, toMin(S.day_end) - nowMin), nextEvent = live(D.events).filter((e) => e.date === today && toMin(e.start) > nowMin).map((e) => toMin(e.start) - nowMin).sort((a, b) => a - b)[0];
  const free = Math.min(left, nextEvent ?? 1e9), blocks = live(D.plan_blocks).filter((b) => b.date === today && b.task_id && !b.done);
  return live(D.tasks).filter((t) => ['todo', 'doing'].includes(t.status) && !(t.start_date && t.start_date > today) && !waitingOn(D, t).length).map((t) => {
    const r: [number, string][] = []; const add = (n: number, s: string) => r.push([n, s]);
    add(BASE[t.priority] ?? 12, t.priority === 'P1' ? 'it is a top priority' : '');
    if (t.due_date) { const n = diffDays(today, t.due_date); if (n < 0) add(30 + Math.min(10, -n), `it is ${-n} day${n === -1 ? '' : 's'} overdue`); else if (n === 0) add(25, 'it is due today'); else if (n === 1) add(15, 'it is due tomorrow'); else if (n <= 3) add(8, `it is due in ${n} days`); }
    if (t.impact >= 2) add(t.impact * 8, t.impact === 3 ? 'it moves the business or a major goal' : 'it has real impact'); else add((t.impact || 0) * 8, '');
    const g = t.goal_id && by(live(D.goals), t.goal_id); if (g) add(6, `it feeds your goal “${g.title}”`);
    if (t.postpone_count) add(Math.min(3, t.postpone_count) * 8, `you have postponed it ${t.postpone_count === 1 ? 'once' : t.postpone_count === 2 ? 'twice' : t.postpone_count + ' times'}`);
    if (t.kind === 'sales' && !sales.done) add(14, "today's sales work is not finished");
    if (t.status === 'doing') add(12, 'you already started it');
    const b = blocks.find((x) => x.task_id === t.id); if (b) { const s = toMin(b.start); if (nowMin >= s - 5 && nowMin < s + b.minutes) add(20, 'you planned it for right now'); else if (s > nowMin) add(2, ''); }
    if (t.estimate_min && free > 0) { if (t.estimate_min <= free) add(4, nextEvent !== undefined ? `it fits before your next appointment` : ''); else add(-10, ''); }
    return { task: t, score: sum(r, (x) => x[0]), reasons: r.filter((x) => x[1]).sort((a, b) => b[0] - a[0]).map((x) => x[1]) };
  }).sort((a, b) => b.score - a.score || ((a.task.created_at ?? '') < (b.task.created_at ?? '') ? -1 : 1));
}
const list = (xs: string[]) => (xs.length < 2 ? xs.join('') : xs.slice(0, -1).join(', ') + ' and ' + xs.at(-1));
export const explain = (p: Pick) => { const s = list(p.reasons.slice(0, 3)); return s ? s[0].toUpperCase() + s.slice(1) + '.' : 'It is the next open task by priority.'; };

export function dayTasks(D: Data, today: string) {
  const t = live(D.tasks), planned = new Set(live(D.plan_blocks).filter((b) => b.date === today && b.task_id).map((b) => b.task_id));
  const mine = (x: Row) => x.due_date === today || planned.has(x.id) || x.status === 'doing';
  const done = t.filter((x) => x.status === 'done' && x.completed_on === today), open = t.filter((x) => isOpen(x) && mine(x) && !(x.due_date && x.due_date < today));
  const overdue = t.filter((x) => isOpen(x) && x.due_date && x.due_date < today).sort((a, b) => (a.due_date < b.due_date ? -1 : 1));
  return { done, open, overdue, total: done.length + open.length + overdue.length, high: [...open, ...overdue].filter((x) => x.priority === 'P1').length, postponed: live(D.postponements).filter((p) => p.date === today).length, estimate: sum([...open, ...overdue, ...done], (x) => x.estimate_min || 0) };
}

export function dayScore(D: Data, today: string, S = settings(D), now = Date.now()) {
  const d = dayTasks(D, today), min = minutesByDay(D, now).get(today) ?? 0, sales = salesDay(D, today, S), hs = live(D.habits).filter((h) => h.active && h.frequency === 'daily'), hd = hs.filter((h) => habitState(D, h, today, S, now).today).length;
  const parts = [
    { name: 'Tasks', weight: 40, value: d.total ? d.done.length / d.total : 0, text: `${d.done.length} of ${d.total} done` },
    { name: 'Hours', weight: 25, value: Math.min(1, min / S.target_min), text: `${dur(min)} of ${dur(S.target_min)}` },
    { name: 'Sales', weight: 20, value: sales.pct, text: `${sales.got} of ${sales.want}` },
    { name: 'Habits', weight: 15, value: hs.length ? hd / hs.length : 0, text: `${hd} of ${hs.length}` },
  ];
  return { score: Math.round(sum(parts, (p) => p.weight * p.value)), parts, minutes: min, tasks: d, sales, habits: { done: hd, total: hs.length } };
}

/* ---------- goals ---------- */
/** Current number for a goal. Linked goals add up from records between the start and target dates. */
export function goalValue(D: Data, g: Row): number {
  const a = g.start_date ?? '0', z = g.target_date ?? '9', inn = (d: unknown) => !!d && (d as string) >= a && (d as string) <= z, days = (s: string) => [...doneDays(D, s)].filter(inn).length;
  switch (g.auto) {
    case 'followers': { const S = settings(D); return live(D.ig_stats).filter((r) => r.handle === S.ig_handle).sort((x, y) => (x.date < y.date ? 1 : -1))[0]?.followers ?? g.current_value ?? 0; }
    case 'runs': return days('run'); case 'training sessions': return live(D.workouts).filter((w) => isSession(w) && inn(w.date)).length;
    case 'posts published': return live(D.content_items).filter((c) => c.stage === 'Published' && inn(c.published_on)).length;
    case 'books finished': return live(D.books).filter((b) => b.status === 'Completed' && inn(b.finished_on)).length;
    case 'outreach sent': return sum(live(D.sales_activities).filter((s) => ['Outreach sent', 'Email sent'].includes(s.kind) && inn(s.date)), (s) => s.qty);
    case 'days planned': return days('planning'); case 'days journalled': return days('journal');
    case 'clients won': return live(D.leads).filter((l) => l.stage === 'Won' && inn(l.won_on)).length;
    case 'net worth': return Math.round(position(D).total / 100);
    case 'monthly recurring revenue': return Math.round(mrrOn(D, dayOf()) / 100);
    default: return g.current_value ?? 0;
  }
}
export function goalProgress(D: Data, g: Row, depth = 0): number {
  if (g.status === 'achieved') return 1;
  if (g.target_value) return Math.max(0, Math.min(1, goalValue(D, g) / g.target_value));
  const p: number[] = []; const ms = live(D.milestones).filter((m) => m.goal_id === g.id), ts = live(D.tasks).filter((t) => t.goal_id === g.id), kids = depth < 6 ? live(D.goals).filter((k) => k.parent_id === g.id && k.status !== 'dropped') : [];
  if (kids.length) p.push(sum(kids, (k) => goalProgress(D, k, depth + 1)) / kids.length);
  if (ms.length) p.push(ms.filter((m) => m.done_on).length / ms.length);
  if (!p.length && ts.length) p.push(ts.filter((t) => t.status === 'done').length / ts.length);
  return p.length ? sum(p, (x) => x) / p.length : 0;
}
export const goalPace = (g: Row, p: number, today: string) => { if (!g.start_date || !g.target_date || g.status !== 'active') return null; const n = diffDays(g.start_date, g.target_date); return n <= 0 ? null : p - Math.max(0, Math.min(1, diffDays(g.start_date, today) / n)); };

/** Goals that will not happen on their own: nothing scheduled, no movement, or behind the calendar. */
export function goalRisks(D: Data, today: string) {
  const gs = live(D.goals), soon = addDays(today, 30), leaf = gs.filter((g) => g.status === 'active' && g.horizon !== 'Vision' && !gs.some((k) => k.parent_id === g.id && k.status === 'active') && (!g.start_date || g.start_date <= soon));
  return leaf.map((g) => { const p = goalProgress(D, g), pace = goalPace(g, p, today), task = live(D.tasks).some((t) => t.goal_id === g.id && isOpen(t)), stone = live(D.milestones).some((m) => m.goal_id === g.id && !m.done_on && m.due_date && m.due_date <= soon), fed = !!g.auto && g.auto !== 'by hand', why = g.target_date && g.target_date < today && p < 1 ? 'The date has passed' : pace !== null && pace < -0.15 ? `${Math.round(-pace * 100)} points behind the calendar` : !task && !stone && !fed ? 'Nothing is planned for it' : ''; return { g, p, why, late: pace !== null && pace < -0.15 }; }).filter((x) => x.why).sort((a, b) => Number(b.late) - Number(a.late) || String(a.g.priority).localeCompare(String(b.g.priority)));
}

/* ---------- content ---------- */
export function contentSummary(D: Data, today: string, S = settings(D)) {
  const c = live(D.content_items), ws = weekStart(today), pub = c.filter((x) => x.stage === 'Published' && x.published_on);
  const last = pub.map((x) => x.published_on).sort().at(-1);
  return { ideas: c.filter((x) => ['Idea', 'Research', 'Brainstorm'].includes(x.stage)).length, scripts: c.filter((x) => ['Outline', 'Script'].includes(x.stage)).length, making: c.filter((x) => ['Production', 'Editing', 'Review'].includes(x.stage)).length, scheduled: c.filter((x) => x.stage === 'Scheduled'),
    upcoming: c.filter((x) => x.publish_on && x.publish_on >= today && x.stage !== 'Published').sort((a, b) => (a.publish_on < b.publish_on ? -1 : 1)), missed: c.filter((x) => x.publish_on && x.publish_on < today && x.stage !== 'Published'), week: pub.filter((x) => x.published_on >= ws && x.published_on <= today).length, target: S.posts_per_week, idle: last ? diffDays(last, today) : null, streak: weekStreak(pub.map((x) => x.published_on), today, S.posts_per_week) };
}
export const engagement = (m: Row) => { const base = m.impressions || m.views; return base ? (m.likes + m.comments + m.shares + m.saves) / base : null; };

/* ---------- personal brand ---------- */
export const reelSteps = (D: Data, id: string) => live(D.reel_steps).filter((s) => s.content_id === id).sort((a, b) => a.sort - b.sort);
export function reelProgress(D: Data, id: string) { const s = reelSteps(D, id), done = s.filter((x) => x.done_on).length; return { steps: s, done, total: s.length, pct: s.length ? done / s.length : 0, next: s.find((x) => !x.done_on) }; }
export const activeReels = (D: Data) => live(D.content_items).filter((c) => c.stage !== 'Published' && live(D.reel_steps).some((s) => s.content_id === c.id)).map((c) => ({ c, ...reelProgress(D, c.id) })).sort((a, b) => ((a.c.publish_on ?? '9') < (b.c.publish_on ?? '9') ? -1 : 1));
export function shootList(D: Data) { const open = new Map(live(D.content_items).filter((c) => c.stage !== 'Published').map((c) => [c.id, c])); return live(D.shots).filter((s) => !s.done && open.has(s.content_id)).map((s) => ({ s, c: open.get(s.content_id)! })).sort((a, b) => (a.s.location ?? '~').localeCompare(b.s.location ?? '~') || a.s.sort - b.s.sort); }
export function igSummary(D: Data, today: string, S = settings(D)) {
  const rows = live(D.ig_stats).filter((r) => r.handle === S.ig_handle).sort((a, b) => (a.date < b.date ? -1 : 1)), last = rows.at(-1), at = (d: string) => rows.filter((r) => r.date <= d).at(-1);
  const grew = (n: number) => { const p = at(addDays(today, -n)); return last && p && p.id !== last.id ? { by: last.followers - p.followers, since: p.date } : null; };
  return { rows, last, week: grew(7), month: grew(30), stale: last ? diffDays(last.date, today) : null };
}
export const latestMetrics = (D: Data, id: string) => live(D.content_metrics).filter((m) => m.content_id === id).sort((a, b) => (a.date < b.date ? 1 : -1))[0] as Row | undefined;
/** Hook types ranked by your own published results, never by a promise. */
export function hookResults(D: Data) {
  const m = new Map<string, number[]>(); for (const h of live(D.hooks)) { const x = h.content_id && latestMetrics(D, h.content_id); if (x && (x.views || x.impressions)) m.set(h.kind, [...(m.get(h.kind) ?? []), x.views || x.impressions]); }
  return [...m].map(([kind, v]) => ({ kind, n: v.length, median: v.sort((a, b) => a - b)[Math.floor(v.length / 2)] })).sort((a, b) => b.median - a.median);
}

/* ---------- accountability ---------- */
export interface Alert { key: string; level: 'high' | 'mid' | 'info'; area: string; title: string; detail: string; cta: string; go: string }
export function alerts(D: Data, today: string, nowMin: number, S = settings(D), now = Date.now()): Alert[] {
  const A: Alert[] = [], push = (key: string, level: Alert['level'], area: string, title: string, detail: string, cta: string, go: string) => A.push({ key, level, area, title, detail, cta, go });
  const d = dayTasks(D, today), s = openSession(D), sales = salesSummary(D, today), sd = salesDay(D, today, S), b = business(D, monthOf(today), today), late = nowMin >= 17 * 60, hasLeads = live(D.leads).length || live(D.sales_activities).length;
  if (s && sessionMinutes(s, D, now) > 720) push('open-session', 'high', 'Time', 'You are still punched in', `This session has run ${dur(sessionMinutes(s, D, now))}. Fix the end time so your hours stay true.`, 'Fix it', 'time');
  live(D.tasks).filter((t) => isOpen(t) && t.postpone_count >= 2).sort((a, b) => b.postpone_count - a.postpone_count).slice(0, 3).forEach((t) => push('avoid-' + t.id, 'high', 'Tasks', `You keep avoiding “${t.title}”`, `Postponed ${t.postpone_count} times${t.original_due ? `. It was first due ${fShort(t.original_due)}` : ''}. Make it smaller or give it a fixed slot.`, 'Break it down', 'task:' + t.id));
  if (d.overdue.length) push('overdue', d.overdue.length > 3 ? 'high' : 'mid', 'Tasks', `${d.overdue.length} task${d.overdue.length > 1 ? 's are' : ' is'} overdue`, `Oldest: ${d.overdue[0].title}, ${-diffDays(today, d.overdue[0].due_date)} days late.`, 'Sort them', 'tasks-overdue');
  if (sales.due.length) push('followups', 'high', 'Sales', `${sales.due.length} follow-up${sales.due.length > 1 ? 's' : ''} due`, sales.due.slice(0, 3).map((l) => l.company || l.name).join(', '), 'Follow up', 'sales');
  if (!sd.done && S.workdays.includes(weekday(today)) && (late || (sales.idleDays ?? 9) >= 2)) push('sales-today', late ? 'high' : 'mid', 'Sales', late ? "Today's sales work is not finished" : 'No sales work logged yet', `${sd.items.filter((i) => i.left).map((i) => `${i.left} × ${i.kind.toLowerCase()}`).join(', ')} still to do.${sales.idleDays !== null && sales.idleDays > 1 ? ` Your last sales activity was ${sales.idleDays} days ago.` : !hasLeads ? ' There are no leads in the pipeline yet.' : ''}`, 'Do sales now', 'sales');
  budgets(D, today, S).filter((x) => x.level !== 'ok').slice(0, 4).forEach((x) => push('budget-' + x.b.id + '-' + x.level + (x.b.period === 'day' ? '-' + today : ''), x.level === 'warn' ? 'mid' : 'high', 'Money', x.level === 'over' ? `${x.name}: ${rs(-x.left)} over the limit` : `${x.name}: ${Math.round(x.pct * 100)}% used`, x.b.period === 'day' ? (x.left > 0 ? `${rs(x.left)} left for the rest of today.` : 'Nothing more today. Tomorrow starts fresh.') : x.level === 'over' ? 'Open the spending review to see what caused it and where to cut.' : `${rs(x.left)} left, about ${rs(x.perDay)} a day.`, x.level === 'over' ? 'Review spending' : 'See budget', 'money-limits'));
  if (b.overdue.length) push('invoices', 'high', 'Money', `${rs(sum(b.overdue, (x) => x.left))} is overdue from clients`, b.overdue.slice(0, 3).map((x) => x.i.client).join(', '), 'Chase payment', 'money-business');
  const pay = upcoming(D, today, 5); if (pay.length) push('payables-' + pay[0].due_date, pay.some((p) => p.due_date < today) ? 'high' : 'mid', 'Money', `${rs(sum(pay, (p) => p.amount))} due within 5 days`, pay.slice(0, 3).map((p) => `${p.name} (${rel(p.due_date, today)})`).join(', '), 'See payments', 'money-bills');
  const cool = live(D.purchase_decisions).filter((p) => p.outcome === 'open' && p.cooling_until && p.cooling_until <= today); if (cool.length) push('cooling-' + cool[0].id, 'mid', 'Money', `Do you still want “${cool[0].item}”?`, 'The waiting period is over. Decide with a clear head.', 'Decide', 'money-limits');
  const exp = live(D.transactions).filter((t) => t.ledger === 'personal' && t.type === 'expense').map((t) => t.date).sort().at(-1); if (exp && diffDays(exp, today) >= 2) push('expenses', 'mid', 'Money', `No expenses logged for ${diffDays(exp, today)} days`, 'Two minutes now beats guessing at the end of the month.', 'Add expense', 'add:expense');
  const c = contentSummary(D, today, S); if (c.missed.length) push('content-missed', 'mid', 'Content', `${c.missed.length} planned post${c.missed.length > 1 ? 's' : ''} not published`, c.missed[0].title, 'Open content', 'content'); else if ((c.idle ?? 0) >= 7 || (c.idle === null && live(D.content_items).length)) push('content-idle', 'mid', 'Content', c.idle === null ? 'Nothing published yet' : `Nothing published for ${c.idle} days`, `Your plan is ${c.target} posts a week.`, 'Open content', 'content');
  const lateReel = activeReels(D).find((r) => r.next?.due_date && r.next.due_date < today); if (lateReel) push('reel-' + lateReel.c.id, 'mid', 'Content', `“${lateReel.c.title}” is stuck at ${lateReel.next!.step.toLowerCase()}`, `${lateReel.done} of ${lateReel.total} steps done. This one was due ${relIn(lateReel.next!.due_date, today)}.`, 'Open reel', 'content-' + lateReel.c.id);
  const wk = live(D.workouts).filter((w) => w.date >= weekStart(today) && w.date <= today && isSession(w)).length, need = S.workouts_per_week - wk; if (live(D.workouts).length && need > 7 - weekday(today)) push('workouts', 'info', 'Body', `${wk} of ${S.workouts_per_week} workouts this week`, 'You can no longer reach the target without doubling up.', 'Log workout', 'fitness');
  const stale = live(D.accounts).filter((a) => a.kind !== 'cash' && !(lastCheck(D, a)?.date.slice(0, 7) === monthOf(today))); if (stale.length && (+today.slice(8) <= 7 || !live(D.balance_checks).length)) push('bank-' + monthOf(today), 'high', 'Money', 'Check your bank balance', 'Read the number off each account once a month. Everything else is worked out from it.', 'Enter balances', 'sheet:bank');
  live(D.stages).filter((x) => x.status !== 'received').forEach((x) => { const p = by(D.projects, x.project_id), i = (v: string) => (STEPS as readonly string[]).indexOf(v); if (!p || p.status !== 'active' || !x.before) return; if (i(p.step) >= i(x.before)) push('gate-' + x.id, 'high', 'Money', `${p.name}: collect ${rs(x.amount)} before going further`, `“${x.title}” was due before ${String(x.before).toLowerCase()}.`, 'Open project', 'projects'); });
  const mv = moveState(D, today, now, S);
  if (mv.over) push('getup', mv.sitting >= S.break_every * 1.8 ? 'high' : 'mid', 'Breaks', `${dur(mv.sitting)} without getting up`, 'Walk for five minutes. The timer pauses, and your streak is safe.', 'Take a walk', 'do:walk');
  if (mv.worked >= S.max_day) push('enough', 'high', 'Breaks', `You have worked ${dur(mv.worked)} today`, 'That is enough. Tomorrow needs you more than tonight does.', 'Punch out', 'do:out');
  if (mv.sinceOff >= 7) push('dayoff', mv.sinceOff >= 10 ? 'high' : 'mid', 'Breaks', `${mv.sinceOff} working days without a day off`, 'Take the next Sunday fully off. No laptop, no “just one thing”.', 'See time', 'time');
  const bd = bedState(D, now, S), zz = sleepSummary(D, today, S);
  if (!bd.asleep && bd.late !== null) push('bedtime', bd.late >= 60 ? 'high' : 'mid', 'Sleep', bd.late >= 60 ? `It is ${hm(nowMin)}. You should be asleep` : 'It is bedtime', `Your bedtime is ${S.bedtime}. Sleep now and you get about ${dur(bd.left)} before ${S.wake_time}.`, 'Go to bed', 'sleep'); else if (!bd.asleep && !bd.slept && bd.until <= 45) push('winddown', 'info', 'Sleep', `Bed in ${bd.until} minutes`, 'Finish the line you are on. Put the phone and the laptop away.', 'See sleep', 'sleep');
  if (zz.week.length >= 3 && zz.debt >= 180) push('sleep-debt', zz.debt >= 420 ? 'high' : 'mid', 'Sleep', `You are ${dur(zz.debt)} short on sleep this week`, `Averaging ${dur(zz.avg!)} a night against ${dur(S.sleep_min)}. Go to bed earlier tonight rather than sleeping in.`, 'See sleep', 'sleep');
  if (!zz.last && !bd.asleep && zz.nights.length && nowMin >= toMin(S.wake_time) + 60 && nowMin < 20 * 60) push('sleep-log', 'info', 'Sleep', 'Last night is not logged', 'Add when you went to bed and when you woke up.', 'Log it', 'sleep');
  clientSummary(D, today, now).filter((x) => x.c.status === 'active' && x.quiet !== null && x.quiet >= 10).slice(0, 2).forEach((x) => push('quiet-' + x.c.id, 'info', 'Clients', `Nothing on ${x.c.name} for ${x.quiet} days`, 'Send an update, or mark them inactive if the work has stopped.', 'Open clients', 'clients'));
  const dom = +today.slice(8), dim = daysInMonth(today), rm = dom >= dim - 1 ? monthOf(today) : dom <= 5 ? monthOf(addMonths(today, -1)) : null, first = firstDay(D), mName = (m: string) => fMonth(m + '-01').split(' ')[0];
  if (rm && first && diffDays(first, dom <= 5 ? addDays(today.slice(0, 8) + '01', -1) : today) >= 6) push('report-' + rm, 'mid', 'Report', `Your ${mName(rm)} report is ready`, 'See what improved, what slipped and what to fix next month. It takes five minutes.', 'Open report', 'report-' + rm.replace('-', ''));
  const wm = dom >= dim - 2 ? monthOf(today) : dom <= 3 ? monthOf(addMonths(today, -1)) : null; if (wm && !live(D.body_metrics).some((b) => b.photo && (monthOf(b.date) === wm || b.date >= today.slice(0, 8) + '01'))) push('checkin-' + wm, 'mid', 'Body', `${mName(wm)} weigh-in and photo`, 'Same light, same spot, same time of day as last month.', 'Do it now', 'fitness');
  const vit = vitamins(D, today).filter((v) => !v.taken && toMin(v.s.time ?? '09:00') <= nowMin); if (vit.length) push('vitamins', nowMin - toMin(vit[0].s.time ?? '09:00') > 120 ? 'mid' : 'info', 'Nutrition', `Take your ${vit.length === 1 ? vit[0].s.name : `${vit.length} vitamins`}`, vit.map((v) => `${v.s.name}${v.s.dose ? ', ' + v.s.dose : ''} (${v.s.with_food})`).slice(0, 3).join('; '), 'Tick them off', 'nutrition');
  const low_ = vitamins(D, today).filter((v) => v.s.stock !== null && v.s.stock !== undefined && v.s.stock <= 5); if (low_.length) push('vit-stock-' + low_[0].s.id, 'info', 'Nutrition', `${low_[0].s.name} is running out`, `${low_[0].s.stock} left.`, 'See vitamins', 'nutrition');
  const h2o = water(D, today, nowMin, S); if (live(D.water_logs).length && h2o.behind >= 600 && nowMin < 22 * 60) push('water', 'info', 'Nutrition', `You are ${(h2o.behind / 1000).toFixed(1)} L behind on water`, `${(h2o.ml / 1000).toFixed(2)} of ${h2o.target / 1000} L so far. Sip it over the next few hours, not all at once.`, 'Log water', 'nutrition');
  const low = live(D.work_sessions).filter((x) => x.date >= weekStart(today) && x.date <= today), all = sum(low, (x) => sessionMinutes(x, D, now)), adm = sum(low.filter((x) => x.kind === 'admin' || x.kind === 'other' || by(D.tasks, x.task_id)?.priority === 'P4'), (x) => sessionMinutes(x, D, now)); if (all > 300 && adm / all > 0.4) push('low-value', 'mid', 'Time', `${Math.round((adm / all) * 100)}% of this week went to low-priority work`, `${dur(adm)} on admin and minor tasks.`, 'See where time went', 'time');
  live(D.goals).filter((g) => g.status === 'active').map((g) => ({ g, pace: goalPace(g, goalProgress(D, g), today) })).filter((x) => x.pace !== null && x.pace < -0.2).slice(0, 2).forEach(({ g, pace }) => push('goal-' + g.id, 'info', 'Goals', `“${g.title}” is behind`, `${Math.round(-pace! * 100)} points behind where the calendar says it should be.`, 'Open goal', 'goals'));
  if (live(D.habits).some((h) => h.active && h.source === 'run') && !doneDays(D, 'run').has(today) && nowMin >= 16 * 60 && (!trainingToday(D, today).any || trainingToday(D, today).rows.some((x) => x.p.type === 'Run'))) push('run', 'info', 'Body', 'No run yet today', 'Ten easy minutes keeps the chain. If something hurts, walk it instead.', 'Log a run', 'fitness');
  const hidden = new Set(live(D.dismissals).filter((x) => x.until >= today).map((x) => x.key)), rank = { high: 0, mid: 1, info: 2 };
  return A.filter((a) => !hidden.has(a.key)).sort((x, y) => rank[x.level] - rank[y.level]);
}

/* ---------- daily plan ---------- */
export interface Block { start: string; minutes: number; title: string; kind: string; task_id: string | null }
/** Fits the highest-ranked tasks around appointments, leaving slack. Sales goes first because it is what gets skipped. */
export function draftPlan(D: Data, today: string, nowMin: number, S = settings(D)): { blocks: Block[]; skipped: Row[]; capacity: number; used: number } {
  const from = Math.max(toMin(S.day_start), Math.ceil((nowMin + 5) / 15) * 15), end = toMin(S.day_end), blocks: Block[] = [], busy: [number, number][] = live(D.events).filter((e) => e.date === today).map((e) => [toMin(e.start), toMin(e.start) + e.minutes]);
  const free = (s: number, n: number) => !busy.some(([a, b]) => s < b && s + n > a);
  const place = (n: number, at: number, limit: number) => { for (let s = Math.max(from, at); s + n <= limit; s += 15) if (free(s, n)) { busy.push([s, s + n]); return s; } return null; };
  const put = (title: string, kind: string, n: number, at: number, limit = end, task_id: string | null = null) => { const s = place(n, at, limit); if (s !== null) blocks.push({ start: hm(s), minutes: n, title, kind, task_id }); return s !== null; };
  if (!salesDay(D, today, S).done && S.workdays.includes(weekday(today))) put('Sales: ' + salesDay(D, today, S).items.filter((i) => i.left).map((i) => `${i.left} ${i.kind.toLowerCase()}`).join(', '), 'sales', 60, toMin(S.sales_block));
  if (live(D.habits).some((h) => h.active && h.source === 'run') && !live(D.workouts).some((w) => w.date === today && w.type === 'Run')) put('Run (easy pace counts)', 'fitness', 30, from, 23 * 60);
  if (!live(D.workouts).some((w) => w.date === today && isSession(w))) { const p = live(D.training_plans).find((x) => x.type !== 'Run' && x.weekday === ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][weekday(today)]), wk = live(D.workouts).filter((w) => w.date >= weekStart(today) && isSession(w)).length; if (p || wk < S.workouts_per_week) put(p ? `Train: ${p.name}` : 'Train', 'fitness', 75, toMin(S.workout_time), 23 * 60); }
  put('Read and journal', 'growth', 30, toMin(S.growth_time), 24 * 60 - 15);
  const mid = 13 * 60 + 30; if (from <= mid) put('Lunch', 'break', 45, mid, 16 * 60);
  const capacity = Math.round(Math.max(0, end - from - sum(busy, ([a, b]) => Math.max(0, Math.min(b, end) - Math.max(a, from)))) * S.capacity); let used = 0; const skipped: Row[] = [];
  for (const { task: t } of rankTasks(D, today, nowMin, S)) { const n = Math.min(120, Math.max(15, Math.ceil((t.estimate_min || 30) / 15) * 15)); if (used + n > capacity || !put(t.title, 'task', n, from, end, t.id)) { skipped.push(t); continue; } used += n; }
  return { blocks: blocks.sort((a, b) => (a.start < b.start ? -1 : 1)), skipped, capacity, used };
}

export const nextOccurrence = (day: string, r: string) => (r === 'daily' ? addDays(day, 1) : r === 'weekdays' ? addDays(day, weekday(day) === 4 ? 3 : weekday(day) === 5 ? 2 : 1) : r === 'weekly' ? addDays(day, 7) : addMonths(day, 1));
export const nextDue = (p: Row) => { const n = addMonths(p.due_date, p.repeats === 'yearly' ? 12 : 1); if (p.repeats !== 'monthly' || !p.day) return n; const m = n.slice(0, 8), last = +addDays(addMonths(m + '01', 1), -1).slice(8); return m + String(Math.min(p.day, last)).padStart(2, '0'); };

/* ---------- fitness ---------- */
export function personalRecords(D: Data) {
  const m = new Map<string, { exercise: string; weight: number; reps: number; date: string }>();
  for (const s of live(D.workout_sets)) { const w = by(live(D.workouts), s.workout_id); if (!w || !s.weight) continue; const k = s.exercise.trim().toLowerCase(), p = m.get(k); if (!p || s.weight > p.weight || (s.weight === p.weight && s.reps > p.reps)) m.set(k, { exercise: s.exercise, weight: s.weight, reps: s.reps, date: w.date }); }
  return [...m.values()].sort((a, b) => (a.date < b.date ? 1 : -1));
}

/* ---------- facts for Claude ---------- */
export type Mode = 'chat' | 'report' | 'brief' | 'week' | 'month' | 'sort' | 'breakdown' | 'purchase' | 'finance' | 'journal' | 'content' | 'book' | 'sales' | 'lesson' | 'nutrition' | 'reel' | 'trends';
/** A written digest of real figures. Journal text is left out unless `journal` is true, and private entries never leave. */
export function facts(D: Data, now: Date, opt: { journal?: boolean } = {}): string {
  const S = settings(D), today = dayOf(now), nowMin = minuteOf(now), month = monthOf(today), L: string[] = [], sc = dayScore(D, today, S, +now), p = personal(D, month), b = business(D, month, today), pos = position(D), sl = salesSummary(D, today), c = contentSummary(D, today, S), ws = weekStart(today), mins = minutesByDay(D, +now), co = (id: string) => by(D.companies, id)?.name ?? 'none';
  L.push(`TODAY ${today} (${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'][weekday(today)]}), time ${hm(nowMin)}. Working day ${S.day_start}–${S.day_end}, target ${dur(S.target_min)}.`);
  L.push(`DAY SCORE ${sc.score}/100: ${sc.parts.map((x) => `${x.name} ${x.text}`).join('; ')}.`);
  const o = openSession(D); L.push(o ? `PUNCHED IN since ${hm(minuteOf(o.started_at))}${openBreak(D, o) ? ' (on a break)' : ''}, working on ${by(D.tasks, o.task_id)?.title ?? o.kind}.` : 'NOT punched in.');
  const open = rankTasks(D, today, nowMin, S).slice(0, 40); L.push(`OPEN TASKS (${live(D.tasks).filter(isOpen).length} in total, ranked):`); open.forEach(({ task: t }) => L.push(`- [${t.id}] ${t.title} | ${co(t.company_id)} | ${t.priority} impact ${t.impact} | ${t.kind} | due ${t.due_date ?? 'none'} | est ${t.estimate_min}m | postponed ${t.postpone_count}×`));
  live(D.tasks).filter((t) => t.status === 'blocked' || t.status === 'deferred').slice(0, 15).forEach((t) => L.push(`- [${t.id}] ${t.title} | ${t.status}${t.blocked_reason ? ': ' + t.blocked_reason : ''}`));
  const post = live(D.postponements).filter((x) => x.date >= addDays(today, -30)); if (post.length) L.push(`POSTPONED ${post.length} times in 30 days. Reasons: ${post.slice(-12).map((x) => x.reason || 'none given').join('; ')}`);
  L.push(`COMPANIES AND AREAS: ${live(D.companies).map((x) => `${x.name} [${x.id}]`).join(', ')}`);
  L.push(`WORK THIS WEEK: ${dur(sum(range(ws, 7), (d) => mins.get(d) ?? 0))}. By type: ${timeBreakdown(D, ws, today, 'kind', +now).map((x) => `${x.name} ${dur(x.min)}`).join(', ') || 'nothing tracked'}.`);
  L.push(`SALES: today ${sc.sales.items.map((i) => `${i.kind} ${i.n}/${i.target}`).join(', ')}. Pipeline ${sl.open.length} open leads worth ${rs(sl.pipeline)}, weighted ${rs(sl.weighted)}. Follow-ups due ${sl.due.length}. Won this month ${sl.won.length} (${rs(sl.wonValue)}). ${sl.idleDays === null ? 'No sales activity ever logged.' : `Last activity ${sl.idleDays} days ago.`}`);
  sl.open.slice(0, 20).forEach((l) => L.push(`- lead [${l.id}] ${l.name}${l.company ? ' at ' + l.company : ''} | ${l.stage} | ${rs(l.value)} | next follow-up ${l.next_follow_up ?? 'none'} | last contact ${l.last_touch ?? 'never'}`));
  L.push(`PERSONAL MONEY ${month}: income ${rs(p.income)} (salary from business ${rs(p.salary)}, other ${rs(p.other)}), spent ${rs(p.expenses)}, net ${rs(p.net)}, impulse purchases ${rs(p.impulse)}. By category: ${p.byCat.slice(0, 10).map((x) => `${x.name} ${rs(x.amount)}`).join(', ') || 'none'}.`);
  L.push(`BUDGETS: ${budgets(D, today, S).map((x) => `${x.name} ${rs(x.spent)}/${rs(x.limit)} per ${x.b.period}`).join('; ') || 'none set'}.`);
  L.push(`BUSINESS MONEY ${month}: earned ${rs(b.earned)} (invoiced ${rs(b.invoiced)}), collected ${rs(b.collected)}, costs ${rs(b.costs)} (employees ${rs(b.employees)}, freelancers ${rs(b.freelancers)}), profit ${rs(b.profit)}, owner pay ${rs(b.ownerPay)}, cash flow ${rs(b.cashFlow)}, clients owe ${rs(b.receivable)}.`);
  const mr = mrrPath(D, today); L.push(`MRR ${rs(mr.now)} from ${mr.count} retainers (a month ago ${rs(mr.last)}).${mr.next ? ` Next step ${rs(mr.next)}: ${rs(mr.gap)} to go${mr.clients ? `, about ${mr.clients} more clients at his current average of ${rs(mr.avg)}` : ''}.` : ''} His target is 8 figures a month (₹1 crore), starting with 6.`);
  const cl = clientSummary(D, today, +now), zs = sleepSummary(D, today, S);
  L.push(`WEEKLY TRAINING PLAN: ${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `${d} ${live(D.training_plans).filter((p) => p.weekday === d).map((p) => p.type).join(' + ') || 'rest'}`).join(', ')}.`);
  L.push(`CLIENTS: ${cl.map((x) => `${x.c.name} [${x.c.id}] ${x.c.status}, ${dur(x.week)} this week, ${x.open.length} open tasks${x.owed ? `, owes ${rs(x.owed)}` : ''}${x.mrr ? `, ${rs(x.mrr)} a month` : ''}`).join('; ') || 'none added'}.`);
  L.push(`SLEEP (he logs it by tapping; cycles are estimates, nothing measures them): target ${dur(S.sleep_min)}, bed ${S.bedtime}, up ${S.wake_time}. Last night ${zs.last ? dur(zs.last.min) : 'not logged'}. ${zs.week.length ? `${zs.week.length} nights logged in 7 days, average ${dur(zs.avg!)}, usual bedtime ${zs.bed}, short by ${dur(zs.debt)}, ${zs.onTime} on time` : 'No nights logged this week'}.`);
  { const mv = moveState(D, today, +now, S); L.push(`BREAKS TODAY: ${mv.breaks} real breaks, walked ${dur(mv.walked)} of ${dur(S.walk_min)}, longest stretch without getting up ${dur(mv.longest)}, now at it for ${dur(mv.sitting)}. ${mv.sinceOff} working days since a day off.`); }
  L.push(`BALANCES: ${pos.accounts.map((a) => `${a.r.name} (${a.r.ledger}) ${rs(a.bal)}`).join(', ') || 'no accounts set up'}. Due in 30 days: ${upcoming(D, today).map((x) => `${x.name} ${rs(x.amount)} on ${x.due_date}`).join(', ') || 'nothing recorded'}.`);
  L.push(`CONTENT: ${c.ideas} ideas, ${c.scripts} scripts, ${c.scheduled.length} scheduled, ${c.week}/${c.target} published this week. Pillars: ${live(D.pillars).map((x) => `${x.name} [${x.id}]`).join(', ') || 'none'}.`);
  const ig = igSummary(D, today, S); L.push(`INSTAGRAM @${S.ig_handle}: ${ig.last ? `${ig.last.followers} followers on ${ig.last.date}${ig.week ? `, ${ig.week.by >= 0 ? '+' : ''}${ig.week.by} since ${ig.week.since}` : ''}, reach ${ig.last.reach ?? 'unknown'}, views ${ig.last.views ?? 'unknown'}` : 'no numbers recorded'}. Niche: ${S.niche}. Reels in progress: ${activeReels(D).map((r) => `${r.c.title} [${r.c.id}] ${r.done}/${r.total}, next ${r.next?.step}`).join('; ') || 'none'}. Shots left: ${shootList(D).length}. Hook types by median views on his own posts: ${hookResults(D).map((h) => `${h.kind} ${h.median} (${h.n} posts)`).join(', ') || 'no results yet'}. Best posts: ${live(D.content_items).map((c) => ({ c, m: latestMetrics(D, c.id) })).filter((x) => x.m?.views).sort((a, b) => b.m!.views - a.m!.views).slice(0, 5).map((x) => `${x.c.title} (${x.m!.views} views)`).join(', ') || 'none recorded'}.`);
  L.push(`GOALS: ${live(D.goals).filter((g) => g.status === 'active').slice(0, 15).map((g) => `${g.title} [${g.id}] ${Math.round(goalProgress(D, g) * 100)}%${g.target_value ? ` (${goalValue(D, g)} of ${g.target_value} ${g.unit ?? ''})` : ''} by ${g.target_date ?? 'no date'}`).join('; ') || 'none set'}.`);
  L.push(`HABITS: ${live(D.habits).filter((h) => h.active).map((h) => { const x = habitState(D, h, today, S, +now); return `${h.name} ${x.week}/${h.target} this week, streak ${x.current} ${x.unit}`; }).join('; ') || 'none set'}.`);
  L.push(`TRAINING this week: ${live(D.workouts).filter((w) => w.date >= ws).map((w) => `${w.type} ${w.minutes}m`).join(', ') || 'none'}. READING: ${live(D.books).filter((x) => x.status === 'Reading').map((x) => `${x.title} p.${x.current_page}/${x.total_pages ?? '?'}`).join(', ') || 'no book in progress'}.`);
  const w2 = water(D, today, nowMin, S), pr = protein(D, today, S), days7 = range(addDays(today, -6), 7); L.push(`NUTRITION today: water ${w2.ml}/${w2.target} ml, protein ${pr.g}/${pr.target} g${pr.unknown ? ` (${pr.unknown} meals without a protein figure)` : ''}, vitamins ${vitamins(D, today).map((v) => `${v.s.name} ${v.taken ? 'taken' : 'not taken'}`).join(', ') || 'none set up'}. Weight ${weightNow(D) ?? 'not recorded'} kg. Last 7 days: water ${days7.map((d) => water(D, d, 1440, S).ml).join('/')} ml, protein ${days7.map((d) => protein(D, d, S).g).join('/')} g. ${foodLine(D, today)}Recent meals: ${live(D.meals).filter((m) => m.date >= days7[4]).map((m) => `${m.date} ${m.kind}: ${m.what} (${m.source}${m.protein_g ? `, ${m.protein_g} g protein` : ''})`).slice(-20).join('; ') || 'none logged'}.`);
  L.push(`APPOINTMENTS next 7 days: ${live(D.events).filter((e) => e.date >= today && e.date <= addDays(today, 7)).map((e) => `${e.date} ${e.start} ${e.title}`).join('; ') || 'none'}.`);
  L.push(`NEEDS ATTENTION: ${alerts(D, today, nowMin, S, +now).slice(0, 10).map((a) => a.title).join('; ') || 'nothing flagged'}.`);
  if (opt.journal) { const js = live(D.journal_entries).filter((j) => !j.private && journalWritten(j)).sort((a, b) => (a.date < b.date ? 1 : -1)).slice(0, 30); L.push(`JOURNAL (shared by the owner for this request, ${js.length} entries):`); js.forEach((j) => L.push(`${j.date}${j.written_at ? ' ' + hm(minuteOf(j.written_at)) : ''} mood ${j.mood ?? '?'}: ${[j.title, plain(j.body), ...JOURNAL_QS.map((q) => j[q] && `${q.slice(2)}: ${j[q]}`)].filter(Boolean).join(' / ').slice(0, 1500)}`)); }
  return L.join('\n');
}
export { hrs };
