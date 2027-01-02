import 'server-only';
import { createHash, randomBytes, randomUUID } from 'node:crypto';
import type { Row } from '../schema/entities';
import { build, company, fileName, missing, paginate, readInput, shortDate, strangers, type Block, type Built, type Sheet } from '../lib/docs';
import { WIDTHS } from '../lib/doc-widths';
import { settings } from '../lib/engine';
import { dayOf } from '../lib/time';
import { HttpError } from './auth';
import { pool, tx } from './db';
import { mailFrom, mailProblem, mailReady, sendMail } from './mail';
import { renderPdf, sha256 } from './pdf';
import { loadAll, upsert } from './repo';
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i, hashOf = (t: string) => createHash('sha256').update(t).digest('hex');
export const isId = (s: unknown): s is string => typeof s === 'string' && UUID.test(s);
const TITLE: Record<string, string> = { Proposal: 'Project Proposal', Contract: 'Project Contract', NDA: 'Non-Disclosure Agreement', MoU: 'Memorandum of Understanding', AMC: 'Annual Maintenance Contract' };
const fileBytes = async (id: string | null) => (id && isId(id) ? ((await pool().query('SELECT bytes FROM files WHERE id = $1', [id])).rows[0]?.bytes as Buffer | undefined) : undefined);
const printable = (s: string) => [...s].filter((c) => c in WIDTHS[400]).join('').trim();
type Who = { ip: string; agent: string };
const event = (c: { query: (q: string, v: unknown[]) => Promise<unknown> }, id: string, what: string, e: { name?: string; ip?: string; agent?: string } = {}) => c.query('INSERT INTO sign_events (document_id, what, name, ip, agent) VALUES ($1, $2, $3, $4, $5)', [id, what, e.name ?? null, e.ip ?? null, e.agent?.slice(0, 300) ?? null]);

/** The PDF as it stands: the signed copy, else the exact version sent, else the draft. */
export async function pdfOf(id: string): Promise<{ bytes: Uint8Array; name: string; row: Row }> {
  if (!isId(id)) throw new HttpError(404, 'Not found.');
  const row = (await pool().query('SELECT * FROM documents WHERE id = $1 AND deleted_at IS NULL', [id])).rows[0] as Row; if (!row) throw new HttpError(404, 'This document no longer exists.');
  const v = (await pool().query('SELECT pdf, signed_pdf FROM doc_versions WHERE document_id = $1', [id])).rows[0];
  if (v) return { bytes: v.signed_pdf ?? v.pdf, name: fileName(row).replace(/\.pdf$/, v.signed_pdf ? ' (signed).pdf' : '.pdf'), row };
  const C = company(settings(await loadAll())); // a draft never carries your signature
  return { bytes: await renderPdf(paginate(build(row, readInput(row), C)), TITLE[row.kind]), name: fileName(row), row };
}

/** Freezes the chosen documents, signs them for Asterisks.Inc and makes one private link for the client. Sending again replaces the old link, not the document. */
export async function sendForSigning(ids: unknown, days: unknown, sure: boolean): Promise<{ token: string; expires: string }> {
  if (!Array.isArray(ids) || !ids.length || ids.length > 8 || !ids.every(isId)) throw new HttpError(400, 'Choose between one and eight documents.');
  const n = Math.min(60, Math.max(1, Number(days) || 14)), D = await loadAll(), C = company(settings(D)), docs = ids.map((id) => D.documents.find((d) => d.id === id));
  if (docs.some((d) => !d)) throw new HttpError(404, 'One of these documents no longer exists.');
  if (new Set(docs.map((d) => d!.client_email?.trim().toLowerCase())).size > 1) throw new HttpError(422, 'These documents are for different people. Send one client at a time.');
  const sig = await fileBytes(C.signature), today = dayOf(), ready: { d: Row; sheets: Sheet[]; reading: Block[]; pdf: Uint8Array }[] = [];
  for (const d of docs as Row[]) {
    if (d.status === 'signed') throw new HttpError(409, `The ${d.kind} is already signed.`); if (d.status === 'cancelled') throw new HttpError(409, `The ${d.kind} was cancelled. Make a new version.`); if (d.status !== 'draft') continue;
    const x = readInput(d), gaps = missing(d, x, C); if (gaps.length || !sig) throw new HttpError(422, `${d.kind}: still needed: ${gaps.length ? gaps.join(', ') : 'your signature'}.`, 'missing');
    const odd = strangers(d, x, C, D); if (odd.length && !sure) throw new HttpError(422, `${d.kind}: this mentions another client: ${odd.join(', ')}.`, 'stranger');
    const made = build(d, x, C), sheets = paginate(made); ready.push({ d, sheets, reading: made.blocks.filter((b) => b.k !== 'sp' && b.k !== 'sign').map(({ id: _, ...b }) => b), pdf: await renderPdf(sheets, TITLE[d.kind], { company: { image: sig, date: shortDate(today) } }) });
  }
  const token = randomBytes(32).toString('base64url'), expires = new Date(Date.now() + n * 864e5).toISOString();
  await tx(async (c) => {
    for (const { d, sheets, reading, pdf } of ready) {
      const r = await c.query("UPDATE documents SET status = 'sent', sent_at = now(), updated_at = now() WHERE id = $1 AND status = 'draft' AND date_trunc('milliseconds', updated_at) = $2", [d.id, d.updated_at]); if (!r.rowCount) throw new HttpError(409, 'A document changed while it was being sent. Try again.');
      await c.query('INSERT INTO doc_versions (document_id, title, sheets, reading, pdf, sha256, company_signature, company_date) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)', [d.id, TITLE[d.kind], JSON.stringify(sheets), JSON.stringify(reading), Buffer.from(pdf), sha256(pdf), sig, today]); await event(c, d.id, 'sent', { name: C.signer });
    }
    await c.query('UPDATE sign_links SET revoked = true WHERE document_ids && $1::uuid[]', [ids]);
    await c.query('INSERT INTO sign_links (token_hash, document_ids, expires_at) VALUES ($1, $2, $3)', [hashOf(token), ids, expires]);
  });
  return { token, expires };
}

export interface Paper { id: string; kind: string; title: string; status: string; sheets: Sheet[]; reading: Block[]; companyDate: string; signedAt: string | null; signer: string | null; client: string }
/** Everything a link may show: its own documents and nothing else. */
export async function openLink(token: string): Promise<{ papers: Paper[]; ids: string[] } | null> {
  if (!/^[\w-]{40,50}$/.test(token)) return null;
  const l = (await pool().query('SELECT document_ids FROM sign_links WHERE token_hash = $1 AND NOT revoked AND expires_at > now()', [hashOf(token)])).rows[0]; if (!l) return null;
  const rows = (await pool().query("SELECT d.id, d.kind, d.status, d.signed_at, d.signer_name, d.client_name, v.title, v.sheets, v.reading, v.company_date FROM documents d JOIN doc_versions v ON v.document_id = d.id WHERE d.id = ANY($1) AND d.deleted_at IS NULL AND d.status <> 'cancelled' ORDER BY array_position($1, d.id)", [l.document_ids])).rows; if (!rows.length) return null;
  return { ids: rows.map((r) => r.id), papers: rows.map((r) => ({ id: r.id, kind: r.kind, title: r.title, status: r.status, sheets: r.sheets, reading: r.reading, companyDate: shortDate(r.company_date), signedAt: r.signed_at, signer: r.signer_name, client: r.client_name })) };
}
export async function linkImage(token: string): Promise<Buffer | null> { const l = await openLink(token); return l ? ((await pool().query('SELECT company_signature FROM doc_versions WHERE document_id = $1', [l.ids[0]])).rows[0]?.company_signature ?? null) : null; }
export async function markViewed(token: string, who: Who) {
  const l = await openLink(token); if (!l) return;
  for (const p of l.papers) if (p.status === 'sent') { const r = await pool().query("UPDATE documents SET status = 'viewed', viewed_at = now(), updated_at = now() WHERE id = $1 AND status = 'sent'", [p.id]); if (r.rowCount) await event(pool(), p.id, 'opened', who); }
}

const pngSize = (b: Buffer) => (b.length > 40 && b.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])) && b.subarray(12, 16).toString() === 'IHDR' ? [b.readUInt32BE(16), b.readUInt32BE(20)] : null);
const stamp = (d: string | Date) => new Date(d).toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', day: 'numeric', month: 'long', year: 'numeric', hour: 'numeric', minute: '2-digit', second: '2-digit' }).replace(/\u202f/g, ' ') + ' IST';
function certificate(d: Row, title: string, hash: string, ev: any[], s: Who & { name: string; at: Date }, pages: number): Sheet[] {
  const b: Block[] = [{ k: 'h', t: 'Signing certificate' }, { k: 'sp' }, { k: 'p', t: `This page records how the ${title} before it was signed. It is added by the system and is not part of the agreed terms.` }, { k: 'sp' }], row = (t: string, r: string) => b.push({ k: 'row', t, r });
  row('Document', title); row('Document number', d.id); row('Signed for the Client by', s.name); row('Sent to', d.client_email ?? ''); row('Signed on', stamp(s.at)); row('Internet address of the signer', s.ip);
  b.push({ k: 'sp' }, { k: 'b', t: 'What happened' }, { k: 'sp' }); for (const e of ev) row(e.what === 'sent' ? `Signed for Asterisks.Inc by ${e.name} and sent` : 'Opened by the Client', stamp(e.at)); row(`Signed by ${s.name}`, stamp(s.at));
  b.push({ k: 'sp' }, { k: 'b', t: 'Consent' }, { k: 'p', t: `${s.name} gave the signature shown and confirmed: “I have read these documents, I agree to them, I am allowed to sign them, and I want my electronic signature to count as my signature.”` }, { k: 'sp' }, { k: 'b', t: 'Fingerprint of the version that was sent (SHA-256)' }, { k: 'p', t: hash }, { k: 'sp' }, { k: 'b', t: 'Device' }, { k: 'p', t: printable(s.agent).slice(0, 300) || 'Not given' });
  return paginate({ kind: d.kind, cover: null, header: 'brand', footer: `${title} | Signing certificate`, project: '', blocks: b, signer: { client: '', company: '' } } as Built, pages + 1);
}
/** Signs the agreed documents once, keeps them exactly as they were read, and sends both sides a copy. */
export async function signLink(token: string, b: any, who: Who) {
  const l = await openLink(token); if (!l) throw new HttpError(404, 'This link has ended. Ask Asterisks.Inc for a new one.');
  const name = String(b?.name ?? '').replace(/\s+/g, ' ').trim(), ids: string[] = Array.isArray(b?.ids) ? [...new Set(b.ids as string[])] : [];
  if (name.length < 3 || name.length > 120 || !/\p{L}/u.test(name)) throw new HttpError(422, 'Type your full name.'); if (b?.agree !== true) throw new HttpError(422, 'Tick the box to agree first.'); if (!ids.length || !ids.every((i) => l.ids.includes(i))) throw new HttpError(422, 'Choose the documents you are signing.');
  const m = /^data:image\/png;base64,([A-Za-z0-9+/=]+)$/.exec(String(b?.signature ?? '')), img = m && Buffer.from(m[1], 'base64'), size = img && pngSize(img); if (!img || !size || img.length > 300_000 || size[0] > 2000 || size[1] > 1000) throw new HttpError(422, 'Draw your signature again.');
  const at = new Date(), today = dayOf(), done: string[] = [];
  await tx(async (c) => {
    for (const id of [...ids].sort()) {
      const d = (await c.query('SELECT * FROM documents WHERE id = $1 FOR UPDATE', [id])).rows[0] as Row; if (d.status === 'signed') continue; if (!['sent', 'viewed'].includes(d.status) || d.deleted_at) throw new HttpError(409, 'One of these documents was withdrawn. Ask Asterisks.Inc for a new link.');
      const v = (await c.query('SELECT * FROM doc_versions WHERE document_id = $1', [id])).rows[0], ev = (await c.query("SELECT what, name, at FROM sign_events WHERE document_id = $1 AND what IN ('sent', 'opened') ORDER BY at", [id])).rows; if (sha256(v.pdf) !== v.sha256) throw new HttpError(500, 'This document failed its check. Nothing was signed.');
      const sheets = [...(v.sheets as Sheet[]), ...certificate(d, v.title, v.sha256, ev, { name: printable(name).length >= 3 ? printable(name) : d.client_name, at, ...who }, v.sheets.length)]; let pdf: Uint8Array;
      try { pdf = await renderPdf(sheets, v.title, { client: { image: img, date: shortDate(today) }, company: { image: v.company_signature, date: shortDate(v.company_date) } }); } catch (e) { console.error('[sign]', (e as Error).message); throw new HttpError(422, 'Draw your signature again.'); }
      await c.query('UPDATE doc_versions SET signed_pdf = $2, signed_sha256 = $3 WHERE document_id = $1', [id, Buffer.from(pdf), sha256(pdf)]); await c.query("UPDATE documents SET status = 'signed', signed_at = $2, signer_name = $3, updated_at = now() WHERE id = $1", [id, at, name]); await event(c, id, 'signed', { name, ...who }); done.push(id);
      const now = new Date().toISOString(); await upsert(c, 'audit_log', { id: randomUUID(), created_at: now, updated_at: now, deleted_at: null, actor: 'system', action: 'update', tbl: 'documents', row_id: id, before: JSON.stringify({ status: d.status }), after: JSON.stringify({ status: 'signed', signer_name: name }) } as Row);
    }
    if (done.length) await c.query("UPDATE sign_links SET expires_at = greatest(expires_at, now() + interval '90 days') WHERE token_hash = $1", [hashOf(token)]);
  });
  const mailed = done.length ? await mailSigned(done).catch(() => false) : true; return { signed: done.length, mailed };
}
/** The signed copy goes to the address the document was made for, with a copy to Asterisks.Inc. */
export async function mailSigned(ids: string[]): Promise<boolean> {
  if (!mailReady()) return false; const all = await Promise.all(ids.map(pdfOf)); if (all.some((a) => a.row.status !== 'signed')) throw new HttpError(409, 'Only signed documents can be sent as signed copies.'); if (new Set(all.map((a) => a.row.client_email)).size > 1) throw new HttpError(422, 'These documents are for different people.');
  const d = all[0].row, C = company(settings(await loadAll())), names = all.map((a) => TITLE[a.row.kind]), list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names.at(-1) : names[0], x = readInput(d), subject = `Signed copy: ${list}${x.project ? `, ${x.project}` : ''}`, now = new Date().toISOString();
  const text = `Hi ${d.client_name.replace(/^(mr|mrs|ms|dr)\.?\s+/i, '').split(' ')[0]},\n\nThank you for signing. Your copy of the ${list} is attached, with both signatures and the signing record on the last page. Please keep it for your files.\n\nIf you did not sign this, reply to this email straight away and we will look into it.\n\nRegards,\n${C.signer.replace(/^Mr\. /, '')}\nAsterisks.Inc`;
  const msg = { id: randomUUID(), created_at: now, updated_at: now, deleted_at: null, client_id: d.client_id, lead_id: d.lead_id, project_id: d.project_id, scenario: 'Signed copy', channel: 'email', to_addr: d.client_email, subject, body: text, files: all.map((a) => a.name).join(', ') };
  try { await sendMail({ to: d.client_email, cc: mailFrom() ?? undefined, subject, text, files: all.map((a) => ({ filename: a.name, content: Buffer.from(a.bytes), contentType: 'application/pdf' })) }, C); } catch (e) { console.error('[mail]', mailProblem(e)); await tx((c) => upsert(c, 'messages', { ...msg, status: 'failed' } as Row)); return false; }
  await tx(async (c) => { await upsert(c, 'messages', { ...msg, status: 'sent' } as Row); await c.query('UPDATE documents SET emailed_at = now(), updated_at = now() WHERE id = ANY($1)', [ids]); }); return true;
}
