import { hasDb, pool } from '../../../server/db'; export const dynamic = 'force-dynamic';
export async function GET() { if (!hasDb()) return Response.json({ ok: false, database: 'missing' }, { status: 503 }); try { await pool().query('SELECT 1 FROM owner'); return Response.json({ ok: true }); } catch { return Response.json({ ok: false, database: 'unreachable' }, { status: 503 }); } }
