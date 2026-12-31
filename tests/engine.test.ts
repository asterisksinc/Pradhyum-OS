import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyData, type Data, type Row } from '../schema/entities';
import { clean, crossCheck, findDuplicate, InvalidRow } from '../schema/validate';
import { bedState, clientSummary, cyclesIn, lastTraining, sleepSummary, trainingToday, workLabel, alerts, balance, goalValue, hookResults, igSummary, mrrOn, mrrPath, reelProgress, budgets, business, dayTasks, doneDays, draftPlan, explain, facts, goalProgress, habitState, invoiceState, judgePurchase, nextOccurrence, personal, personalRecords, position, rankTasks, salesDay, sessionMinutes, protein, streak, vitamins, water, weekStreak } from '../lib/engine'; import { settings } from '../lib/engine';
import { parseProfile, parseTrends, parseVidiq, checkProposals } from '../lib/ai';
import { addDays, addMonths, dayOf, instant, minuteOf, rs, toMin, toPaise, weekStart } from '../lib/time';

const T = '2026-12-30'; // a Wednesday
let n = 0;
const make = (rows: Record<string, Partial<Row>[]>): Data => {
  const D = emptyData();
  for (const [t, rs_] of Object.entries(rows)) D[t] = rs_.map((r) => ({ id: r.id ?? `id${++n}`, created_at: '2026-12-01T00:00:00Z', ...clean(t, r), ...(r.deleted_at ? { deleted_at: r.deleted_at } : {}) }) as Row);
  return D;
};
const acc = [{ id: 'biz', name: 'Current', ledger: 'business', opening_balance: 10000000, opening_date: '2026-12-01' }, { id: 'me', name: 'Savings account', ledger: 'personal', opening_balance: 2000000, opening_date: '2026-12-01' }, { id: 'sav', name: 'Emergency', ledger: 'personal', kind: 'savings', opening_balance: 0, opening_date: '2026-12-01' }];
const cats = [{ id: 'food', name: 'Food' }, { id: 'shop', name: 'Shopping', discretionary: true }, { id: 'emp', name: 'Employee salaries', ledger: 'business' }, { id: 'ref', name: 'Refunds', ledger: 'business' }];

test('days follow India time, not UTC', () => {
  assert.equal(dayOf('2026-12-30T19:00:00Z'), '2026-12-31');
  assert.equal(minuteOf('2026-12-30T19:00:00Z'), 30);
  assert.equal(instant('2026-12-31', '00:30'), '2026-12-30T19:00:00.000Z');
  assert.equal(addMonths('2026-01-31', 1), '2026-02-28');
  assert.equal(weekStart(T), '2026-12-28');
  assert.equal(nextOccurrence('2027-01-01', 'weekdays'), '2027-01-04');
});
test('money parses and prints without rounding errors', () => {
  assert.equal(toPaise('₹1,250.50'), 125050); assert.equal(toPaise('0.1'), 10); assert.equal(toPaise('abc'), null); assert.equal(toPaise('1.999'), null);
  assert.equal(rs(125050), '₹1,250.50'); assert.equal(rs(-10000000), '−₹1,00,000');
});
test('breaks are excluded from working time, including a running one', () => {
  const D = make({ work_sessions: [{ id: 's', date: T, started_at: `${T}T04:00:00Z`, ended_at: `${T}T08:00:00Z` }], breaks: [{ session_id: 's', started_at: `${T}T05:00:00Z`, ended_at: `${T}T05:30:00Z` }, { session_id: 's', started_at: `${T}T07:45:00Z` }] });
  assert.equal(sessionMinutes(D.work_sessions[0], D), 195);
});
test('an accidental punch-in does not count as a workday', () => {
  const D = make({ work_sessions: [{ date: T, started_at: `${T}T04:00:00Z`, ended_at: `${T}T04:03:00Z` }, { date: '2026-12-29', started_at: '2026-12-29T04:00:00Z', ended_at: '2026-12-29T07:00:00Z' }] });
  assert.deepEqual([...doneDays(D, 'work')], ['2026-12-29']);
});
test('streaks: today never breaks, grace is weekly, rest days are free', () => {
  const s = (d: string[], g = 0, days?: number[]) => streak(new Set(d), T, g, days).current;
  assert.equal(s(['2026-12-28', '2026-12-29']), 2);
  assert.equal(s(['2026-12-28']), 0);
  assert.equal(s(['2026-12-28'], 1), 1);
  assert.equal(s(['2026-12-26', '2026-12-28', '2026-12-29'], 0, [0, 1, 2, 3, 4, 5]), 3); // Sunday off
  assert.equal(s([]), 0);
  assert.equal(weekStreak(['2026-12-28', '2026-12-29', '2026-12-22', '2026-12-23'], T, 2).current, 2);
});
test('salary moves between ledgers without becoming new income', () => {
  const D = make({ accounts: acc, categories: cats, transactions: [
    { ledger: 'business', type: 'income', amount: 5000000, date: T, account_id: 'biz' },
    { ledger: 'business', type: 'transfer', amount: 3000000, date: T, account_id: 'biz', to_account_id: 'me' },
    { ledger: 'personal', type: 'transfer', amount: 500000, date: T, account_id: 'me', to_account_id: 'sav' },
    { ledger: 'personal', type: 'expense', amount: 400000, date: T, account_id: 'me', category_id: 'food' }] });
  const p = personal(D, '2026-12'), b = business(D, '2026-12', T), pos = position(D);
  assert.equal(p.income, 3000000); assert.equal(p.net, 2600000); assert.equal(p.saved, 500000);
  assert.equal(b.collected, 5000000); assert.equal(b.ownerPay, 3000000); assert.equal(b.profit, 5000000); assert.equal(b.cashFlow, 2000000);
  assert.equal(p.net + b.cashFlow, 5000000 - 400000); // both ledgers together: only real money in and out
  assert.equal(pos.total, 12000000 + 5000000 - 400000);
  assert.equal(balance(D, D.accounts[0]), 12000000);
});
test('an invoice is not cash until it is paid', () => {
  const D = make({ accounts: acc, categories: cats, invoices: [{ id: 'i1', client: 'A', amount: 8000000, issue_date: '2026-12-05', due_date: '2026-12-20' }, { client: 'B', amount: 100, issue_date: '2026-12-05', status: 'cancelled' }, { client: 'C', amount: 900, issue_date: '2026-12-05', status: 'draft' }], transactions: [
    { ledger: 'business', type: 'income', amount: 3000000, date: T, account_id: 'biz', invoice_id: 'i1' }, { ledger: 'business', type: 'income', amount: 200000, date: T, account_id: 'biz' },
    { ledger: 'business', type: 'expense', amount: 2500000, date: T, account_id: 'biz', category_id: 'emp' }, { ledger: 'business', type: 'expense', amount: 100000, date: T, account_id: 'biz', category_id: 'ref' }] });
  const b = business(D, '2026-12', T);
  assert.equal(b.earned, 8100000); assert.equal(b.collected, 3200000); assert.equal(b.receivable, 5000000); assert.equal(b.costs, 2500000); assert.equal(b.profit, 5600000); assert.equal(b.cashFlow, 600000);
  assert.equal(invoiceState(D, D.invoices[0], T).status, 'overdue');
});
test('ledgers cannot mix', () => {
  const D = make({ accounts: acc, categories: cats }), e = (r: object) => Object.keys(crossCheck('transactions', { type: 'expense', ledger: 'personal', ...r }, D));
  assert.deepEqual(e({ account_id: 'biz', category_id: 'food' }), ['account_id']); assert.deepEqual(e({ account_id: 'me', category_id: 'emp' }), ['category_id']); assert.deepEqual(e({ account_id: 'me', category_id: 'food' }), []);
  assert.deepEqual(e({ type: 'transfer', account_id: 'me', to_account_id: 'me' }), ['to_account_id']); assert.deepEqual(e({ account_id: 'gone' }), ['account_id']);
});
test('budget levels at 70, 90, 100 and past 100; deleted rows never count', () => {
  const at = (amt: number) => budgets(make({ categories: cats, budgets: [{ category_id: 'shop', amount: 100000 }], transactions: [{ type: 'expense', amount: amt, date: T, category_id: 'shop' }, { type: 'expense', amount: 99999, date: T, category_id: 'shop', deleted_at: 'x' }, { type: 'expense', amount: 5000, date: '2026-11-30', category_id: 'shop' }] }), T)[0];
  assert.deepEqual([69999, 70000, 90000, 100000, 100001].map((a) => at(a).level), ['ok', 'warn', 'high', 'full', 'over']);
  assert.equal(at(60000).perDay, 20000); // two days left, today included
});
test('purchase rules challenge weak reasons and protect real needs', () => {
  const D = make({ accounts: acc, categories: cats, budgets: [{ amount: 3000000 }], transactions: [{ type: 'expense', amount: 2550000, date: T, category_id: 'food', account_id: 'sav' }], payables: [{ name: 'Rent', amount: 1500000, due_date: '2027-01-05' }] });
  const j = (r: object) => judgePurchase(D, { item: 'x', ledger: 'personal', amount: 100000, reason: 'a reason', necessary: false, urgent: false, owns_similar: false, earns: false, ...r } as unknown as Row, T);
  assert.equal(j({ owns_similar: true }).verdict, 'Do not buy'); assert.equal(j({ urgent: true, reason: '' }).classification, 'Impulsive purchase'); assert.equal(j({ necessary: true }).verdict, 'Buy');
  assert.equal(j({ amount: 460000 }).verdict, 'Do not buy'); assert.equal(j({ earns: true, amount: 460000 }).verdict, 'Buy later'); assert.equal(j({ necessary: true, amount: 600000 }).verdict, 'Find a cheaper option');
  assert.match(j({}).why.join(' '), /used 85%/); assert.equal(j({ amount: 300000 }).cooling_until, '2027-01-06');
});
test('the next task is explainable; blocked and waiting work is skipped', () => {
  const D = make({ tasks: [{ id: 'a', title: 'Tidy folders', priority: 'P4', impact: 0 }, { id: 'b', title: 'Follow up with prospects', priority: 'P1', impact: 3, kind: 'sales', due_date: '2026-12-28', postpone_count: 2 }, { id: 'c', title: 'Ship', priority: 'P1', impact: 3, due_date: '2026-12-20' }, { id: 'd', title: 'Blocked', priority: 'P1', status: 'blocked' }], task_dependencies: [{ task_id: 'c', depends_on_id: 'a' }] });
  const r = rankTasks(D, T, 600); assert.deepEqual(r.map((x) => x.task.id), ['b', 'a']); assert.match(explain(r[0]), /top priority.*overdue|overdue.*top priority/i);
  D.tasks[0].status = 'done'; assert.deepEqual(rankTasks(D, T, 600).map((x) => x.task.id), ['b', 'c']);
  assert.match(crossCheck('task_dependencies', { task_id: 'a', depends_on_id: 'c' }, D).depends_on_id, /each other/);
});
test('the drafted day never overlaps and leaves slack', () => {
  const D = make({ tasks: Array.from({ length: 20 }, (_, i) => ({ title: 't' + i, estimate_min: 50 })), events: [{ title: 'Client', date: T, start: '11:00', minutes: 60 }] });
  const p = draftPlan(D, T, 540), all = [...p.blocks, { start: '11:00', minutes: 60 }].map((b) => [toMin(b.start), toMin(b.start) + b.minutes]).sort((a, b) => a[0] - b[0]);
  all.slice(1).forEach((x, i) => assert.ok(x[0] >= all[i][1], 'overlap')); assert.ok(p.used <= p.capacity); assert.ok(p.skipped.length > 0); assert.equal(p.blocks.filter((b) => b.kind === 'sales').length, 1); assert.ok(p.blocks.some((b) => b.kind === 'fitness'));
  assert.ok(draftPlan(D, T, 23 * 60 + 50).blocks.length === 0);
});
test('sales targets, habits and goals read real records', () => {
  const D = make({ sales_activities: [{ date: T, kind: 'Prospect researched', qty: 5 }, { date: T, kind: 'Email sent', qty: 5 }, { date: T, kind: 'Follow-up', qty: 2 }], habits: [{ id: 'h', name: 'Journal', source: 'journal' }], journal_entries: [{ date: T, body: '<p></p>' }], goals: [{ id: 'g', title: 'G' }, { title: 'child', parent_id: 'g', target_value: 10, current_value: 5 }] });
  assert.equal(salesDay(D, T).done, false); D.sales_activities[2].qty = 3; assert.equal(salesDay(D, T).done, true);
  assert.equal(habitState(D, D.habits[0], T).today, false); D.journal_entries[0].body = '<p>Hi</p>'; assert.equal(habitState(D, D.habits[0], T).today, true);
  assert.equal(goalProgress(D, D.goals[0]), 0.5);
});
test('alerts name what is avoided; private journals never reach Claude', () => {
  const D = make({ tasks: [{ title: 'Call Ravi', postpone_count: 3, due_date: '2026-12-20', original_due: '2026-12-10' }], journal_entries: [{ date: T, body: '<p>secret</p>', private: true }, { date: addDays(T, -1), body: '<p>open</p>' }] });
  const a = alerts(D, T, 18 * 60); assert.ok(a.some((x) => x.title.includes('Call Ravi'))); assert.ok(a.some((x) => x.key === 'sales-today' && x.level === 'high')); assert.equal(dayTasks(D, T).overdue.length, 1);
  const now = new Date(instant(T, '18:00')); assert.ok(!facts(D, now).includes('open\n') && !facts(D, now).includes('JOURNAL (')); const f = facts(D, now, { journal: true }); assert.ok(f.includes('open') && !f.includes('secret'));
});
test('validation rejects bad input and spots duplicates', () => {
  assert.throws(() => clean('tasks', {}), InvalidRow); assert.throws(() => clean('transactions', { amount: 0, date: T }), InvalidRow); assert.throws(() => clean('transactions', { amount: 10, date: '2026-02-30' }), InvalidRow); assert.throws(() => clean('leads', { name: 'x', website: 'javascript:alert(1)' }), InvalidRow);
  assert.equal(clean('leads', { name: 'x', website: 'a.com' }).website, 'https://a.com'); assert.ok(!('hack' in clean('tasks', { title: 'x', hack: 1 })));
  const D = make({ transactions: [{ type: 'expense', amount: 5000, date: T, merchant: 'Swiggy' }] }); assert.ok(findDuplicate({ id: 'z', type: 'expense', ledger: 'personal', amount: 5000, date: T, merchant: 'swiggy ' }, D));
  assert.throws(() => crossCheckThrow(), /longer/); function crossCheckThrow() { const e = crossCheck('work_sessions', { started_at: '2026-12-01T00:00:00Z', ended_at: '2026-12-03T00:00:00Z' }, D); throw new Error(e.ended_at); }
});
test('personal records use the heaviest set', () => {
  const D = make({ workouts: [{ id: 'w', date: T, minutes: 60 }], workout_sets: [{ workout_id: 'w', exercise: 'Curl', weight: 12, reps: 10 }, { workout_id: 'w', exercise: 'curl', weight: 15, reps: 6 }] });
  assert.equal(personalRecords(D)[0].weight, 15);
});
test('nutrition: training days need more water, protein follows weight, vitamins stay due until ticked', () => {
  const D = make({ supplements: [{ id: 'd3', name: 'D3', time: '09:00' }, { id: 'pre', name: 'Creatine', weekdays: 'training days' }], water_logs: [{ date: T, at: instant(T, '10:00'), ml: 500 }], body_metrics: [{ date: T, weight_kg: 76 }], meals: [{ what: 'Eggs', date: T, protein_g: 25 }, { what: 'Dal', date: T }] });
  assert.equal(water(D, T, 720).target, 4000); assert.equal(vitamins(D, T).length, 1); assert.equal(protein(D, T).target, 120); assert.equal(protein(D, T).g, 25); assert.equal(protein(D, T).unknown, 1);
  D.workouts.push({ id: 'w', date: T, type: 'MMA', minutes: 60 }); assert.equal(water(D, T, 720).target, 4000); assert.equal(water(D, T, 720, { ...settings(D), water_train_ml: 500 }).target, 4500); assert.equal(vitamins(D, T).length, 2);
  assert.ok(alerts(D, T, 720).some((a) => a.key === 'vitamins')); D.supplement_logs.push({ id: 'l', supplement_id: 'd3', date: T }, { id: 'm', supplement_id: 'pre', date: T }); assert.ok(!alerts(D, T, 720).some((a) => a.key === 'vitamins')); assert.ok(doneDays(D, 'vitamins').has(T));
  assert.ok(water(D, T, 1200).behind > 2000); assert.equal(water(D, T, 480).behind, 0);
});
test('recurring revenue counts only running retainers and shows the next step', () => {
  const D = make({ retainers: [{ client: 'A', amount: 4000000, start_date: '2026-10-01' }, { client: 'B', amount: 2000000, start_date: '2026-12-15' }, { client: 'Gone', amount: 9000000, start_date: '2026-01-01', end_date: '2026-11-30' }, { client: 'Later', amount: 100, start_date: '2027-02-01' }] });
  assert.equal(mrrOn(D, T), 6000000); const m = mrrPath(D, T); assert.equal(m.next, 10000000); assert.equal(m.clients, 2); assert.equal(m.last, 4000000 + 9000000);
});
test('linked goals add up from records', () => {
  const D = make({ goals: [{ id: 'f', title: 'F', target_value: 100000, auto: 'followers' }, { id: 'r', title: 'R', target_value: 365, auto: 'runs', start_date: '2026-12-29', target_date: '2027-12-31' }], ig_stats: [{ date: '2026-12-20', handle: 'pradhyum.dhondi', followers: 260 }, { date: T, handle: 'pradhyum.dhondi', followers: 275 }], workouts: [{ type: 'Run', date: '2026-12-01', minutes: 10 }, { type: 'Run', date: T, minutes: 10 }, { type: 'Run', date: T, minutes: 5 }, { type: 'MMA', date: T, minutes: 60 }] });
  assert.equal(goalValue(D, D.goals[0]), 275); assert.equal(goalValue(D, D.goals[1]), 1); assert.equal(igSummary(D, T).week!.by, 15); assert.ok(goalProgress(D, D.goals[0]) < 0.003);
});
test('reel steps, hook results and proposals', () => {
  const D = make({ content_items: [{ id: 'c', title: 'C', stage: 'Published' }], reel_steps: [{ content_id: 'c', step: 'Write script', sort: 0, done_on: T }, { content_id: 'c', step: 'Record video', sort: 1 }], hooks: [{ text: 'x', kind: 'Story', content_id: 'c' }], content_metrics: [{ content_id: 'c', date: T, views: 900 }] });
  assert.equal(reelProgress(D, 'c').next!.step, 'Record video'); assert.deepEqual(hookResults(D), [{ kind: 'Story', n: 1, median: 900 }]);
  const p = checkProposals(D, { changes: [{ op: 'create', table: 'tasks', fields: { title: 'Ok', status: 'done' } }, { op: 'create', table: 'transactions', fields: { amount: 1 } }, { op: 'create', table: 'shots', fields: { content_id: 'nope', what: 'x' } }, { op: 'update', table: 'tasks', id: 'nope', fields: {} }] });
  assert.equal(p.ok.length, 1); assert.ok(!('status' in p.ok[0].fields)); assert.equal(p.problems.length, 3);
});
test('trend sources are parsed without inventing numbers', () => {
  const v = parseVidiq(`## Instagram\n\n**@itsankurkohli** — "Cheap clients, and actually work against you"\n   299.2K views (26.7x their median of 11.2K) · 13K followers · posted 2026-12-23\n   https://www.instagram.com/reel/DhTGU3RNPPM\n   **reel_concept**: Why cheap clients hurt growth.\n   **niche**: Business\n   **hook_0_3s**:\n     visual: Creator at a table.\n     text: Cheap Clients Are Expensive!\n   **format**:\n     style: Talking head mixed with b-roll\n     template: Advice with visual metaphors.\n\n**@x.y** — "no link"\n   5 views`, T);
  assert.equal(v.length, 1); assert.deepEqual([v[0].views, v[0].outlier, v[0].creator_followers, v[0].posted_on, v[0].creator], [299200, 26.7, 13000, '2026-12-23', '@itsankurkohli']);
  const w = parseTrends('Sure: [{"topic":"A","source_url":"https://a.com","views":"lots"},{"topic":"no source"},{"topic":"J","source_url":"javascript:1"}]', T); assert.equal(w.length, 1); assert.equal(w[0].views, null); assert.equal(w[0].evidence, 'not stated'); assert.deepEqual(parseTrends('nope', T), []);
  assert.deepEqual(parseProfile('275 followers | 199 following | 23 posts'), { followers: 275, following: 199, posts: 23 });
});

test('sleep: past bedtime, slept already, debt and cycles', () => {
  const at = (d: string, t: string) => instant(d, t), D = make({ sleep_logs: [{ id: 'a', date: T, bed_at: at('2026-12-30', '02:00'), woke_at: at(T, '07:30') }, { id: 'b', date: '2026-12-29', bed_at: at('2026-12-28', '23:20'), woke_at: at('2026-12-29', '07:30') }] });
  assert.equal(bedState(D, +new Date(at('2026-12-31', '01:48'))).late, 138); assert.equal(bedState(D, +new Date(at(T, '07:20') )).late, null, 'woke within six hours'); assert.equal(bedState(D, +new Date(at(T, '22:50'))).until, 40);
  const z = sleepSummary(D, T); assert.equal(z.last!.min, 330); assert.equal(z.debt, 150); assert.equal(z.onTime, 1); assert.equal(z.bed, '00:40'); assert.equal(cyclesIn(330), 3); assert.deepEqual([...doneDays(D, 'sleep')], ['2026-12-29']);
  assert.ok(alerts(D, '2026-12-31', 108, undefined, +new Date(at('2026-12-31', '01:48'))).some((a) => a.key === 'bedtime' && a.level === 'high'));
  assert.ok(crossCheck('sleep_logs', { bed_at: at(T, '23:00'), woke_at: at(T, '07:00') }, emptyData()).woke_at);
});
test('clients: hours follow the session, its project or its task', () => {
  const s = (id: string, x: object) => ({ id, date: T, started_at: `${T}T05:00:00Z`, ended_at: `${T}T06:00:00Z`, kind: 'delivery', ...x }), D = make({ clients: [{ id: 'c', name: 'Capco Capacitors', status: 'active', sort: 0 }, { id: 'r', name: 'RYVO', status: 'past', sort: 1 }], projects: [{ id: 'p', name: 'ERP', client_id: 'c' }], tasks: [{ id: 't', title: 'x', client_id: 'c', status: 'todo' }], work_sessions: [s('1', { client_id: 'c' }), s('2', { project_id: 'p' }), s('3', { task_id: 't' }), s('4', { client_id: 'r' })], retainers: [{ id: 'm', client: 'capco capacitors ', amount: 500000, start_date: '2026-12-01' }] });
  const [c, r] = clientSummary(D, T); assert.equal(c.c.name, 'Capco Capacitors'); assert.equal(c.week, 180); assert.equal(c.open.length, 1); assert.equal(c.mrr, 500000); assert.equal(r.week, 60); assert.equal(workLabel(D, D.work_sessions[1]), 'Capco Capacitors, ERP');
});
test('the figure lights the last training day, from choices, then exercises, then the usual', () => {
  const D = make({ workouts: [{ id: 'a', date: '2026-12-28', type: 'Legs', minutes: 50 }, { id: 'b', date: '2026-12-29', type: 'Run', minutes: 20 }, { id: 'c', date: '2026-12-29', type: 'Push', minutes: 60 }], workout_sets: [{ id: 's', workout_id: 'c', exercise: 'Bench press' }], training_plans: [{ id: 'x', weekday: 'Wed', type: 'Pull', name: 'Pull' }, { id: 'y', weekday: 'Wed', type: 'Run', name: 'Run' }] });
  const t = lastTraining(D, T)!; assert.equal(t.date, '2026-12-29'); assert.deepEqual(t.muscles.sort(), ['arms', 'chest', 'legs']); assert.equal(t.minutes, 80); assert.equal(lastTraining(emptyData(), T), null);
  assert.deepEqual(trainingToday(D, T).rows.map((r) => r.p.type), ['Run', 'Pull']); assert.equal(trainingToday(D, '2027-01-03').rows.length, 0);
});
