import { guard, limit, route } from '../../../server/auth'; import { dcReady, hoursSince, syncDataCircles } from '../../../server/datacircles';
export const dynamic = 'force-dynamic'; export const maxDuration = 120;
export const GET = route(async (req) => { await guard(req); return Response.json({ ready: dcReady(), daily: !!process.env.CRON_SECRET }, { headers: { 'cache-control': 'no-store' } }); });
/** "Update now". With ?if-old it only runs when the last good update is more than 12 hours old, so opening the dashboard also keeps it fresh. */
export const POST = route(async (req) => { await guard(req); if (new URL(req.url).searchParams.has('if-old') && (!dcReady() || (await hoursSince()) < 12)) return Response.json({ ok: true, skipped: true }); await limit('dc-sync', 20, 3600); return Response.json(await syncDataCircles('you')); });
