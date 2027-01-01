import { useEffect, useRef, useState } from 'react';
import { ArrowUp, Brain, Check, Pencil, RotateCcw, Trash2, X } from 'lucide-react';
import type { Row } from '../schema/entities';
import { live } from '../lib/engine';
import { answer, type Answer } from '../lib/answer';
import { recall, secretIn, teachIn, TOPICS_MEM } from '../lib/memory';
import { clean } from '../lib/words';
import { create, data, erase, fail, go, openForm, run, toast, today, ui, update, useData, useUI, type AskReq } from './store';
import { follow } from './actions';
import { Btn, Copy, Go, Ib, Md } from './kit';

type Turn = { q: string; a: Answer; facts?: string[] };
export const START = ['Brief me for today', 'What should I do now?', 'How much money do I have?', 'Who should I contact today?', 'What bills are due?', 'What am I avoiding?', 'What should I eat to hit my protein?', 'What can you answer?'];
export const MEM_FIELDS = ['question', 'answer', 'words', 'topic'];

/** Saves one fact. The same question is updated rather than kept twice. */
export async function teach(question: string, answerText: string, topic = 'Other') {
  const q = question.trim().slice(0, 290), a = answerText.trim().slice(0, 4000); if (q.length < 2 || !a) throw new Error('Write both the question and the answer.'); const bad = secretIn(`${q} ${a}`); if (bad) throw new Error(`I don’t keep ${bad}. Use a password manager for those.`);
  const old = live(data().memories).find((m) => clean(m.question) === clean(q)), row = old ? await update('memories', old.id, { answer: a }) : await create('memories', { question: q, answer: a, topic });
  for (const x of live(data().questions).filter((y) => y.status === 'open' && (clean(y.question) === clean(q) || recall(data(), y.question)[0]?.m.question === q))) await update('questions', x.id, { status: 'answered' });
  return { row, old: !!old };
}
/** Keeps a list of what it could not answer, so he knows what to teach next. */
const missed = async (q: string) => { if (q.length < 4 || secretIn(q)) return; const o = live(data().questions).find((x) => clean(x.question) === clean(q)); if (o) { if (o.status !== 'ignored') await update('questions', o.id, { times: o.times + 1, last_on: today(), status: 'open' }); } else await create('questions', { question: q.slice(0, 290), times: 1, last_on: today(), status: 'open' }); };

export function TeachForm({ question, onDone }: { question: string; onDone: (a: string) => void }) {
  const [a, set] = useState(''), [err, setErr] = useState(''), save = async () => { try { await teach(question, a); onDone(a.trim()); } catch (e) { setErr((e as Error).message); } };
  return <form className="teach" onSubmit={(e) => { e.preventDefault(); save(); }}><label className="sr" htmlFor={'tf-' + question.length}>Answer to “{question}”</label><textarea id={'tf-' + question.length} className="in" rows={2} value={a} aria-invalid={!!err} placeholder="Type the answer once. I keep it." onChange={(e) => { set(e.target.value); setErr(''); }} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); save(); } }} />{err && <p className="err" role="alert">{err}</p>}<Btn k="sm pri" type="submit" disabled={!a.trim()} icon={Check}>Teach it</Btn></form>;
}
export function Assistant({ req }: { req: AskReq }) {
  const D = useData(), [turns, setTurns] = useState<Turn[]>([]), [text, setText] = useState(''), box = useRef<HTMLDivElement>(null), close = () => ui({ ask: null });
  const say = (q: string, text_: string, more: Partial<Answer> = {}, facts?: string[]) => setTurns((t) => [...t, { q, a: { kind: 'chat', text: text_, from: '', ...more }, facts }]);
  const send = async (raw: string) => {
    const q = raw.trim(); if (!q) return; setText('');
    try {
      const t = teachIn(q); if (t && !/\?$/.test(q)) { const { row, old } = await teach(t.question, t.answer); return say(q, `${old ? 'Updated' : 'Saved'}. Ask me about “${t.question}” any time.`, { memory: [row.id] }); }
      const f = /^(?:please\s+)?forget\s+(?:about\s+|that\s+)?(.+)$/i.exec(q); if (f) { const hits = recall(data(), f[1]).slice(0, 5); return hits.length ? say(q, hits.length === 1 ? 'I know this about it. Delete it?' : 'I know these. Delete the ones you want gone.', {}, hits.map((h) => h.m.id)) : say(q, 'I have nothing stored about that.'); }
      const a = answer(data(), q, Date.now(), turns.at(-1)?.a.ctx); setTurns((x) => [...x, { q, a }]); if (a.kind === 'none') await missed(q);
    } catch (e) { say(q, (e as Error).message); }
  };
  const ask_ = useRef(send); ask_.current = send; useEffect(() => { setTurns([]); if (req.prompt) { const t = setTimeout(() => ask_.current(req.prompt!), 0); return () => clearTimeout(t); } }, [req.key]);
  useEffect(() => { const el = box.current?.querySelector('.msg.user:last-of-type') ?? null; const all = box.current?.querySelectorAll<HTMLElement>('.msg.user'), at = all?.[all.length - 1] ?? el as HTMLElement | null; if (at && box.current) box.current.scrollTo({ top: at.offsetTop - box.current.offsetTop - 12 }); }, [turns.length]);
  const jump = (to: string) => { if (innerWidth < 1100) close(); if (/^(task:|add:|sheet:|do:)/.test(to)) follow(to); else go(to); }, fact = (id: string): Row | undefined => live(D.memories).find((m) => m.id === id);
  return <aside className="drawer" role="dialog" aria-label="Ask" onKeyDown={(e) => { if (e.key === 'Escape') close(); }}><div className="m-h"><h2>Ask</h2><Ib label="Open Memory" icon={Brain} onClick={() => { go('memory'); if (innerWidth < 1100) close(); }} /><Ib label="Start again" icon={RotateCcw} disabled={!turns.length} onClick={() => setTurns([])} /><Ib label="Close" icon={X} onClick={close} /></div>
    <div className="msgs" ref={box} aria-live="polite">{!turns.length && <div><p className="sub" style={{ marginBottom: 14 }}>Answers from your records and the {live(D.memories).length} facts you taught me. Nothing leaves this portal, and I say so when I don’t know.</p><div className="stack" style={{ gap: 7, justifyItems: 'start' }}>{START.map((q) => <Btn key={q} onClick={() => send(q)}>{q}</Btn>)}</div></div>}
      {turns.map((t, i) => <div key={i} style={{ display: 'contents' }}><div className="msg user">{t.q}</div><div className="msg assistant"><Md text={t.a.text} />
        {t.facts?.map(fact).filter((m): m is Row => !!m).map((m) => <div key={m.id} className="row factrow"><div className="bd"><span className="tt">{m.question}</span><p className="sub">{m.answer.slice(0, 160)}</p></div><Go k="sm bad" icon={Trash2} on={async () => { await erase('memories', m.id); toast('Forgotten'); }}>Delete</Go></div>)}
        {t.a.kind === 'none' && (fact_(D, t.q) ? <p className="sub" style={{ marginTop: 8 }}>You taught me this now: {fact_(D, t.q)!.answer}</p> : <><TeachForm question={t.q.replace(/\s+/g, ' ')} onDone={() => toast('Learned. Ask again any time.')} />{!!t.a.try?.length && i === turns.length - 1 && <div style={{ marginTop: 14 }}><p className="sub" style={{ marginBottom: 7 }}>Close to what I can answer:</p><div className="stack" style={{ gap: 7, justifyItems: 'start' }}>{t.a.try.map((q) => <Btn k="sm" key={q} onClick={() => send(q)}>{q}</Btn>)}</div></div>}</>)}
        {(t.a.from || t.a.go) && <div className="row wrap src">{t.a.go && <Btn k="sm" onClick={() => jump(t.a.go!.to)}>{t.a.go.label}</Btn>}{t.a.kind === 'memory' && t.a.memory?.length === 1 && fact(t.a.memory[0]) && <Btn k="sm" icon={Pencil} onClick={() => openForm({ table: 'memories', row: fact(t.a.memory![0])!, fields: MEM_FIELDS })}>Change</Btn>}{t.a.kind !== 'chat' && <Copy text={t.a.text.replace(/\*\*/g, '')} />}{t.a.from && <span className="sub">{t.a.from}</span>}</div>}</div></div>)}</div>
    <form className="ask" onSubmit={(e) => { e.preventDefault(); send(text); }}><textarea className="in" rows={1} aria-label="Your question" placeholder="Ask, or type “Remember that…”" value={text} onChange={(e) => setText(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(text); } }} /><Btn k="pri" type="submit" aria-label="Ask" disabled={!text.trim()}><ArrowUp size={17} aria-hidden /></Btn></form></aside>;
}
const fact_ = (D: ReturnType<typeof data>, q: string) => live(D.memories).find((m) => clean(m.question) === clean(q));
export const AssistantHost = () => { const { ask } = useUI(); return ask ? <Assistant req={ask} /> : null; };
export { TOPICS_MEM };
