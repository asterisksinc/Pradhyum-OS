/** Facts you taught the portal, and the rules for finding them again. Everything happens on your own records; nothing is sent anywhere. */
import type { Data, Row } from '../schema/entities';
import { live } from './engine';
import { clean, keysOf } from './words';

export const TOPICS_MEM = ['Business', 'Clients', 'Sales', 'Brand and design', 'Money', 'Me', 'Health', 'Learning', 'Other'] as const;
/** Things that must never sit in a question-and-answer list, however handy it would be. */
export function secretIn(text: string): string | null {
  const t = text.toLowerCase(), digits = t.replace(/(?<=\d)[\s-](?=\d)/g, '');
  if (/\b(password|passcode|passwd|pwd|otp|cvv|cvc|upi pin|atm pin|mpin|pin (is|code|number)|secret key|api key|private key|seed phrase|recovery code|token)\b/.test(t)) return 'passwords, PINs and keys';
  if (/\b(sk|ghp|xox[bp]|AKIA)[-_][A-Za-z0-9]{12,}/.test(text)) return 'passwords, PINs and keys';
  if (/(^|\D)\d{13,19}(\D|$)/.test(digits) || (/\b(account|a\/c|acct)\b/.test(t) && /(^|\D)\d{9,18}(\D|$)/.test(digits))) return 'card and bank account numbers';
  if (/(^|\D)[2-9]\d{11}(\D|$)/.test(digits) || /\b[A-Z]{5}\d{4}[A-Z]\b/.test(text) || /\b(aadhaar|aadhar|passport) ?(number|no)?\b.*\d{4}/.test(t)) return 'government ID numbers';
  return null;
}
/** “Remember that X is Y”, “note: X = Y”, “save this: …”. */
export function teachIn(text: string): { question: string; answer: string } | null {
  const m = /^\s*(?:please\s+)?(?:remember|note|save|learn|memorise|memorize|keep in mind)\b(?:\s+(?:that|this|down))?\s*[:,-]?\s*([\s\S]+)$/i.exec(text); if (!m) return null; const body = m[1].trim(); if (body.length < 3) return null;
  const pair = /^([^=\n]{2,200}?)\s*(?:=|=>|->)\s*([\s\S]+)$/.exec(body) ?? /^([^\n?]{2,200}\?)\s*([\s\S]+)$/.exec(body); if (pair) return { question: pair[1].trim().slice(0, 290), answer: pair[2].trim().slice(0, 4000) };
  const s = /^(.{2,120}?)\s+(?:is|are|was|were|means|costs|has|have|lives|likes|wants|uses|comes|starts|pays)\s+/i.exec(body); return { question: (s ? s[1] : body).slice(0, 290), answer: body[0].toUpperCase() + body.slice(1, 4000) };
}
/** One fact a line: “question = answer”. Lines without an equals sign are kept whole. */
export const manyIn = (text: string) => text.split('\n').map((l) => l.replace(/^\s*(?:[-*•]|\d+[.)])\s+/, '').trim()).filter((l) => l.length > 3).map((l) => teachIn('remember ' + l)!).filter(Boolean);

interface Entry { m: Row; q: Set<string>; a: Set<string> }
const cache = new WeakMap<object, { list: Entry[]; w: (k: string) => number }>();
function index(D: Data) {
  const rows = D.memories ?? []; const old = cache.get(rows); if (old) return old;
  const list = live(rows).map((m) => ({ m, q: new Set(keysOf(`${m.question} ${m.words ?? ''}`)), a: new Set(keysOf(m.answer)) })), n = new Map<string, number>(); for (const e of list) for (const k of new Set([...e.q, ...e.a])) n.set(k, (n.get(k) ?? 0) + 1);
  const made = { list, w: (k: string) => Math.log(1 + (list.length + 1) / ((n.get(k) ?? 0) + 0.5)) }; cache.set(rows, made); return made;
}
export interface Found { m: Row; score: number; exact: boolean }
/** Scores every stored fact by how many of the question’s own words it holds, rare words counting most. A word the store has never seen pulls the score down, so a near miss stays a miss. */
export function recall(D: Data, question: string, extra: string[] = []): Found[] {
  const { list, w } = index(D), ks = keysOf(question).filter((k) => !extra.includes(k)); if (!ks.length || !list.length) return [];
  const all = ks.reduce((n, k) => n + w(k), 0), cq = clean(question);
  return list.map(({ m, q, a }) => { const inQ = ks.filter((k) => q.has(k)), inA = ks.filter((k) => !q.has(k) && a.has(k)), cov = (inQ.reduce((n, k) => n + w(k), 0) + 0.75 * inA.reduce((n, k) => n + w(k), 0)) / all, mine = keysOf(m.question), back = mine.length ? mine.filter((k) => ks.includes(k)).length / mine.length : 0; return { m, score: inQ.length ? cov : cov * 0.6, exact: clean(m.question) === cq || (ks.length > 1 && cov > 0.98 && back >= 0.99), back }; })
    .filter((x) => x.score >= 0.62).sort((x, y) => Number(y.exact) - Number(x.exact) || y.score - x.score || y.back - x.back).map(({ m, score, exact }) => ({ m, score, exact }));
}
/** Every word the store knows, so a typing slip can be matched to it. */
export const vocabulary = (D: Data) => new Set(index(D).list.flatMap((e) => [...e.q, ...e.a]));
