import { body, ip, limit, origin, route } from '../../../../server/auth'; import { signLink } from '../../../../server/docs';
/** Public on purpose: whoever holds the private link can sign its documents. It reaches nothing else. */
export const POST = route(async (req, { params }) => { origin(req); await limit(`sign:${ip(req)}`, 20, 900); const { token } = await params; return Response.json(await signLink(token, await body(req, 600_000), { ip: ip(req), agent: req.headers.get('user-agent') ?? '' })); });
