import type { Metadata } from 'next'; import { ip, limit } from '../../../server/auth'; import { hasDb } from '../../../server/db'; import { openLink } from '../../../server/docs'; import { headers } from 'next/headers'; import { SignPage } from './sign';
export const dynamic = 'force-dynamic'; export const metadata: Metadata = { title: 'Documents from Asterisks.Inc', robots: { index: false, follow: false } };
export default async function Page({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params; let l = null, busy = false; try { await limit(`page:${ip(new Request('http://x', { headers: await headers() }))}`, 60, 900); l = hasDb() ? await openLink(token) : null; } catch { busy = true; }
  if (!l) return <main className="boot"><p className="wordmark">Asterisks.Inc</p><h1 style={{ fontSize: 24, fontWeight: 300 }}>{busy ? 'Please try again in a few minutes' : 'This link has ended'}</h1><p className="sub" style={{ maxWidth: '44ch' }}>{busy ? 'Too many visits came from your connection.' : 'It may have expired or been replaced by a newer one. Reply to the message it came in and we will send you a fresh link.'}</p></main>;
  return <SignPage token={token} papers={l.papers} />;
}
