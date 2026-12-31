import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { checkProposals, proposalReply, readRecords, systemPrompt, TOOLS } from '../lib/ai';
import { facts, type Mode } from '../lib/engine';
import type { Data } from '../schema/entities';
import { headers } from 'next/headers';
import { foodPrompt } from '../lib/food';
import { HttpError } from './auth';
/** Your own Anthropic key if set, otherwise Vercel AI Gateway with the deployment's own identity. On Vercel that pass arrives with each request, not in the environment. */
export async function client() {
  if (process.env.ANTHROPIC_API_KEY) return { ai: new Anthropic({ maxRetries: 2, timeout: 120000 }), model: process.env.CLAUDE_MODEL || 'claude-sonnet-5-6' };
  const t = process.env.AI_GATEWAY_API_KEY || (process.env.VERCEL ? (await headers()).get('x-vercel-oidc-token') : null) || process.env.VERCEL_OIDC_TOKEN; if (t) return { ai: new Anthropic({ apiKey: t, baseURL: 'https://ai-gateway.vercel.sh', maxRetries: 2, timeout: 120000 }), model: process.env.CLAUDE_GATEWAY_MODEL || 'anthropic/claude-sonnet-5.6' };
  throw new HttpError(503, 'Claude is not connected yet. Add ANTHROPIC_API_KEY in Vercel. Everything else keeps working.', 'no_ai');
}
const friendly = (e: any) => (e instanceof HttpError ? e.message : e?.status === 401 ? 'The Claude key was not accepted. Check ANTHROPIC_API_KEY in Vercel.' : e?.status === 402 || /credit|billing|payment/i.test(e?.message ?? '') ? 'Claude needs credit. Add it in Vercel under AI Gateway, or add an ANTHROPIC_API_KEY.' : e?.status === 429 ? 'Claude is busy or out of credit. Try again later.' : 'Claude could not answer. Try again.');
export async function stream(D: Data, mode: Mode, messages: { role: 'user' | 'assistant'; content: string }[], shareJournal: boolean, signal: AbortSignal) {
  const { ai, model } = await client(), enc = new TextEncoder(), msgs: any[] = messages.map((m) => ({ role: m.role, content: m.content })), system = systemPrompt(mode, facts(D, new Date(), { journal: shareJournal }));
  return new ReadableStream({ async start(c) { const send = (o: object) => { try { c.enqueue(enc.encode(JSON.stringify(o) + '\n')); } catch { /* reader left */ } }; try { for (let turn = 0; turn < 6; turn++) { const s = ai.messages.stream({ model, max_tokens: 4000, system, tools: TOOLS as any, messages: msgs }, { signal }); s.on('text', (t: string) => send({ text: t })); const r = await s.finalMessage(), uses = r.content.filter((b: any) => b.type === 'tool_use') as any[]; if (r.stop_reason !== 'tool_use' || !uses.length) break; msgs.push({ role: 'assistant', content: r.content }); msgs.push({ role: 'user', content: uses.map((u) => { let out: string; if (u.name === 'read_records') out = readRecords(D, u.input); else if (u.name === 'propose_changes') { const p = checkProposals(D, u.input); if (p.ok.length) send({ proposals: p.ok }); out = proposalReply(p); } else out = 'Unknown tool.'; return { type: 'tool_result', tool_use_id: u.id, content: out }; }) }); send({ text: '\n\n' }); } } catch (e: any) { if (!signal.aborted) { console.error('[ai]', e?.status ?? '', e?.message); send({ error: friendly(e) }); } } finally { try { c.close(); } catch { /* closed */ } } } });
}
export async function research(prompt: string, signal: AbortSignal) { const { ai, model } = await client(); try { const r = await ai.messages.create({ model, max_tokens: 6000, tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 8 } as any], messages: [{ role: 'user', content: prompt }] }, { signal }); return r.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('\n'); } catch (e) { throw new HttpError(502, friendly(e), 'ai'); } }

/** Protein in one meal, with the smallest model. Only the words of the meal are sent. */
export async function protein(meal: string, signal: AbortSignal) { const { ai, model } = await client(), small = process.env.CLAUDE_SMALL_MODEL || (model.startsWith('anthropic/') ? 'anthropic/claude-haiku-5.5' : 'claude-haiku-5-5'); try { const r = await ai.messages.create({ model: small, max_tokens: 1500, messages: [{ role: 'user', content: foodPrompt(meal) }] }, { signal, timeout: 25000, maxRetries: 1 }); return r.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join(''); } catch (e: any) { console.error('[protein]', e?.status ?? '', String(e?.message).slice(0, 300)); throw new HttpError(502, friendly(e), 'ai'); } }
