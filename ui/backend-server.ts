import { BackendError, type Backend } from './backend';

async function call(url: string, init?: RequestInit) {
  let r: Response;
  try { r = await fetch(url, { credentials: 'same-origin', ...init, headers: { ...(init?.body && typeof init.body === 'string' ? { 'content-type': 'application/json' } : {}), ...init?.headers } }); } catch { throw new BackendError('No connection. Your change was not saved.', 'offline'); }
  if (r.status === 401) { location.href = '/login'; throw new BackendError('Please sign in again.', 'auth'); }
  if (!r.ok) { const j = await r.json().catch(() => null); throw new BackendError(j?.error ?? 'Something went wrong on the server.', j?.code ?? 'error'); }
  return r;
}
let changed: ((d: any) => void) | undefined;
export const serverBackend: Backend = {
  kind: 'server',
  async load(onChange, onFail) {
    changed = onChange; const get = async () => (await call('/api/data')).json(); let at = Date.now();
    const again = () => { if (document.visibilityState === 'visible' && Date.now() - at > 20000) { at = Date.now(); get().then(onChange, (e) => onFail(e.message)); } };
    document.addEventListener('visibilitychange', again); addEventListener('focus', again);
    return get();
  },
  async put(table, row, _before, actor) { await call(`/api/data/${table}/${row.id}`, { method: 'PUT', body: JSON.stringify({ row, actor }) }); },
  async bulk(rows) { for (let i = 0; i < rows.length; i += 1500) await call('/api/import', { method: 'POST', body: JSON.stringify({ rows: rows.slice(i, i + 1500) }) }); changed?.(await (await call('/api/data')).json()); },
  async ask({ mode, messages, onText, onProposals, signal, shareJournal }) {
    const r = await call('/api/ai', { method: 'POST', body: JSON.stringify({ mode, messages, shareJournal }), signal }), rd = r.body!.getReader(), dec = new TextDecoder(); let buf = '', text = '';
    for (;;) {
      const { done, value } = await rd.read(); buf += dec.decode(value, { stream: !done }); const lines = buf.split('\n'); buf = lines.pop()!;
      for (const l of lines) { if (!l) continue; const e = JSON.parse(l); if (e.text) { text += e.text; onText?.(text); } if (e.proposals) onProposals?.(e.proposals); if (e.error) throw new BackendError(e.error, e.code); }
      if (done) return text;
    }
  },
  async speak(text) { if (!('speechSynthesis' in window)) throw new BackendError('Voice is not available in this browser.', 'no_tts'); const u = new SpeechSynthesisUtterance(text.slice(0, 3000)); u.lang = 'en-IN'; u.rate = 0.92; speechSynthesis.cancel(); speechSynthesis.speak(u); },
  async research(prompt, signal) { return (await (await call('/api/ai/research', { method: 'POST', body: JSON.stringify({ prompt }), signal })).json()).text; },
  async protein(meal, signal) { return (await (await call('/api/ai/protein', { method: 'POST', body: JSON.stringify({ meal }), signal })).json()).text; },
  async upload(blob) { return (await (await call('/api/files', { method: 'POST', body: blob, headers: { 'content-type': blob.type } })).json()).id; },
  fileUrl: (id) => `/api/files/${id}`,
  async download(name, text, type) { const u = URL.createObjectURL(new Blob([text], { type })), a = document.createElement('a'); a.href = u; a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); },
  async signOut() { await call('/api/auth/logout', { method: 'POST' }); location.href = '/login'; },
};
