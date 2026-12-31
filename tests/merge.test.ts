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
