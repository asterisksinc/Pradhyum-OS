// A stand-in for the DataCircles API with invented records. POST /__set changes it between steps.
import http from 'node:http';
const day = (n) => new Date(Date.UTC(2026, 10, 1 + (n % 28), 6)).toISOString(), ST = ['Draft', 'Proposal Shared', 'Negotiations', 'On Hold', 'Project - In Design', 'Won', 'Lost'];
const S = { status: 200, key: 'dc_test_key', calls: 0, companies: [], contacts: [], deals: [], invoices: [] };
for (let i = 1; i <= 7; i++) { S.companies.push({ id: 'co' + i, name: ['Lotus Dental', 'Banyan Foods Pvt Ltd', 'Maple Interiors', 'Cedar Labs', 'Harbour Cafe', 'Indigo Yoga', 'Juniper Textiles'][i - 1], email: i === 3 ? 'example@gmail.com' : i === 4 ? 'lab@gmai.com' : `hello@co${i}.example.in`, website: i % 2 ? `co${i}.example.in` : 'https://co' + i + '.example.in', createdAt: day(i) }); S.contacts.push({ id: 'ct' + i, name: ['Meera Iyer', 'Arun Das', 'Name Here', 'Leela Rao', 'Farah Khan', 'Kiran Shah', 'Omar Ali'][i - 1], email: `person${i}@co${i}.example.in`, phone: '+91 90000 0000' + i, company: S.companies[i - 1].name, lifecycleStage: 'Lead', createdAt: day(i) }); }
for (let i = 1; i <= 137; i++) { const c = S.companies[i % 7]; S.deals.push({ id: 'd' + i, title: `Deal ${i}`, amount: i % 9 ? 10000 + i * 500 : 10, status: ST[i % ST.length], company: c.name, contact: S.contacts[i % 7].name, createdAt: day(i) }); }
S.invoices.push({ _id: 'inv1', invoiceNumber: 'AST-001', deal: { _id: 'd5', title: 'Deal 5' }, amount: 50000, status: 'Pending', date: day(3), dueDate: day(12), company: { _id: 'co2', name: 'Banyan Foods Pvt Ltd' } });
http.createServer(async (q, r) => {
  const u = new URL(q.url, 'http://x'), out = (c, b) => { r.writeHead(c, { 'content-type': 'application/json' }); r.end(JSON.stringify(b)); };
  if (u.pathname === '/__set') { let b = ''; for await (const x of q) b += x; const j = JSON.parse(b || '{}'); if (j.deal) Object.assign(S.deals.find((d) => d.id === j.deal.id) ?? S.deals[S.deals.push({}) - 1], j.deal); if (j.drop) S.deals = S.deals.filter((d) => d.id !== j.drop); if (j.status) S.status = j.status; const n = S.calls; if (j.zero) S.calls = 0; return out(200, { calls: n, methods: S.methods }); }
  S.calls++; (S.methods ??= []).includes(q.method) || S.methods.push(q.method);
  if (q.headers.authorization !== 'Bearer ' + S.key) return out(401, { error: 'bad key' }); if (S.status !== 200) return out(S.status, { error: 'stand-in error' });
  const [, k, id] = u.pathname.split('/'); if (k === 'invoices') return out(200, S.invoices); if (!S[k]) return out(404, {});
  if (id) { const c = S[k].find((x) => x.id === id); return c ? out(200, { ...c, _id: c.id, industry: 'Services', whatsappNumber: { countryCode: '+91', number: '98765432' + id.slice(2).padStart(2, '0') }, address: `${id} Palm Street, Hyderabad`, additionalFields: [{ key: 'Document Signed', value: id === 'co1' ? 'Signed' : '-' }] }) : out(404, {}); }
  const limit = Math.min(50, +(u.searchParams.get('limit') ?? 50)), page = +(u.searchParams.get('page') ?? 1); out(200, { data: S[k].slice((page - 1) * limit, page * limit), page, limit, total: S[k].length });
}).listen(process.env.PORT ?? 2626, () => console.log('stand-in DataCircles ready'));
