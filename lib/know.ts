/** What the portal knows out of the box: lessons, the word list and the Mindroom’s documented ideas. */
import { ALL, WORDS } from './academy';
import { GLOSSARY } from './lessons';
import { MINDS } from './minds';
import { clean, keysOf } from './words';

export interface Piece { title: string; text: string; from: string; go: string; head: Set<string>; body: Set<string>; name: string[]; also: string }
/** Other words people use for the same subject. */
const ALSO: Record<string, string> = { com1: 'answer question point update', com3: 'speak clearly slow slowly fast pace filler fillers confidence', com7: 'first call meeting new client questions ask', com8: 'negotiate negotiation discount cheaper price objection expensive', com9: 'late payment remind payment ask client pay money', com10: 'quote quotation', com11: 'case study', com12: 'present presentation pitch intro introduce', com13: 'angry client feedback employee conflict fire', com14: 'persuade convince', biz1: 'advance milestone payment terms contract', biz2: 'package service sell', biz3: 'monthly recurring retainer convert', biz4: 'niche ideal customer target', biz5: 'cold email message get more clients new clients leads outreach', biz6: 'no reply ghosted', biz7: 'instagram linkedin post ideas what to post', biz8: 'developer', biz9: 'prioritise prioritize priority which project first', biz10: 'validate idea startup', fin9: 'hire hiring first employee salary', fin12: 'save saving invest investing start', psy1: 'procrastinate procrastination procrastinating lazy avoid', psy4: 'build trust client', psy6: 'focus focused concentrate distracted distraction phone deep work', psy7: 'remember memory study read', psy8: 'discipline disciplined consistent consistency routine build', psy9: 'decision decisions mistake', psy10: 'angry anger calm stress', mat3: 'how many messages proposals needed' };
let made: { list: Piece[]; w: (k: string) => number } | null = null;
function index() {
  if (made) return made; const list: Piece[] = [], add = (title: string, text: string, from: string, go: string, head: string, body = text, also = '') => list.push({ title, text, from, go, head: new Set(keysOf(head)), body: new Set(keysOf(body)), name: keysOf(title), also: ` ${also} ` });
  for (const l of ALL) if (l.body) add(l.title, l.body, `your Academy lesson “${l.title}”`, `academy-${l.id}`, `${l.title} ${l.goal} ${l.module} ${ALSO[l.id] ?? ''}`, l.body, ALSO[l.id]);
  for (const [w, mean, ex] of WORDS) add(w, `**${w[0].toUpperCase() + w.slice(1)}** means ${mean}.\n\n“${ex}”`, 'your word list', 'academy-words', `${w} meaning define`, mean);
  for (const m of MINDS) add(m.name, `${m.known}.\n\n${m.ideas.map((i) => `- ${i}`).join('\n')}\n\n**Habit to borrow:** ${m.habit.name}. ${m.habit.how}`, `the Mindroom, based on ${m.from}`, 'mindroom', m.name, `${m.ideas.join(' ')} ${m.habit.name} ${m.habit.how} ${m.known}`);
  const n = new Map<string, number>(); for (const p of list) for (const k of new Set([...p.head, ...p.body])) n.set(k, (n.get(k) ?? 0) + 1);
  return (made = { list, w: (k) => Math.log(1 + (list.length + 1) / ((n.get(k) ?? 0) + 0.3)) });
}
const LOOSE = new Set(['fixed', 'variable', 'design', 'working', 'net', 'gross', 'operating', 'break', 'call', 'credit', 'discovery', 'scope', 'even', 'conversion', 'burn', 'accounts', 'compound', 'profit', 'margin', 'rate', 'cost', 'score', 'system', 'capital', 'interest', 'creep', 'of work', 'flow', 'cash']);
const terms = new Map(GLOSSARY.flatMap(([w, mean]) => { const name = w; return [...new Set([w, ...variants(w)])].map((x) => [x, { name, mean }] as const); }));
function variants(w: string) { const p = w.split(' '); return [p[0], p.slice(1).join(' '), p.length === 2 && p[0].startsWith(p[1].slice(0, 4)) ? p[1] : ''].filter((x) => x.length > 1 && !LOOSE.has(x)); }
/** “What is a retainer?” answered from the glossary or word list, only when the whole question is that one term. */
export function define(question: string): { text: string; from: string } | null {
  const q = question.toLowerCase().replace(/[’'?.!,“”"]/g, '').replace(/[\s-]+/g, ' ').trim(), m = /^(?:what (?:is|are|does|do)|whats|define|explain|meaning of|what is the meaning of|tell me about)\s+(?:an?\s+|the\s+)?(.+?)(?:\s+(?:mean|means|stand for|in business|in simple words))?$/.exec(q), t = (m?.[1] ?? '').trim(); if (!t) return null;
  const g = terms.get(t) ?? terms.get(t.replace(/s$/, '')); if (g) return { text: `**${t.length < 5 ? t.toUpperCase() : t[0].toUpperCase() + t.slice(1)}:** ${g.mean}`, from: 'the built-in glossary' };
  const w = WORDS.find((x) => x[0] === t || x[0] === t.replace(/s$/, '')); return w ? { text: `**${w[0][0].toUpperCase() + w[0].slice(1)}** means ${w[1]}.\n\n“${w[2]}”`, from: 'your word list' } : null;
}
const ASKS = new Set(['meaning', 'mean', 'define', 'definition', 'explain', 'teach', 'word', 'tip', 'tips', 'advice', 'difference', 'understand', 'handle', 'does']);
/** The one or two paragraphs that hold the question’s words, rather than the whole lesson. */
const cut = (text: string, ks: string[], top: boolean) => { const ps = text.split(/\n\n+/); if (text.length < 700) return text; if (top) { let out = ps[0], j = 1; while (out.length < 620 && j < ps.length) out += '\n\n' + ps[j++]; return out; } const sc = ps.map((p, i) => ({ i, n: keysOf(p).filter((k) => ks.includes(k)).length })), best = sc.reduce((a, b) => (b.n > a.n ? b : a)); let i = best.n ? best.i : 0, out = ps[i], j = i + 1; while (out.length < 420 && j < ps.length) out += '\n\n' + ps[j++]; return out; };
export function lookUp(question: string): { text: string; from: string; go: string; title: string } | null {
  const { list, w } = index(), ks = keysOf(question).filter((k) => !ASKS.has(k)), raws = clean(question).split(' ').filter((x) => x.length > 4 && !ASKS.has(x)); if (!ks.length || (ks.includes('most') && ks.length < 3)) return null; const all = ks.reduce((n, k) => n + w(k), 0);
  const hits = list.map((p) => { const h = ks.filter((k) => p.head.has(k)), b = ks.filter((k) => !p.head.has(k) && p.body.has(k)); return { p, h: h.length, s: (h.reduce((n, k) => n + w(k), 0) + 0.8 * b.reduce((n, k) => n + w(k), 0)) / all + (p.name.length ? (0.1 * p.name.filter((k) => ks.includes(k)).length) / p.name.length : 0) + (raws.some((r) => ` ${clean(p.title)} `.includes(` ${r} `)) ? 0.15 : 0) + (raws.some((r) => p.also.includes(` ${r} `)) ? 0.12 : 0) }; }).filter((x) => x.s >= (x.h ? 0.72 : 0.78) && (x.h > 0 || ks.length >= 3)).sort((a, b) => b.s - a.s || b.h - a.h);
  const t = hits[0]?.p; return t ? { title: t.title, text: cut(t.text, ks, hits[0].h > 0), from: t.from, go: t.go } : null;
}
export const knownWords = () => new Set(index().list.flatMap((p) => [...p.head, ...p.body]));
/** Someone from the Mindroom, when the question names them. */
export const mindIn = (question: string) => { const q = ` ${question.toLowerCase()} `, m = MINDS.find((x) => q.includes(` ${x.name.toLowerCase().split(' ').at(-1)!} `) || q.includes(` ${x.name.toLowerCase()} `)); return m ? index().list.find((p) => p.title === m.name && p.go === 'mindroom') ?? null : null; };
