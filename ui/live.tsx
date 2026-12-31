import { useEffect, useRef, type ReactNode } from 'react';
import { bedState, live, moveState, settings } from '../lib/engine';
import { clock as hhmm, dayOf } from '../lib/time';
import { data, openForm, run, toast } from './store';
import { walk } from './actions';

/** HH:MM:SS:MS. Writes straight to the page on each frame, so nothing else re-renders. It rests while the tab is hidden. */
export function LiveClock() {
  const r = useRef<HTMLTimeElement>(null);
  useEffect(() => { const el = r.current!, a = el.firstChild as Text, b = el.lastChild!.firstChild as Text; let raf = 0, sec = -1; const p = (n: number, w = 2) => String(n).padStart(w, '0'), tick = () => { const t = Date.now(), s = Math.floor(t / 1000); if (s !== sec) { sec = s; a.data = `${hhmm(t)}:${p(s % 60)}:`; } b.data = p(t % 1000, 3); raf = requestAnimationFrame(tick); }; tick(); return () => cancelAnimationFrame(raf); }, []);
  return <div className="clockbar"><time ref={r} role="timer" aria-label="Current time" aria-live="off" className="num">{'00:00:00:'}<i>{'000'}</i></time></div>;
}

const GAP: Record<string, [number, number]> = { often: [15, 35], sometimes: [40, 100] };
export const addWhy = () => openForm({ table: 'reminders', title: 'Why did you start?', preset: { kind: 'why I started' }, fields: ['text'] });
/** Now and then, at a random moment, shows one of your own lines. Never while you type, never over a dialog, never past bedtime. */
export function remind(force = false): boolean {
  const D = data(), S = settings(D), rows = live(D.reminders).filter((x) => x.active), el = document.activeElement; if (!force && (document.hidden || S.nudges === 'off' || el?.closest('input, textarea, select, [contenteditable=true]') || document.querySelector('dialog[open], .drawer') || bedState(D, Date.now(), S).late !== null || bedState(D, Date.now(), S).asleep)) return false;
  let last: string[] = []; try { last = JSON.parse(localStorage.getItem('pos-said') ?? '[]'); } catch { /* storage is off */ }
  if (!rows.some((x) => x.kind === 'why I started') && Math.random() < 0.25) { toast('Why did you start? Write it once, and it comes back on the days you need it.', { why: 'A question', act: { label: 'Write it', run: addWhy } }); return true; }
  const fresh = rows.filter((x) => !last.includes(x.id)), pool = fresh.length ? fresh : rows; if (!pool.length) return false; const x = pool[Math.floor(Math.random() * pool.length)];
  try { localStorage.setItem('pos-said', JSON.stringify([...(fresh.length ? last : []), x.id].slice(-Math.max(1, rows.length - 1)))); } catch { /* storage is off */ }
  toast(x.text, { why: x.kind === 'why I started' ? 'Why you started' : 'Where you want to be' }); return true;
}
let audio: AudioContext | null = null;
/** Two soft notes, so a break reaches you while you are in Figma. Browsers allow it once you have clicked the page. */
export function chime() { try { audio ??= new AudioContext(); const t = audio.currentTime; [523, 659].forEach((f, i) => { const o = audio!.createOscillator(), g = audio!.createGain(); o.frequency.value = f; o.type = 'sine'; g.gain.setValueAtTime(0, t + i * 0.22); g.gain.linearRampToValueAtTime(0.09, t + i * 0.22 + 0.03); g.gain.exponentialRampToValueAtTime(0.0001, t + i * 0.22 + 0.9); o.connect(g).connect(audio!.destination); o.start(t + i * 0.22); o.stop(t + i * 0.22 + 1); }); } catch { /* sound is off */ } }
/** Tells you to get up once you pass your limit, then again every ten minutes until you do. */
function useBreaks() { useEffect(() => { let said = 0, title = ''; const t = setInterval(() => { const D = data(), S = settings(D), m = moveState(D, dayOf(), Date.now(), S), step = m.over ? 1 + Math.floor((m.sitting - S.break_every) / 10) : 0; if (!step) { said = 0; if (title) { document.title = title; title = ''; } return; } if (!title) { title = document.title; } document.title = 'Get up and walk'; if (step > said) { said = step; toast(step > 2 ? `${Math.round(m.sitting)} minutes in the chair. Get up now.` : 'Stand up. Walk for five minutes.', { why: `${Math.round(m.sitting)} minutes without a break`, act: { label: 'Take a walk', run: () => run(walk()) } }); if (S.chime) chime(); } }, 15000); return () => clearInterval(t); }, []); }
export function Reminders(): ReactNode {
  useBreaks();
  useEffect(() => { let t: any; const next = (first = false) => { const [a, b] = first ? [1.5, 6] : GAP[settings(data()).nudges] ?? GAP.sometimes; t = setTimeout(() => { if (remind()) next(); else t = setTimeout(() => { remind(); next(); }, 4 * 60000); }, (a + Math.random() * (b - a)) * 60000); }; next(true); return () => clearTimeout(t); }, []);
  return null;
}
