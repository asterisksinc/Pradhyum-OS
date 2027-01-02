import { ip, limit, origin, route } from '../../../../../server/auth'; import { markViewed } from '../../../../../server/docs';
export const POST = route(async (req, { params }) => { origin(req); await limit(`open:${ip(req)}`, 60, 900); const { token } = await params; await markViewed(token, { ip: ip(req), agent: req.headers.get('user-agent') ?? '' }); return Response.json({ ok: true }); });
