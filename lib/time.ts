/** Calendar helpers. Every "day" is a calendar day in the owner's time zone, on the server and in the browser. */
let zone = 'Asia/Kolkata';
let fmt = make(zone);
function make(z: string) { return new Intl.DateTimeFormat('en-CA', { timeZone: z, year: 'numeric', month: '2-digit', day: '2-digit', hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' }); }
export const setZone = (z: string) => { try { fmt = make(z); zone = z; } catch { /* keep the current zone */ } };
export const getZone = () => zone;

const parts = (d: Date) => Object.fromEntries(fmt.formatToParts(d).map((p) => [p.type, p.value])) as Record<string, string>;
export const dayOf = (d: Date | string | number = new Date()) => { const p = parts(new Date(d)); return `${p.year}-${p.month}-${p.day}`; };
export const minuteOf = (d: Date | string | number = new Date()) => { const p = parts(new Date(d)); return +p.hour * 60 + +p.minute; };
export const clock = (d: Date | string | number) => hm(minuteOf(d));
export const hm = (min: number) => `${String(Math.floor(min / 60) % 24).padStart(2, '0')}:${String(Math.round(min) % 60).padStart(2, '0')}`;
export const toMin = (s: string) => { const [h, m] = s.split(':').map(Number); return h * 60 + (m || 0); };

/** Local day + HH:MM → ISO instant. */
export function instant(day: string, time: string): string {
  const guess = Date.parse(`${day}T${time}:00Z`), p = parts(new Date(guess));
  const shown = Date.UTC(+p.year, +p.month - 1, +p.day, +p.hour, +p.minute);
  return new Date(guess - (shown - guess)).toISOString();
}

const u = (day: string) => new Date(day + 'T00:00:00Z');
export const addDays = (day: string, n: number) => { const d = u(day); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); };
export const addMonths = (day: string, n: number) => { const [y, m, dd] = day.split('-').map(Number), last = new Date(Date.UTC(y, m - 1 + n + 1, 0)); return new Date(Date.UTC(last.getUTCFullYear(), last.getUTCMonth(), Math.min(dd, last.getUTCDate()))).toISOString().slice(0, 10); };
export const diffDays = (a: string, b: string) => Math.round((+u(b) - +u(a)) / 864e5);
export const weekday = (day: string) => (u(day).getUTCDay() + 6) % 7; // 0 = Monday
export const weekStart = (day: string) => addDays(day, -weekday(day));
export const monthOf = (day: string) => day.slice(0, 7);
export const daysInMonth = (day: string) => new Date(Date.UTC(+day.slice(0, 4), +day.slice(5, 7), 0)).getUTCDate();
export const range = (from: string, n: number) => Array.from({ length: n }, (_, i) => addDays(from, i));
export const WD = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

const show = (o: Intl.DateTimeFormatOptions) => { const x = new Intl.DateTimeFormat('en-GB', { ...o, timeZone: 'UTC' }); return (day: string) => x.format(u(day)); };
export const fShort = show({ day: 'numeric', month: 'short' });
export const fLong = show({ weekday: 'long', day: 'numeric', month: 'long' });
export const fFull = show({ day: 'numeric', month: 'short', year: 'numeric' });
export const fMonth = show({ month: 'long', year: 'numeric' });
export const fMon = show({ month: 'short' });
/** Leaves the year out unless it differs from today's and is not just around the corner. */
export const fDay = (day: string, today: string) => (day.slice(0, 4) === today.slice(0, 4) || Math.abs(diffDays(today, day)) < 60 ? fShort(day) : fFull(day));
export const rel = (day: string, today: string) => { const n = diffDays(today, day); return n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : n === -1 ? 'Yesterday' : n < 0 ? `${-n} days ago` : n < 7 ? WD[weekday(day)] : fDay(day, today); };
export const dur = (min: number) => { const m = Math.max(0, Math.round(min)); return m < 60 ? `${m}m` : m % 60 ? `${Math.floor(m / 60)}h ${m % 60}m` : `${m / 60}h`; };
export const hrs = (min: number) => (Math.round(min / 6) / 10).toLocaleString('en-IN');

const inr = new Intl.NumberFormat('en-IN', { maximumFractionDigits: 0 }), inr2 = new Intl.NumberFormat('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
export const rs = (paise: number | null | undefined) => { const p = paise ?? 0, a = Math.abs(p); return `${p < 0 ? '−' : ''}₹${a % 100 ? inr2.format(a / 100) : inr.format(a / 100)}`; };
export const rsShort = (paise: number) => { const a = Math.abs(paise) / 100, s = paise < 0 ? '−₹' : '₹', n = (x: number) => String(Math.round(x * 10) / 10); return a >= 1e7 ? s + n(a / 1e7) + 'Cr' : a >= 1e5 ? s + n(a / 1e5) + 'L' : a >= 1e4 ? s + n(a / 1e3) + 'k' : s + inr.format(a); };
/** "1,250.50" → 125050 paise, or null when it is not an amount. */
export const toPaise = (s: string | number) => { const t = String(s).replace(/[₹,\s]/g, ''); return /^-?\d+(\.\d{1,2})?$/.test(t) ? Math.round(Number(t) * 100) : null; };

/** The same words for the middle of a sentence: weekdays and months keep their capital. */
export const relIn = (day: string, today: string) => rel(day, today).replace(/^(Today|Tomorrow|Yesterday)$/, (w) => w.toLowerCase());
