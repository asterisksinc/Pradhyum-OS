import { origin, route, signOut } from '../../../../server/auth'; export const POST = route(async (req) => { origin(req); await signOut(); return Response.json({ ok: true }); });
