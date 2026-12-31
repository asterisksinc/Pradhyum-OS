import { useDeferredValue, useMemo, useState } from 'react';
import { mergeTwins } from '../lib/merge';
import { backend, toast, useData } from './store';
import { Btn, Confirm } from './kit';
const WORD: Record<string, string> = { companies: 'areas', clients: 'clients', projects: 'projects', goals: 'goals', milestones: 'milestones', habits: 'habits', supplements: 'supplements', pillars: 'content pillars', reminders: 'reminders', categories: 'money categories', training_plans: 'training days', body_metrics: 'weigh-ins', wishes: 'wishes', activities: 'activities', leads: 'leads', books: 'books', accounts: 'empty bank accounts', payables: 'fixed costs', ig_stats: 'Instagram readings', trend_reels: 'reels' };
/** Shown only when things are in the app twice. Nothing changes until you press the button and confirm. */
export function Twins() {
  const D = useDeferredValue(useData()), t = useMemo(() => mergeTwins(D), [D]), [ask, setAsk] = useState(false); if (!t.extra) return null;
  const list = Object.entries(t.by).sort((a, b) => b[1] - a[1]).map(([k, n]) => `${n} ${WORD[k] ?? k}`).join(', ');
  return <><div className="twins" role="status"><span><b>{t.extra} item{t.extra === 1 ? ' is' : 's are'} in here twice.</b> Merge them into one copy each.</span><Btn k="pri sm" onClick={() => setAsk(true)}>Merge duplicates</Btn></div>
    {ask && <Confirm title="Merge duplicates?" text={`${list}. One copy of each stays, with its tasks, links and notes joined together. Bank balances and payments do not change.`} yes={`Merge ${t.extra}`} onYes={async () => { await backend.bulk(t.rows); toast(`${t.extra} duplicates merged`); }} onClose={() => setAsk(false)} />}</>;
}
