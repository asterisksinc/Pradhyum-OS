import { body, guard, route } from '../../../server/auth'; import { saveMany } from '../../../server/repo';
export const maxDuration = 60; export const POST = route(async (req) => { await guard(req); await saveMany((await body(req, 4_000_000)).rows); return Response.json({ ok: true }); });
