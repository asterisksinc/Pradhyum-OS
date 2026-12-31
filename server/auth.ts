import 'server-only';
import { createHash, randomBytes, scrypt as _s, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import { cookies, headers } from 'next/headers';
import { pool } from './db';
const scrypt = promisify(_s) as (p: string, s: Buffer, n: number) => Promise<Buffer>, NAME = 'pos_session', sha = (s: string) => createHash('sha256').update(s).digest('hex');
export class HttpError extends Error { constructor(public status: number, message: string, public code = 'error') { super(message); } }
export async function hash(p: string) { const s = randomBytes(16); return s.toString('hex') + ':' + (await scrypt(p, s, 64)).toString('hex'); }
export async function verify(p: string, h: string) { const [s, k] = h.split(':'), a = Buffer.from(k, 'hex'); return timingSafeEqual(a, await scrypt(p, Buffer.from(s, 'hex'), a.length)); }
export const same = (a: string, b: string) => timingSafeEqual(Buffer.from(sha(a)), Buffer.from(sha(b)));
export const ownerExists = async () => (await pool().query('SELECT 1 FROM owner')).rowCount! > 0;
export const setupOpen = () => Date.now() < Number(process.env.SETUP_UNTIL ?? 0);
/** Seconds until the next 5 am in India, so the password is asked for once a day and never in the middle of a late evening. */
export const untilMorning = (now = Date.now()) => { const s = Math.floor(now / 1000) + 5.5 * 3600 - 5 * 3600; return 86400 - (s % 86400); };
export async function signIn() { const t = randomBytes(32).toString('base64url'), left = untilMorning(); await pool().query('DELETE FROM sessions WHERE expires_at < now()'); await pool().query('INSERT INTO sessions (token_hash, expires_at, agent) VALUES ($1, now() + make_interval(secs => $3), $2)', [sha(t), (await headers()).get('user-agent')?.slice(0, 200), left]); (await cookies()).set(NAME, t, { httpOnly: true, secure: process.env.NODE_ENV === 'production' && !process.env.INSECURE_COOKIES, sameSite: 'lax', path: '/', maxAge: left }); }
export async function signOut() { const c = await cookies(), t = c.get(NAME)?.value; if (t) await pool().query('DELETE FROM sessions WHERE token_hash = $1', [sha(t)]); c.delete(NAME); }
export async function signedIn() { const t = (await cookies()).get(NAME)?.value; return !!t && (await pool().query('SELECT 1 FROM sessions WHERE token_hash = $1 AND expires_at > now()', [sha(t)])).rowCount! > 0; }
/** Counts hits in the database, so the limit holds across server instances. */
export async function limit(bucket: string, max: number, seconds: number) { const r = await pool().query(`INSERT INTO rate_limits (bucket, hits, reset_at) VALUES ($1, 1, now() + make_interval(secs => $2)) ON CONFLICT (bucket) DO UPDATE SET hits = CASE WHEN rate_limits.reset_at < now() THEN 1 ELSE rate_limits.hits + 1 END, reset_at = CASE WHEN rate_limits.reset_at < now() THEN now() + make_interval(secs => $2) ELSE rate_limits.reset_at END RETURNING hits`, [bucket, seconds]); if (r.rows[0].hits > max) throw new HttpError(429, 'Too many tries. Wait a few minutes.', 'rate_limited'); }
export async function guard(req: Request) { if (!(await signedIn())) throw new HttpError(401, 'Please sign in again.', 'auth'); if (req.method !== 'GET') origin(req); }
/** Blocks requests started by other websites. */
export function origin(req: Request) { const o = req.headers.get('origin'), h = req.headers.get('x-forwarded-host') ?? req.headers.get('host'); if (!o || new URL(o).host !== h) throw new HttpError(403, 'This request came from somewhere else.', 'origin'); }
export const ip = (req: Request) => (req.headers.get('x-forwarded-for') ?? 'local').split(',')[0].trim();
type H = (req: Request, ctx: any) => Promise<Response>;
export const route = (fn: H): H => async (req, ctx) => { try { return await fn(req, ctx); } catch (e: any) { if (e instanceof HttpError) return Response.json({ error: e.message, code: e.code }, { status: e.status }); if (e?.errors) return Response.json({ error: Object.values(e.errors)[0], fields: e.errors, code: 'invalid' }, { status: 422 }); if (e?.code === '23505') return Response.json({ error: 'You are already punched in on another device. Reload the page.', code: 'conflict' }, { status: 409 }); if (['23503', '23514', '23502', '22P02', '22003'].includes(e?.code)) return Response.json({ error: 'That change does not fit the other records.', code: 'invalid' }, { status: 422 }); console.error('[api]', req.method, new URL(req.url).pathname, e?.code ?? '', e?.message); return Response.json({ error: 'Something went wrong on the server. Nothing was changed.' }, { status: 500 }); } };
export async function body(req: Request, max = 1_000_000) { const t = await req.text(); if (t.length > max) throw new HttpError(413, 'That is too large to save.'); try { return JSON.parse(t); } catch { throw new HttpError(400, 'Unreadable request.'); } }
