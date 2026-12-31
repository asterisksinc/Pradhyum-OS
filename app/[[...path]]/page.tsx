import { redirect } from 'next/navigation'; import { signedIn } from '../../server/auth'; import { hasDb } from '../../server/db'; import Client from './client';
export const dynamic = 'force-dynamic'; export default async function Page() { if (!hasDb() || !(await signedIn().catch(() => false))) redirect('/login'); return <Client />; }
