import { useState } from 'react';
import { intake, MICROS, NUTRIENTS, richIn, show, type Tally } from '../../lib/nutrients';
import { live } from '../../lib/engine';
import { addDays } from '../../lib/time';
import { useData } from '../store';
import { Bar, Card, Seg } from '../kit';

const MAIN = NUTRIENTS.filter((n) => !n.day), pct = (v: number, day: number) => Math.round((v / day) * 100), num = (v: number) => Math.round(v).toLocaleString('en-IN');
/** The short line under a meal. */
export const mealLine = (t: Tally) => `${num(t.kcal)} kcal, ${num(t.carbs)} g carbs, ${num(t.fat)} g fat, ${num(t.fibre)} g fibre`;

/** What else is in the meal being typed, beside its protein. */
export function MealNutrients({ t }: { t: Tally }) {
  const top = [...MICROS].filter((n) => n.k !== 'fibre').map((n) => ({ n, p: pct(t[n.k], n.day!) })).sort((a, b) => b.p - a.p);
  return <div className="also"><p className="sub">Also in this meal{t.miss ? `, leaving out ${t.miss} food${t.miss > 1 ? 's' : ''} I have no figures for` : ''}</p><dl className="mac">{NUTRIENTS.slice(0, 4).map((n) => <div key={n.k}><dt>{n.label}</dt><dd className="num">{num(t[n.k])} <small>{n.unit}</small></dd></div>)}</dl><ul className="mic">{top.map(({ n, p }) => <li key={n.k}><span>{n.label}</span><span className="num">{show(n, t[n.k])}</span><span className="num dim">{p}%</span></li>)}</ul><p className="hint">The percentage is how much of a full day this meal covers.</p></div>;
}

/** Everything the day's food held besides protein. Open a line to see where it came from. */
export function NutrientCard({ day, isToday }: { day: string; isToday: boolean }) {
  const D = useData(), [span, setSpan] = useState<'day' | 'week'>('day'), [open, setOpen] = useState(''), meals = live(D.meals), done = intake(meals, addDays(day, -1), 7), skip = span === 'week' && isToday && done.days > 0, x = span === 'day' ? intake(meals, day) : skip ? done : intake(meals, day, 7), seen = x.days > 0;
  const lead = !x.meals ? 'Log a meal and this fills itself in.' : !seen ? 'None of these meals could be worked out yet.' : `${span === 'week' ? `An average day, from ${x.days} day${x.days > 1 ? 's' : ''} with meals logged${skip ? '. Today joins in tomorrow, once it is complete' : ''}.` : `From ${x.meals} meal${x.meals > 1 ? 's' : ''}.`}${x.partial ? ` ${x.partial} meal${x.partial > 1 ? 's have' : ' has'} a food I have no figures for, so the real amount is higher.` : ''}`;
  return <Card title="Nutrients from food" right={<Seg label="Period" value={span} on={setSpan} options={[['day', isToday ? 'Today' : 'This day'], ['week', '7-day average']]} />}><div className="pad nutri" style={{ paddingTop: 0 }}><p className="sub">{lead}</p>
    <dl className="mac big">{MAIN.map((n) => <div key={n.k}><dt>{n.label}</dt><dd className="num">{num(x.v[n.k])} <small>{n.unit}</small></dd></div>)}</dl>
    <ul className="nut">{MICROS.map((n) => { const v = x.v[n.k], p = pct(v, n.day!), on = open === n.k, from = on ? x.from(n.k) : []; return <li key={n.k} className={on ? 'on' : ''}><button type="button" aria-expanded={on} onClick={() => setOpen(on ? '' : n.k)}><span className="nm">{n.label}</span><span className="num">{show(n, v)} <span className="dim">of {show(n, n.day!)}</span></span><Bar v={v / n.day!} c={p >= 100 ? 'var(--green)' : 'var(--accent)'} label={`${n.label}, ${p}% of a day`} /></button>
      {on && <div className="more sub"><p>{n.why}. {p}% of a day{p >= 100 ? ', so you are covered.' : '.'}</p>{from.length > 0 && <p><b>Mostly from</b> {from.map((f) => `${f.what} (${show(n, f.v)})`).join(', ')}</p>}<p><b>Good sources, per portion</b> {richIn(n.k).map((r) => `${r.name} (${show(n, r.v)})`).join(', ')}</p></div>}</li>; })}</ul>
    <p className="hint">Estimates for normal portions, from the Indian Food Composition Tables (ICMR-NIN). Daily amounts are ICMR-NIN 2020 for an adult man who is moderately active. This is food only: your vitamin tablets, and any minerals in your protein powder, are not counted. A low bar here is not a diagnosis; a blood test is what shows a real shortage.</p></div></Card>;
}
