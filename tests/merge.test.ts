import test from 'node:test'; import assert from 'node:assert/strict';
import { emptyData, type Data } from '../schema/entities'; import { clean } from '../schema/validate'; import { mergeImport } from '../lib/merge';
let n = 0; const mk = (t: string, r: any) => ({ ...clean(t, r), id: `00000000-0000-4000-8000-${String(++n).padStart(12, '0')}`, created_at: '2026-12-31T00:00:00Z', updated_at: '2026-12-31T00:00:00Z', deleted_at: null }) as any;
const put = (D: Data, t: string, r: any) => { const x = mk(t, r); (D as any)[t].push(x); return x; };
test('an import matches what is already here instead of adding it twice', () => {
  const D = emptyData(), site = put(D, 'goals', { title: 'Get abs', category: 'Fitness' }), cl = put(D, 'clients', { name: 'Capco Capacitors', status: 'active', color: '#111111' });
  const top = mk('goals', { title: 'Top', category: 'Lifestyle' }), abs = mk('goals', { title: 'get abs ', category: 'Fitness', parent_id: top.id }), kid = mk('goals', { title: 'New', category: 'Fitness', parent_id: abs.id }), c = mk('clients', { name: 'Capco Capacitors', status: 'active', color: '#222222', notes: 'n' }), task = mk('tasks', { title: 'T', client_id: c.id, goal_id: abs.id }), m = mk('milestones', { goal_id: abs.id, title: 'One' });
  const r = mergeImport(D, [{ table: 'tasks', row: task }, { table: 'goals', row: kid }, { table: 'goals', row: abs }, { table: 'goals', row: top }, { table: 'clients', row: c }, { table: 'milestones', row: m }]), f = (id: string) => r.rows.find((x) => x.row.id === id)?.row as any;
  assert.equal(r.matched, 2); assert.equal(r.added, 4); assert.equal(f(abs.id), undefined); assert.equal(f(kid.id).parent_id, site.id); assert.equal(f(task.id).client_id, cl.id); assert.equal(f(task.id).goal_id, site.id); assert.equal(f(m.id).goal_id, site.id); assert.equal(f(cl.id).color, '#111111'); assert.equal(f(cl.id).notes, 'n'); assert.equal(f(site.id).parent_id, top.id);
});
test('a bank account with a balance is never replaced by an import, and importing twice adds nothing', () => {
  const D = emptyData(), a = put(D, 'accounts', { name: 'Personal bank account', opening_balance: 500000, opening_date: '2026-12-31' }), b = mk('accounts', { name: 'My savings account', opening_balance: 0, opening_date: '2026-12-31' }), w = mk('wishes', { title: 'Watch' });
  const r = mergeImport(D, [{ table: 'accounts', row: b }, { table: 'wishes', row: w }]); assert.equal(r.matched, 1); assert.ok(!r.rows.some((x) => x.table === 'accounts' && ((x.row as any).id !== a.id || (x.row as any).opening_balance !== 500000)));
  for (const x of r.rows) if (x.table === 'wishes') (D as any).wishes.push(x.row); const again = mergeImport(D, [{ table: 'accounts', row: b }, { table: 'wishes', row: w }]); assert.ok(again.rows.every((x) => (x.row as any).id === w.id));
});

import { mergeTwins } from '../lib/merge';
test('twins become one: links move, blanks fill, the extra goes to the bin and nothing is lost', () => {
  const D = emptyData(), a = put(D, 'goals', { title: 'Get abs', category: 'Fitness' }), b = put(D, 'goals', { title: 'Get abs', category: 'Fitness', description: 'By June' }), kid = put(D, 'goals', { title: 'Kid', category: 'Fitness', parent_id: b.id }), m1 = put(D, 'milestones', { goal_id: a.id, title: 'One' }), m2 = put(D, 'milestones', { goal_id: b.id, title: 'One' }), t = put(D, 'tasks', { title: 'T', goal_id: a.id });
  const used = put(D, 'accounts', { name: 'Personal bank account', opening_date: '2026-12-31' }), idle = put(D, 'accounts', { name: 'My savings account', opening_date: '2026-12-31' }); put(D, 'balance_checks', { account_id: used.id, amount: 5000, date: '2026-12-31' });
  const r = mergeTwins(D), next = structuredClone(D) as any; for (const x of r.rows) { const i = next[x.table].findIndex((y: any) => y.id === x.row.id); next[x.table][i] = x.row; } const L = (k: string) => next[k].filter((x: any) => !x.deleted_at);
  assert.equal(r.extra, 3); assert.equal(L('goals').length, 2); assert.equal(L('milestones').length, 1); const g = L('goals').find((x: any) => x.title === 'Get abs'); assert.equal(g.description, 'By June'); assert.equal(L('tasks')[0].goal_id, g.id); assert.equal(L('milestones')[0].goal_id, g.id); assert.equal(L('goals').find((x: any) => x.title === 'Kid').parent_id, g.id); assert.deepEqual(L('accounts').map((x: any) => x.id), [used.id]); assert.equal(next.goals.length, 3); assert.equal(mergeTwins(next).extra, 0); void [m1, m2, t, kid, idle];
});
test('two accounts that both hold something are never merged', () => { const D = emptyData(); put(D, 'accounts', { name: 'A', opening_balance: 100, opening_date: '2026-12-31' }); put(D, 'accounts', { name: 'B', opening_balance: 200, opening_date: '2026-12-31' }); assert.equal(mergeTwins(D).extra, 0); });
