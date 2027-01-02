import { guard, route } from '../../../../server/auth'; import { pdfOf } from '../../../../server/docs';
export const dynamic = 'force-dynamic';
export const GET = route(async (req, { params }) => { await guard(req); const { id } = await params, p = await pdfOf(id); return new Response(p.bytes as any, { headers: { 'content-type': 'application/pdf', 'content-disposition': `${new URL(req.url).searchParams.has('open') ? 'inline' : 'attachment'}; filename="document.pdf"; filename*=UTF-8''${encodeURIComponent(p.name)}`, 'cache-control': 'no-store' } }); });
