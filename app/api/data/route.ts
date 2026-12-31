import { guard, route } from '../../../server/auth'; import { loadAll } from '../../../server/repo';
export const dynamic = 'force-dynamic'; export const GET = route(async (req) => { await guard(req); return Response.json(await loadAll(), { headers: { 'cache-control': 'no-store' } }); });
