import { useState } from 'react';
import { messagesFor, stepsFor } from '../../lib/starters';
import { HOOKS, HOOK_KINDS, PLAYBOOK } from '../../lib/content-kit';
import { live } from '../../lib/engine';
import { create, toast, useData } from '../store';
import { Btn, Card, Copy, Go, Modal, Seg } from '../kit';

/** Small steps for a task, from a fixed list by the kind of work. Edit them, then add. */
export function StepsSheet({ id, close }: { id: string; close: () => void }) {
  const D = useData(), t = live(D.tasks).find((x) => x.id === id), subs = live(D.subtasks).filter((s) => s.task_id === id), [v, set] = useState(() => (t ? stepsFor(t as any).filter((x) => !subs.some((s) => s.title === x)).join('\n') : '')); if (!t) return null; const lines = v.split('\n').map((x) => x.replace(/^[-*•\d.)\s]+/, '').trim()).filter(Boolean);
  return <Modal title="Break it down" onClose={close} foot={<><Btn onClick={close}>Cancel</Btn><Go k="pri" disabled={!lines.length} on={async () => { for (const [i, title] of lines.slice(0, 20).entries()) await create('subtasks', { task_id: id, title: title.slice(0, 290), sort: subs.length + i }); close(); toast(`${lines.length} step${lines.length > 1 ? 's' : ''} added`); }}>Add {lines.length || ''} step{lines.length === 1 ? '' : 's'}</Go></>}><p style={{ marginBottom: 4 }}>{t.title}</p><p className="sub" style={{ marginBottom: 12 }}>The usual steps for this kind of work. Change them to fit, one on each line.</p><label className="sr" htmlFor="st-v">Steps, one per line</label><textarea id="st-v" className="in" data-first rows={9} value={v} onChange={(e) => set(e.target.value)} /></Modal>;
}
/** A ready message for one lead, to edit and copy. Nothing is sent from here. */
export function MessageSheet({ id, close }: { id: string; close: () => void }) {
  const l = live(useData().leads).find((x) => x.id === id), list = l ? messagesFor(l) : [], [k, setK] = useState(list[0]?.name ?? ''), [v, set] = useState(list[0]?.text ?? ''); if (!l) return null;
  return <Modal title={`Message to ${l.contact || l.name}`} onClose={close} foot={<><Btn onClick={close}>Close</Btn>{l.email && <a className="btn" href={`mailto:${l.email}?body=${encodeURIComponent(v)}`}>Open in email</a>}<Copy text={v} /></>}><div className="stack"><Seg label="Kind of message" value={k} on={(x) => { setK(x); set(list.find((m) => m.name === x)!.text); }} options={list.map((m) => [m.name, m.name] as [string, string])} /><label className="sr" htmlFor="ms-v">Message</label><textarea id="ms-v" className="in" data-first rows={12} value={v} onChange={(e) => set(e.target.value)} /><p className="sub">{/\[[^\]]+\]/.test(v) ? 'Fill in the parts in square brackets. They are what makes it worth reading.' : 'Read it once aloud, then copy it.'}</p></div></Modal>;
}
export function HookPatterns({ on, close }: { on: (text: string, kind: string) => void; close: () => void }) {
  return <Modal title="Hook patterns" big onClose={close}><HookList on={(t, k) => { on(t, k); close(); }} /></Modal>;
}
/** Every pattern with an example, why it works and, where there is one, a reel that did well with it. */
export function HookList({ on }: { on: (text: string, kind: string) => void }) {
  const [k, setK] = useState(''), [q, setQ] = useState(''), xs = HOOKS.filter((h) => (!k || h.kind === k) && `${h.text} ${h.eg}`.toLowerCase().includes(q.trim().toLowerCase())), kinds = HOOK_KINDS.filter((x) => xs.some((h) => h.kind === x.kind));
  return <div className="stack" style={{ gap: 14 }}><div className="row wrap"><input className="in bd" type="search" data-first aria-label="Find a pattern" placeholder="Find a pattern" value={q} onChange={(e) => setQ(e.target.value)} style={{ flex: '1 1 200px' }} /><select className="in" aria-label="Kind of hook" value={k} onChange={(e) => setK(e.target.value)} style={{ width: 190 }}><option value="">All kinds</option>{HOOK_KINDS.map((x) => <option key={x.kind}>{x.kind}</option>)}</select></div>
    {kinds.map((g) => <section key={g.kind}><h3 style={{ fontSize: 15 }}>{g.kind}</h3><p className="sub" style={{ marginBottom: 4 }}>{g.why}</p><ul className="list">{xs.filter((h) => h.kind === g.kind).map((h) => <li key={h.text} style={{ paddingInline: 0 }}><div className="bd"><span className="tt">{h.text}</span><span className="sub" style={{ display: 'block' }}>{h.eg}</span>{h.seen && <a className="sub" style={{ textDecoration: 'underline' }} href={h.seen[1]} target="_blank" rel="noreferrer">{h.seen[0]}</a>}</div><Btn k="sm" onClick={() => on(h.text, h.kind)}>Use</Btn></li>)}</ul></section>)}{!xs.length && <p className="sub">No pattern matches that.</p>}</div>;
}
/** The whole system on one page: first seconds, formats, series, asks, captions, the week and the checks. */
export function Playbook() { return <div className="grid g2" style={{ alignItems: 'start' }}>{PLAYBOOK.map((b) => <Card key={b.title} title={b.title} pad>{b.note && <p className="sub" style={{ marginBottom: 10 }}>{b.note}</p>}<dl className="stack" style={{ gap: 10 }}>{b.items.map((i) => <div key={i.name}><dt style={{ fontSize: 13.5 }}>{i.name}</dt><dd className="sub">{i.text}{i.url && <> <a style={{ textDecoration: 'underline' }} href={i.url} target="_blank" rel="noreferrer">Source</a></>}</dd></div>)}</dl></Card>)}</div>; }
