/** Learning state. A lesson counts only when its exercise is written and its quiz is passed; a track only when its test is passed too. */
import type { Data, Row } from '../schema/entities';
import { ALL, PATH, TRACKS, WATCH, type Lesson, type Quiz, type Watch } from './academy';
import { live, salesDay, settings, streak } from './engine';
import { addDays, diffDays, weekday, weekStart } from './time';

export const PASS = 67, TEST_PASS = 80, EXERCISE_MIN = 40, REVIEW_AFTER = 7;
export type FullLesson = (typeof ALL)[number];
/** The lesson with its text: written in the app, or saved after Claude wrote it. */
export function lessonOf(D: Data, id: string): (FullLesson & { generated: boolean }) | null {
  const l = ALL.find((x) => x.id === id); if (!l) return null; if (l.body) return { ...l, generated: false };
  const w = live(D.lessons).filter((x) => x.lesson === id).sort((a, b) => ((a.created_at ?? '') < (b.created_at ?? '') ? 1 : -1))[0]; if (!w) return { ...l, generated: false };
  try { return { ...l, ...checkLesson(JSON.parse(w.content)), generated: true }; } catch { return { ...l, generated: false }; }
}
/** Text from a web-backed answer is checked before it is saved or shown. Links must be https. */
export function checkLesson(x: any): Pick<Lesson, 'body' | 'ex' | 'quiz' | 'src'> {
  const s = (v: unknown, n: number) => (typeof v === 'string' ? v.trim().slice(0, n) : ''), quiz: Quiz[] = (Array.isArray(x?.quiz) ? x.quiz : []).map((q: any) => ({ q: s(q?.q, 300), o: (Array.isArray(q?.o) ? q.o : []).map((o: unknown) => s(o, 200)).filter(Boolean).slice(0, 4), a: Number(q?.a), why: s(q?.why, 300) })).filter((q: Quiz) => q.q && q.o.length >= 2 && Number.isInteger(q.a) && q.a >= 0 && q.a < q.o.length).slice(0, 5);
  const src = (Array.isArray(x?.src) ? x.src : []).map((r: any) => ({ t: s(r?.t, 200), u: /^https:\/\/[^\s"'<>]+$/.test(r?.u ?? '') ? r.u : undefined, k: ['Peer-reviewed', 'University', 'Practitioner', 'Official', 'Classic'].includes(r?.k) ? r.k : 'Practitioner' })).filter((r: any) => r.t).slice(0, 5);
  const out = { body: s(x?.body, 6000), ex: s(x?.ex, 800), quiz, src }; if (out.body.length < 200 || !out.ex || quiz.length < 2) throw new Error('That lesson came back incomplete. Try again.'); return out;
}
export const progressOf = (D: Data, id: string): Row | undefined => live(D.learning).find((x) => x.lesson === id);
export const isDone = (D: Data, id: string) => !!progressOf(D, id)?.done_on;
/** A video lesson has no quiz: what counts is the practice you did and wrote up. */
export const canFinish = (r: { score?: number | null; answer?: string | null } | undefined, video = false) => (video || (r?.score ?? 0) >= PASS) && (r?.answer ?? '').trim().length >= EXERCISE_MIN;

export function trackState(D: Data, id: string) {
  const t = TRACKS.find((x) => x.id === id)!, ls = t.modules.flatMap((m) => m.lessons), done = ls.filter((l) => isDone(D, l.id)), test = progressOf(D, 'test:' + id), all = done.length === ls.length, score = test?.score ?? null, practice = ls.every((l) => l.video);
  return { practice, t, total: ls.length, done: done.length, all, score, complete: all && (practice || (score ?? 0) >= TEST_PASS), next: ls.find((l) => !isDone(D, l.id)) ?? null };
}
/** Ten questions drawn evenly across the lessons of a track. The same attempt number always gives the same test. */
export function trackTest(D: Data, id: string, attempt = 0, n = 10): Quiz[] {
  const qs = trackState(D, id).t.modules.flatMap((m) => m.lessons).flatMap((l) => lessonOf(D, l.id)?.quiz ?? []), out: Quiz[] = []; let seed = attempt * 7919 + 13; const pool = [...qs];
  while (pool.length && out.length < n) { seed = (seed * 1103515245 + 12345) % 2147483648; out.push(pool.splice(seed % pool.length, 1)[0]); } return out;
}
export const nextLesson = (D: Data) => PATH.find((id) => !isDone(D, id)) ?? ALL.find((l) => !isDone(D, l.id))?.id ?? null;
export const dueCards = (D: Data, today: string) => live(D.cards).filter((c) => c.due <= today).sort((a, b) => (a.due < b.due ? -1 : 1));
export const reviews = (D: Data, today: string) => live(D.learning).filter((x) => x.done_on && x.review_on && x.review_on <= today && !x.lesson.startsWith('test:'));

export function learningDays(D: Data) { return new Set<string>([...live(D.learning).map((x) => x.done_on), ...live(D.speaking).map((x) => x.date), ...live(D.watched).filter((x) => x.status === 'done').map((x) => x.date), ...live(D.cards).map((x) => x.seen_on)].filter(Boolean)); }
/** What was learned over a stretch of days, for the Academy and the monthly report. */
export function learnSummary(D: Data, from: string, to: string) {
  const inn = (d?: string | null) => !!d && d >= from && d <= to, ls = live(D.learning).filter((x) => inn(x.done_on) && !x.lesson.startsWith('test:')), sp = live(D.speaking).filter((x) => inn(x.date)), wa = live(D.watched).filter((x) => x.status === 'done' && inn(x.date)), days = [...learningDays(D)].filter(inn).length;
  return { lessons: ls.length, days, spoken: sp.length, watched: wa.length, minutes: Math.round(ls.reduce((n, x) => n + (x.minutes ?? 0), 0) + sp.reduce((n, x) => n + (x.seconds ?? 0) / 60, 0) + wa.reduce((n, x) => n + (x.minutes ?? 0), 0)), score: ls.length ? Math.round(ls.reduce((n, x) => n + (x.score ?? 0), 0) / ls.length) : null };
}
/** One slot a day. Saturday is the long one. Past it, more learning is avoidance. */
export const slot = (day: string) => (weekday(day) === 5 ? 120 : 30);
export function learnToday(D: Data, today: string, S = settings(D)) {
  const m = learnSummary(D, today, today).minutes, cap = slot(today), sd = salesDay(D, today, S), owes = S.workdays.includes(weekday(today)) && !sd.done;
  return { minutes: m, cap, full: m >= cap, salesFirst: owes, left: sd.items.filter((i) => i.left).map((i) => `${i.left} ${({ 'Prospect researched': 'prospects', 'Outreach sent': 'messages', 'Follow-up': 'follow-ups' } as Record<string, string>)[i.kind] ?? i.kind.toLowerCase()}`).join(', '), streak: streak(learningDays(D), today, 1), week: learnSummary(D, weekStart(today), today) };
}
/** One pick a day, from sources whose page was opened and checked. It follows what the records say you need. */
export function dailyPick(D: Data, today: string, S = settings(D)): { w: Watch; because: string } | null {
  const seen = new Set(live(D.watched).filter((x) => x.status !== 'picked').map((x) => x.url)), sat = weekday(today) === 5, pool = WATCH.filter((w) => !seen.has(w.u) && (!sat || w.deep)); const list = pool.length ? pool : WATCH.filter((w) => !seen.has(w.u)); if (!list.length) return null;
  const quiet = !live(D.sales_activities).some((a) => a.date > addDays(today, -4) && a.date <= today), stuck = live(D.tasks).some((t) => t.status !== 'done' && t.postpone_count >= 2), need: [string[], string][] = [...(quiet ? [[['Alex Hormozi', 'Communication'], 'Picked because no sales were logged in the last few days.'] as [string[], string]] : []), ...(stuck ? [[['David Goggins', 'Ancient leaders'], 'Picked because you have been postponing something.'] as [string[], string]] : [])];
  const n = Math.abs(diffDays('2026-12-31', today)); if (n % 2 === 0) for (const [cats, because] of need) { const hit = list.filter((w) => cats.includes(w.cat)); if (hit.length) return { w: hit[Math.floor(n / 2) % hit.length], because }; }
  const w = list[n % list.length]; return { w, because: sat ? 'Saturday is for one long, serious session.' : `Today’s subject is ${w.cat.toLowerCase()}.` };
}
export const ROADMAP: { weeks: string; focus: string; drill: string; lesson: string; pass: string }[] = [
  { weeks: '1–2', focus: 'Answer first', drill: 'One topic a day, 45 seconds, answer in the first sentence', lesson: 'com1', pass: '6 recordings' }, { weeks: '3–4', focus: 'Structure on the spot', drill: 'What, so what, now what. Three sentences, then stop', lesson: 'com2', pass: '6 recordings' }, { weeks: '5–6', focus: 'Pace and fillers', drill: 'Repeat each recording once, slower', lesson: 'com3', pass: 'Half the fillers of week 1' }, { weeks: '7–8', focus: 'Discovery calls', drill: 'Role-play five questions before each real call', lesson: 'com7', pass: '4 real calls' }, { weeks: '9–10', focus: 'Price and objections', drill: 'Say your price aloud, then stay silent for five seconds', lesson: 'com8', pass: '3 proposals presented' }, { weeks: '11–13', focus: 'Stories and stage', drill: 'One client story, 60 seconds, to camera', lesson: 'com11', pass: 'One talk or reel, unscripted' }];
export function roadmap(D: Data, today: string, start: string) { const day = start ? Math.max(0, diffDays(start, today)) : 0, i = start ? Math.min(5, Math.floor(day / 14)) : -1, from = start && i >= 0 ? addDays(start, i * 14) : today, done = start ? live(D.speaking).filter((x) => x.date >= from && x.date <= today).length : 0; return { day: day + 1, i, done, over: day >= 90 }; }
