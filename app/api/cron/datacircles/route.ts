import { HttpError, route, same } from '../../../../server/auth'; import { dcReady, syncDataCircles } from '../../../../server/datacircles';
export const dynamic = 'force-dynamic'; export const maxDuration = 120;
/** Vercel calls this every morning with "Authorization: Bearer CRON_SECRET". It returns only whether it worked. */
export const GET = route(async (req) => { const s = process.env.CRON_SECRET; if (!s || !same(req.headers.get('authorization') ?? '', `Bearer ${s}`)) throw new HttpError(401, 'Not allowed.'); if (!dcReady()) return Response.json({ ok: false, connected: false }); const r = await syncDataCircles('the daily update'); return Response.json({ ok: r.ok }, { status: r.ok ? 200 : 502 }); });
