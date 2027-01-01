import { useRef, useState } from 'react';
import { ArrowUp, ExternalLink, ListChecks, Repeat, Star, Trash2, X } from 'lucide-react';
import { type Row } from '../../schema/entities';
import { live } from '../../lib/engine';
import { consult, FIELDS, FOR_NOW, LABEL, MINDS, type Mind } from '../../lib/minds';
import { fShort } from '../../lib/time';
import { create, erase, fail, run, today as T, toast, update, useData } from '../store';
import { addTask } from '../actions';
import { Btn, Card, Chip, Copy, Empty, Go, I, Ib, Md, Modal, Page } from '../kit';

const initials = (n: string) => n.split(' ').map((w) => w[0]).slice(0, 2).join('');
const QS = ['How do I get paid on time?', 'I know what to do and still avoid sales. What now?', 'How should I price a monthly retainer?', 'I have five projects open. Which one first?'];

export default function Mindroom() {
  const D = useData(), today = T(), [field, setField] = useState<string>('For you now'), [picks, setPicks] = useState<Mind[]>([]), [q, setQ] = useState(''), [out, setOut] = useState(''), [err, setErr] = useState(''), [open, setOpen] = useState<Mind | null>(null), [saved, setSaved] = useState<Row | null>(null), box = useRef<HTMLTextAreaElement>(null);
  const list = MINDS.filter((m) => (field === 'For you now' ? FOR_NOW.includes(m.id) : m.field === field)), past = live(D.mind_chats).sort((a, b) => Number(!!b.starred) - Number(!!a.starred) || (a.created_at! < b.created_at! ? 1 : -1)), row = saved && past.find((x) => x.id === saved.id);
  const toggle = (m: Mind) => setPicks((p) => (p.some((x) => x.id === m.id) ? p.filter((x) => x.id !== m.id) : [...p, m].slice(-3)));
  const send = async (text = q) => {
    if (!text.trim()) return; setErr(''); setQ(text); setSaved(null); const r = consult(text, picks); if (!r) { setOut(''); return setErr('None of these ideas match that question. Pick one or two people below and ask again.'); }
    setOut(r.text); setSaved(await create('mind_chats', { question: text.trim().slice(0, 290), minds: r.minds.map((m) => m.name).join(', '), answer: r.text.slice(0, 19000), date: today }).catch((e) => { fail(e); return null; }));
  };
  const habit = async (m: Mind) => { if (live(D.habits).some((h) => h.name === m.habit.name && h.active)) return toast('You already track that habit'); await create('habits', { name: m.habit.name, source: 'manual', target: 5, grace: 2, sort: 50 }); toast(`“${m.habit.name}” is in your habits`); setOpen(null); };
  const task = (text: string) => addTask({ title: text, due_date: today });
  return <Page title="The Mindroom">
    <section className="now"><p className="q">{picks.length ? `Asking ${picks.map((p) => p.name).join(' and ')}` : 'Documented ideas, matched to your question'}</p>
      <form onSubmit={(e) => { e.preventDefault(); send(); }}><textarea ref={box} className="mind-in" rows={2} aria-label="Your question" placeholder="What are you stuck on?" value={q} onChange={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) { e.preventDefault(); send(); } }} />
        <div className="row wrap" style={{ gap: 8 }}>{picks.map((p) => <button key={p.id} type="button" className="pill" onClick={() => toggle(p)} aria-label={`Remove ${p.name}`}><span>{p.name}</span><X size={14} aria-hidden /></button>)}<span className="sp" /><Btn k="pri" type="submit" icon={ArrowUp} disabled={!q.trim()}>Ask</Btn></div></form>
      {!out && <div className="row wrap" style={{ gap: 7, marginTop: 14 }}>{QS.map((x) => <button key={x} type="button" className="pill" style={{ maxWidth: '100%' }} onClick={() => send(x)}><span>{x}</span></button>)}</div>}</section>
    {(out || err) && <div style={{ marginTop: 14 }}><Card pad>{err ? <p role="alert">{err}</p> : <><div className="read" aria-live="polite"><Md text={out} /></div><><p className="sub" style={{ marginTop: 16 }}>{LABEL} These are their published ideas, not their words about you.</p><div className="row wrap" style={{ marginTop: 12, gap: 8 }}><Btn k="sm" icon={ListChecks} onClick={() => task(q.trim().slice(0, 120))}>Make it a task</Btn>{row && <Btn k="sm" icon={Star} aria-pressed={!!row.starred} onClick={() => run(update('mind_chats', row.id, { starred: !row.starred }))}>{row.starred ? 'Starred' : 'Star'}</Btn>}<Copy text={out} /></div></></>}</Card></div>}
    <div className="row wrap" style={{ margin: '26px 0 12px', gap: 8 }}><h2 className="t">{field === 'For you now' ? 'Six that fit where you are' : field}</h2><span className="sp" /><div className="row wrap" style={{ gap: 6 }}>{['For you now', ...FIELDS].map((f) => <button key={f} type="button" className="pill" aria-pressed={f === field} onClick={() => setField(f)}><span>{f}</span></button>)}</div></div>
    <div className="grid g3">{list.map((m) => { const on = picks.some((x) => x.id === m.id); return <section key={m.id} className="card pad mind" aria-label={m.name}><div className="row"><span className="av" aria-hidden>{initials(m.name)}</span><div className="bd"><button type="button" className="tt" onClick={() => setOpen(m)}>{m.name}</button><span className="sub" style={{ display: 'block' }}>{m.known}</span></div></div><p style={{ margin: '14px 0' }}>{m.ideas[0]}</p><div className="row" style={{ marginTop: 'auto' }}><Btn k={on ? 'sm pri' : 'sm'} aria-pressed={on} onClick={() => { toggle(m); if (!on) box.current?.focus(); }}>{on ? 'Asking' : 'Ask'}</Btn><Btn k="sm ghost" onClick={() => setOpen(m)}>The habit</Btn></div></section>; })}</div>
    {past.length > 0 && <div style={{ marginTop: 22 }}><Card title="Earlier answers"><ul className="list">{past.slice(0, 30).map((x) => <li key={x.id}><div className="bd"><button type="button" className="tt" onClick={() => { setSaved(x); setQ(x.question); setOut(x.answer); setErr(''); scrollTo({ top: 0, behavior: 'smooth' }); }}>{x.question}</button><span className="mt">{fShort(x.date)}, {x.minds}</span></div><Ib sm label={x.starred ? 'Remove star' : 'Star'} icon={Star} aria-pressed={!!x.starred} style={x.starred ? { color: 'var(--accent)' } : undefined} onClick={() => run(update('mind_chats', x.id, { starred: !x.starred }))} /><Ib sm label="Delete answer" icon={Trash2} onClick={() => run(erase('mind_chats', x.id))} /></li>)}</ul></Card></div>}
    {open && <Modal title={open.name} onClose={() => setOpen(null)} foot={<><Btn icon={ListChecks} onClick={() => { task(open.habit.how); setOpen(null); }}>Do it today</Btn><Go k="pri" icon={Repeat} on={() => habit(open).then(() => 0, fail)}>Start this habit</Go></>}><div className="stack"><p className="sub">{open.known}</p><ul style={{ display: 'grid', gap: 9 }}>{open.ideas.map((i) => <li key={i}>{i}</li>)}</ul><dl className="facts"><dt>Habit to borrow</dt><dd>{open.habit.name}. {open.habit.how}</dd><dt>Measure</dt><dd>{open.habit.measure}</dd><dt>Limit</dt><dd>{open.habit.limit}</dd><dt>From</dt><dd>{open.url ? <a href={open.url} target="_blank" rel="noreferrer">{open.from} <I of={ExternalLink} s={12} /></a> : open.from} <Chip>{open.proof}</Chip></dd></dl></div></Modal>}
    {!list.length && <Card><Empty title="Nobody here yet" /></Card>}
  </Page>;
}
