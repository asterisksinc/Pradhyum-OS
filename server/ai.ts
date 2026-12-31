import 'server-only';
import Anthropic from '@anthropic-ai/sdk';
import { checkProposals, proposalReply, readRecords, systemPrompt, TOOLS } from '../lib/ai';
import { facts, type Mode } from '../lib/engine';
import type { Data } from '../schema/entities';
import { HttpError } from './auth';
/** Your own Anthropic key if set, otherwise Vercel AI Gateway with the deployment's own identity. */
export function client() {
  if (process.env.ANTHROPIC_API_KEY) return { ai: new Anthropic({ maxRetries: 2, timeout: 120000 }), model: process.env.CLAUDE_MODEL || 'claude-sonnet-5-6' };
  const t = process.env.AI_GATEWAY_API_KEY || process.env.VERCEL_OIDC_TOKEN; if (t) return { ai: new Anthropic({ apiKey: t, baseURL: 'https://ai-gateway.vercel.sh', maxRetries: 2, timeout: 120000 }), model: process.env.CLAUDE_GATEWAY_MODEL || 'anthropic/claude-sonnet-5.6' };
  throw new HttpError(503, 'Claude is not connected yet. Add ANTHROPIC_API_KEY in Vercel. Everything else keeps working.', 'no_ai');
}
const friendly = (e: any) => (e instanceof HttpError ? e.message : e?.status === 401 ? 'The Claude key was not accepted. Check ANTHROPIC_API_KEY in Vercel.' : e?.status === 429 ? 'Claude is busy or out of credit. Try again later.' : 'Claude could not answer. Try again.');
export function stream(D: Data, mode: Mode, messages: { role: 'user' | 'assistant'; content: string }[], shareJournal: boolean, signal: AbortSignal) {
  const { ai, model } = client(), enc = new TextEncoder(), msgs: any[] = messages.map((m) => ({ role: m.role, content: m.content })), system = systemPrompt(mode, facts(D, new Date(), { journal: shareJournal }));
  return new ReadableStream({ async start(c) { const send = (o: object) => { try { c.enqueue(enc.encode(JSON.stringify(o) + '\n')); } catch { /* reader left */ } }; try { for (let turn = 0; turn < 6; turn++) { const s = ai.messages.stream({ model, max_tokens: 4000, system, tools: TOOLS as any, messages: msgs }, { signal }); s.on('text', (t: string) => send({ text: t })); const r = await s.finalMessage(), uses = r.content.filter((b: any) => b.type === 'tool_use') as any[]; if (r.stop_reason !== 'tool_use' || !uses.length) break; msgs.push({ role: 'assistant', content: r.content }); msgs.push({ role: 'user', content: uses.map((u) => { let out: string; if (u.name === 'read_records') out = readRecords(D, u.input); else if (u.name === 'propose_changes') { const p = checkProposals(D, u.input); if (p.ok.length) send({ proposals: p.ok }); out = proposalReply(p); } else out = 'Unknown tool.'; return { type: 'tool_result', tool_use_id: u.id, content: out }; }) }); send({ text: '\n\n' }); } } catch (e: any) { if (!signal.aborted) { console.error('[ai]', e?.status ?? '', e?.message); send({ error: friendly(e) }); } } finally { try { c.close(); } catch { /* closed */ } } } });
}
export async function research(prompt: string, signal: AbortSignal) { const { ai, model } = client(); try { const r = await ai.messages.create({ model, max_tokens: 6000, tools: [{ type: 'web_search_20250305', name: 'web_search', max_uses: 8 } as any], messages: [{ role: 'user', content: prompt }] }, { signal }); return r.content.filter((b: any) => b.type === 'text').map((b: any) => b.text).join('\n'); } catch (e) { throw new HttpError(502, friendly(e), 'ai'); } }
