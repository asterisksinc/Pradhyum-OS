/** Everything in food besides protein: energy, carbs, fat, fibre and nine vitamins and minerals. Worked out from the recipe of each food and the Indian Food Composition Tables. */
import { ING } from './ingredients'; import { RECIPES } from './recipes'; import { addDays, range } from './time';
export interface Nutrient { k: string; label: string; unit: string; day?: number; dp: number; why: string; max: number }
/** day: what an adult man doing moderate work needs, ICMR-NIN 2020. Energy, carbs and fat are recorded without a target. */
export const NUTRIENTS: Nutrient[] = [
  { k: 'kcal', label: 'Energy', unit: 'kcal', dp: 0, why: '', max: 4000 }, { k: 'carbs', label: 'Carbs', unit: 'g', dp: 0, why: '', max: 600 }, { k: 'fat', label: 'Fat', unit: 'g', dp: 0, why: '', max: 300 },
  { k: 'fibre', label: 'Fibre', unit: 'g', day: 40, dp: 0, why: 'Digestion, and staying full for longer', max: 120 }, { k: 'iron', label: 'Iron', unit: 'mg', day: 19, dp: 1, why: 'Carries oxygen, so it matters for stamina', max: 100 }, { k: 'calcium', label: 'Calcium', unit: 'mg', day: 1000, dp: 0, why: 'Bones, and muscles tightening', max: 4000 },
  { k: 'magnesium', label: 'Magnesium', unit: 'mg', day: 440, dp: 0, why: 'Muscles, nerves and energy', max: 2000 }, { k: 'zinc', label: 'Zinc', unit: 'mg', day: 17, dp: 1, why: 'Healing and immunity', max: 100 }, { k: 'potassium', label: 'Potassium', unit: 'mg', day: 3500, dp: 0, why: 'Fluid balance and muscles', max: 12000 },
  { k: 'vita', label: 'Vitamin A', unit: 'µg', day: 1000, dp: 0, why: 'Eyes, skin and immunity', max: 40000 }, { k: 'vitc', label: 'Vitamin C', unit: 'mg', day: 80, dp: 0, why: 'Healing, and helps you absorb iron', max: 2000 }, { k: 'folate', label: 'Folate', unit: 'µg', day: 300, dp: 0, why: 'Making new blood cells', max: 4000 }, { k: 'b12', label: 'Vitamin B12', unit: 'µg', day: 2.2, dp: 1, why: 'Nerves and blood. Found only in animal foods', max: 200 },
];
export const MICROS = NUTRIENTS.filter((n) => n.day);
/** What cooking leaves behind, in the same order as NUTRIENTS. Vitamin C and folate suffer the most. */
const KEEP = [1, 1, 1, 1, 1, 1, 0.9, 1, 0.85, 0.9, 0.5, 0.65, 0.85];
const parts = (name: string) => { const r = RECIPES[name]; if (r === undefined) return null; return { raw: r[0] === '!', x: r.replace('!', '').split(',').map((s) => s.trim()).filter(Boolean).map((s) => { const [a, g] = s.split(' '); return [ING[a], Number(g)] as const; }) }; };
const cache = new Map<string, number[] | null>();
/** One unit of a food, in the order of NUTRIENTS. Null when there is no recipe for it. */
export const perUnit = (name: string): number[] | null => { if (!cache.has(name)) { const p = parts(name); cache.set(name, p && NUTRIENTS.map((_, i) => p.x.reduce((n, [v, g]) => n + (v[i] * g) / 100, 0) * (p.raw ? 1 : KEEP[i]))); } return cache.get(name)!; };
export const unitGrams = (name: string) => parts(name)?.x.reduce((n, [, g]) => n + g, 0) || 250;
export const recipeProtein = (name: string) => { const p = parts(name); return p ? p.x.reduce((n, [v, g]) => n + (v[13] * g) / 100, 0) : null; };
export const nutrientsOf = (name: string, units: number) => perUnit(name)?.map((v) => v * units);

/** The totals kept with a meal. miss: foods in it that nobody has figures for. */
export type Tally = Record<string, number>;
const tidy = (v: number) => (v >= 100 ? Math.round(v) : Math.round(v * 100) / 100);
export function tally(items: { n?: number[] }[]): Tally | null { const got = items.filter((i) => i.n); if (!got.length) return null; const t: Tally = {}; NUTRIENTS.forEach((n, i) => { t[n.k] = tidy(got.reduce((a, x) => a + x.n![i], 0)); }); t.miss = items.length - got.length; return t; }
export const pack = (items: { n?: number[] }[]) => { const t = tally(items); return t ? JSON.stringify(t) : null; };
export function unpack(s: unknown): Tally | null { if (typeof s !== 'string' || s[0] !== '{') return null; try { const j = JSON.parse(s); if (!NUTRIENTS.every((n) => typeof j[n.k] === 'number' && Number.isFinite(j[n.k]) && j[n.k] >= 0)) return null; return { ...j, miss: Number(j.miss) || 0 }; } catch { return null; } }
export const show = (n: Nutrient, v: number) => `${v.toLocaleString('en-IN', { maximumFractionDigits: v < 10 ? Math.max(n.dp, 0) : n.dp && v < 100 ? 1 : 0 })} ${n.unit}`;

type M = Record<string, any>;
/** One day, or the usual day over several. Only days with a counted meal are averaged, so a day nobody logged never drags the figure down. */
export function intake(meals: M[], to: string, days = 1) {
  const span = new Set(range(addDays(to, 1 - days), days)), rows = meals.filter((m) => !m.deleted_at && span.has(m.date)), got = rows.map((m) => ({ m, t: unpack(m.nutrients) })), known = got.filter((x) => x.t) as { m: M; t: Tally }[], n = new Set(known.map((x) => x.m.date)).size, v: Tally = {};
  for (const x of NUTRIENTS) v[x.k] = n ? known.reduce((a, r) => a + r.t[x.k], 0) / n : 0;
  return { v, days: n, meals: rows.length, partial: got.filter((x) => !x.t || x.t.miss > 0).length, from: (k: string) => known.filter((x) => x.t[k] > 0).map((x) => ({ what: String(x.m.what), v: x.t[k] })).sort((a, b) => b.v - a.v).slice(0, 3) };
}
const EVERYDAY = ['dal', 'chickpeas', 'rajma', 'curd', 'milk', 'paneer curry', 'spinach curry', 'amaranth curry', 'methi curry', 'bhindi curry', 'carrot curry', 'capsicum curry', 'egg', 'chicken curry', 'fish curry', 'mutton curry', 'soya chunks', 'sprouts', 'ragi malt', 'roti', 'poha', 'oats', 'guava', 'orange', 'papaya', 'banana', 'peanuts', 'pumpkin seeds', 'quinoa', 'sweet potato', 'nuts'];
/** Ordinary foods that hold the most of one nutrient in one normal portion. */
export const richIn = (k: string, n = 5) => { const i = NUTRIENTS.findIndex((x) => x.k === k); return EVERYDAY.map((name) => ({ name, v: perUnit(name)![i] })).filter((x) => x.v > 0).sort((a, b) => b.v - a.v).slice(0, n); };
