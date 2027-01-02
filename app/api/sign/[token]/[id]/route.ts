import { HttpError, ip, limit, route } from '../../../../../server/auth'; import { linkImage, openLink, pdfOf } from '../../../../../server/docs';
export const dynamic = 'force-dynamic';
export const GET = route(async (req, { params }) => {
  await limit(`file:${ip(req)}`, 120, 900); const { token, id } = await params;
  if (id === 'company') { const b = await linkImage(token); if (!b) throw new HttpError(404, 'Not found.'); return new Response(b as any, { headers: { 'content-type': b[0] === 0xff ? 'image/jpeg' : 'image/png', 'cache-control': 'private, no-store' } }); }
  const l = await openLink(token); if (!l?.ids.includes(id)) throw new HttpError(404, 'Not found.'); const p = await pdfOf(id);
  return new Response(p.bytes as any, { headers: { 'content-type': 'application/pdf', 'content-disposition': `attachment; filename="document.pdf"; filename*=UTF-8''${encodeURIComponent(p.name)}`, 'cache-control': 'private, no-store' } });
});
