import { randomUUID } from 'node:crypto';
import { HttpError, route, same } from '../../../../server/auth'; import { loadAll, saveMany } from '../../../../server/repo'; import { freezable } from '../../../../lib/report'; import { settings } from '../../../../lib/engine'; import { dayOf } from '../../../../lib/time';
export const dynamic = 'force-dynamic';
/** Vercel Cron calls this on the 1st with "Authorization: Bearer CRON_SECRET". It freezes last month once and returns no private data. */
export const GET = route(async (req) => { const s = process.env.CRON_SECRET; if (!s || !same(req.headers.get('authorization') ?? '', `Bearer ${s}`)) throw new HttpError(401, 'Not allowed.'); const D = await loadAll(), r = freezable(D, dayOf(), settings(D)); if (r) await saveMany([{ table: 'reports', row: { ...r, id: randomUUID() } }]); return Response.json({ saved: !!r }); });
