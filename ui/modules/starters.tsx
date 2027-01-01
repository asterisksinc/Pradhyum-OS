import { useState } from 'react';
import { HOOK_PATTERNS, messagesFor, stepsFor } from '../../lib/starters';
import { live } from '../../lib/engine';
import { create, toast, useData } from '../store';
import { Btn, Chip, Copy, Go, Modal, Seg } from '../kit';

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
  return <Modal title="Hook patterns" onClose={close}><p className="sub" style={{ marginBottom: 8 }}>Pick one and fill in the brackets with something true.</p><ul className="list">{HOOK_PATTERNS.map(([kind, text]) => <li key={text} style={{ paddingInline: 0 }}><button type="button" className="tt bd" onClick={() => { on(text, kind); close(); }}>{text}</button><Chip>{kind}</Chip></li>)}</ul></Modal>;
}
