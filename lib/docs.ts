/** Proposal, Contract, NDA, MoU and AMC for Asterisks.Inc: what goes in, what comes out, and what is still missing. No AI: the same inputs always give the same words. */
import type { Data, Row } from '../schema/entities';
import { CONTRACT, MOU, NDA, type Section } from './clauses';
import { WIDTHS } from './doc-widths';
import { rs } from './time';

export const KINDS = ['Proposal', 'Contract', 'NDA', 'MoU', 'AMC'] as const; export type Kind = (typeof KINDS)[number];
export const SERVICES: Record<string, string> = {
  'UI/UX design': 'User flows and wireframes\nScreen designs for phone and desktop\nClickable prototype in Figma\nDesign system with colours, type and components',
  'Website design': 'Sitemap and page structure\nDesign of every agreed page\nPhone, tablet and desktop layouts\nFigma file with styles and components',
  'Website development': 'Responsive build of the approved design\nContact forms and basic on-page SEO\nSpeed and browser checks\nLaunch on your domain',
  'SaaS product': 'Product scope and user flows\nDesign of the agreed modules\nFrontend and backend development\nTesting, launch and handover',
  'Mobile app': 'App flows and screen designs\nDevelopment for Android and iOS\nTesting on real devices\nSubmission to Google Play and the App Store',
  'Custom portal or ERP': 'Workflow mapping with your team\nRoles, permissions and dashboards\nDevelopment of the agreed modules\nTraining and handover',
  Branding: 'Logo and logo mark\nColours and typography\nBrand guidelines\nBusiness stationery and mockups',
  'Social media': 'Monthly content plan\nPost and reel design\nCaptions and scheduling\nMonthly report',
};
export interface Stage { title: string; amount: number; when: string }
export interface Input {
  project: string; need: string; services: { name: string; details: string }[]; excluded: string; stages: Stage[]; start: string; weeks: string; valid: number;
  revisions: number; warranty: number; hold: number; inactive: number; review: number; nonsolicit: number; portfolio: boolean; extra: string; edits: Record<string, string>;
  amc: { covers: string; hours: string; reply: string; fix: string; fee: number; billing: string; months: number; start: string };
}
export const blank = (): Input => ({ project: '', need: '', services: [], excluded: 'Content writing and translation\nPaid fonts, images, plugins and software licences\nDomain, hosting and third-party fees\nAnything not listed above', stages: [{ title: 'Advance', amount: 0, when: 'payable before commencement of work' }, { title: 'Midway payment', amount: 0, when: 'payable upon completion of the design stage' }, { title: 'Final payment', amount: 0, when: 'payable before release of final source files, deployment handover or ownership transfer, whichever is earlier' }], start: '', weeks: '', valid: 15, revisions: 2, warranty: 30, hold: 4, inactive: 25, review: 5, nonsolicit: 24, portfolio: true, extra: '', edits: {}, amc: { covers: 'Bug fixes in the delivered scope\nSecurity and dependency updates\nMonthly backup check\nUptime and speed check\nSmall text and image changes', hours: '', reply: '1 Business Day', fix: '3 Business Days', fee: 0, billing: 'monthly', months: 12, start: '' } });
export const readInput = (r: Row): Input => { const b = blank(); try { const x = JSON.parse(r.data || '{}'); return { ...b, ...x, amc: { ...b.amc, ...x.amc }, edits: x.edits ?? {} }; } catch { return b; } };
export interface Company { legal: string; address: string; email: string; phone: string; msme: string; signer: string; signature: string | null }
export const COMPANY: Company = { legal: 'Asterisks.Inc Digital Product Design & Development Company', address: 'Gate No. 01, Behind Navjeevan Hospital, P & T Colony, Karkhana, Hyderabad, Secunderabad, Telangana 500009', email: 'info@asterisks.media', phone: '+91 99667 01124', msme: 'UDYAM-TS-02-0280960', signer: 'Mr. Pradhyumn Dhondi', signature: null };
export const company = (S: any): Company => ({ ...COMPANY, ...(S?.company ?? {}) });

/* ---------- words ---------- */
const ONES = ' One Two Three Four Five Six Seven Eight Nine Ten Eleven Twelve Thirteen Fourteen Fifteen Sixteen Seventeen Eighteen Nineteen'.split(' '), TENS = '  Twenty Thirty Forty Fifty Sixty Seventy Eighty Ninety'.split(' ');
export function inWords(n: number): string { n = Math.floor(n); if (!n) return 'Zero'; const two = (x: number) => (x < 20 ? ONES[x] : TENS[Math.floor(x / 10)] + (x % 10 ? ' ' + ONES[x % 10] : '')), out: string[] = []; for (const [v, w] of [[1e7, 'Crore'], [1e5, 'Lakh'], [1e3, 'Thousand'], [100, 'Hundred']] as [number, string][]) { const q = Math.floor(n / v); if (q) { out.push(`${q > 99 ? inWords(q) : two(q)} ${w}`); n %= v; } } if (n) out.push(two(n)); return out.join(' '); }
export const rupeesInWords = (paise: number) => `Rupees ${inWords(paise / 100)}${paise % 100 ? ` and ${inWords(paise % 100)} Paise` : ''} Only`;
const numWord = (n: number) => `${inWords(n).toLowerCase().replace(/ /g, '-')} (${n})`;
const MONTHS = 'January February March April May June July August September October November December'.split(' ');
export const longDate = (d: string) => { const [y, m, x] = d.split('-').map(Number), s = x % 100 > 10 && x % 100 < 14 ? 'th' : (['th', 'st', 'nd', 'rd'][x % 10] ?? 'th'); return `${String(x).padStart(2, '0')}${s} day of ${MONTHS[m - 1]}, ${y}`; };
export const shortDate = (d: string) => { const [y, m, x] = d.split('-').map(Number); return `${x} ${MONTHS[m - 1]} ${y}`; };
export const total = (x: Input) => x.stages.reduce((a, s) => a + (s.amount || 0), 0);
const lines = (s: string) => (s || '').split('\n').map((x) => x.replace(/^[-•*]\s*/, '').trim()).filter(Boolean);
const list = (a: string[]) => (a.length < 2 ? a.join('') : a.slice(0, -1).join(', ') + ' and ' + a.at(-1));
export const plural = (n: number, w: string) => `${n} ${w}${n === 1 ? '' : 's'}`;

/* ---------- document text ---------- */
export type Block = { k: 'h' | 'b' | 'p' | 'c' | 's' | 'li' | 'sp' | 'row' | 'sign' | 'page'; t?: string; n?: string; r?: string; id?: string; head?: boolean };
export interface Built { kind: Kind; cover: { title: string; project: string; lines: string[]; note: string } | null; header: 'brand' | 'mou'; footer: string; project: string; blocks: Block[]; signer: { client: string; company: string } }
const gap = (s: string | null | undefined, l: string) => (s && String(s).trim() ? String(s).trim() : `[${l}]`);
export const clientLabel = (d: Row) => d.client_company ? `${gap(d.client_name, 'client name')}, ${d.client_company}` : gap(d.client_name, 'client name');

function clauses(src: Section[], V: Record<string, string>, x: Input, skip: (n: number) => Section | null = () => null): Block[] {
  const out: Block[] = [], fill = (t: string) => t.replace(/\{(\w+)\}/g, (_, k) => V[k] ?? `[${k}]`);
  for (const s0 of src) { const s = skip(s0[0]) ?? s0, [n, title, items] = s; let c = 0, l = 0; out.push({ k: 'h', t: `${n}. ${title}` }, { k: 'sp' });
    for (const [k, t] of items) {
      if (k === 'stages') { x.stages.forEach((p, i) => out.push({ k: 's', n: `(${'abcdefghij'[i]})`, t: `${gap(p.title, 'stage')} (${p.amount ? rs(p.amount) : '[amount]'}): ${gap(p.when, 'when it is payable')}${i === x.stages.length - 1 ? '.' : ';'}` })); l = x.stages.length; continue; }
      if (k === 'services') { x.services.forEach((p, i) => out.push({ k: 's', n: `(${'abcdefghijklmnop'[i]})`, t: `${p.name}${lines(p.details).length ? ': ' + lines(p.details).join(', ') : ''}${i === x.services.length - 1 ? '.' : ';'}` })); l = x.services.length; continue; }
      if (k === 's') { out.push({ k: 's', n: `(${'abcdefghijklmnopqrstuvwxyz'[l++]})`, t: fill(t) }); continue; }
      if (k === 'p') { out.push({ k: 'p', t: fill(t) }); continue; }
      c++; l = 0; const id = `${n}.${c}`; out.push({ k: 'c', n: id, id, t: x.edits[id]?.trim() || fill(t) });
    } out.push({ k: 'sp' }); }
  return out;
}
const extra = (x: Input, n: number): Block[] => { const a = lines(x.extra); return a.length ? [{ k: 'h', t: `${n}. Special Conditions` }, { k: 'sp' }, ...a.map((t, i) => ({ k: 'c' as const, n: `${n}.${i + 1}`, t })), { k: 'sp' }] : []; };
const parties = (d: Row, C: Company, line: string): Block[] => [{ k: 'p', t: line }, { k: 'sp' }, { k: 'p', t: 'BETWEEN' }, { k: 'sp' }, { k: 'b', t: 'Digital Design & Development Company' }, { k: 'p', t: `Name: ${C.legal}` }, { k: 'p', t: `Address: ${C.address}` }, { k: 'p', t: `Email: ${C.email}` }, { k: 'p', t: `Phone: ${C.phone}` }, { k: 'p', t: 'Hereinafter referred to as the “Company” or “Asterisks.Inc.”' }, { k: 'sp' }, { k: 'p', t: 'AND' }, { k: 'sp' }, { k: 'b', t: 'Client' }, { k: 'p', t: `Name: ${gap(d.client_name, 'client name')}` }, ...(d.client_company ? [{ k: 'p' as const, t: `Company: ${d.client_company}` }] : []), { k: 'p', t: `Email: ${gap(d.client_email, 'client email')}` }, { k: 'p', t: `Address: ${gap(d.client_address, 'client address')}` }, { k: 'p', t: `Phone: ${gap(d.client_phone, 'client phone')}` }, { k: 'p', t: 'Hereinafter referred to as the “Client.”' }, { k: 'sp' }];
/** Portfolio rights are one switch for the Contract, NDA and MoU, so the three never disagree with each other. */
const noShow = (n: number): Section => [n, n === 11 ? 'PORTFOLIO AND CASE STUDY RIGHTS' : n === 17 ? 'PORTFOLIO RIGHTS' : 'Portfolio Rights', [['c', 'The Company shall not display the project, the Client’s name, logo, screenshots or results in its portfolio, website, social media, pitch decks, case studies or marketing materials without the Client’s prior written consent.'], ['c', 'Any consent given by the Client shall be limited to the specific material and use approved in Writing.']]];

export function build(d: Row, x: Input, C: Company): Built {
  const kind = d.kind as Kind, project = gap(x.project, 'project name'), T = total(x), who = clientLabel(d), svc = x.services.map((s) => s.name), date = d.date as string;
  const V: Record<string, string> = { legal: C.legal, address: C.address, email: C.email, phone: C.phone, msme: C.msme, client: who, client_address: gap(d.client_address, 'client address').replace(/\n/g, ', '), client_email: gap(d.client_email, 'client email'), client_phone: gap(d.client_phone, 'client phone'), project, services: svc.length ? list(svc) : '[services]', total: T ? rs(T) : '[total fee]', total_words: T ? rupeesInWords(T) : '[amount in words]', warranty: numWord(x.warranty), hold: numWord(x.hold), inactive: numWord(x.inactive), review: numWord(x.review), revisions: numWord(x.revisions), nonsolicit: numWord(x.nonsolicit) };
  const made = [`Company: ${C.legal}`, `Address: ${C.address}`, `MSME ID: ${C.msme}`], cover = (title: string, name: string) => ({ title, project, lines: made, note: `A structured ${name} by Asterisks.Inc to ${who} for ${project}.` }), signer = { client: gap(d.client_name, 'client name'), company: C.signer }, base = { kind, project, signer };
  if (kind === 'Contract') return { ...base, cover: cover('PROJECT\nCONTRACT', 'Project Contract'), header: 'brand', footer: `${project} | Project Contract`, blocks: [...parties(d, C, `This Project Service Agreement (“Agreement”) is made and executed on this ${longDate(date)} (“Effective Date”) at Hyderabad, Telangana, India.`), { k: 'p', t: 'The Company and the Client are hereinafter individually referred to as a “Party” and collectively as the “Parties”.' }, { k: 'sp' }, ...clauses(CONTRACT, V, x, (n) => (n === 15 && !x.portfolio ? noShow(15) : null)), ...extra(x, 37), { k: 'sign' }] };
  if (kind === 'NDA') return { ...base, cover: cover('NON-DISCLOSURE\nAGREEMENT', 'Non-Disclosure Agreement'), header: 'brand', footer: 'Non-Disclosure Agreement', blocks: [{ k: 'h', t: '1. PARTIES' }, { k: 'sp' }, ...parties(d, C, `This Non-Disclosure Agreement (NDA) is made and executed on this ${longDate(date)}, by and between:`), ...clauses(NDA, V, x, (n) => (n === 11 && !x.portfolio ? noShow(11) : null)), ...extra(x, 25), { k: 'sign' }] };
  if (kind === 'MoU') return { ...base, cover: null, header: 'mou', footer: 'MEMORANDUM OF UNDERSTANDING', blocks: [{ k: 'p', t: `This Memorandum of Understanding (“MoU”) is made and executed on this ${longDate(date)} at Hyderabad, Telangana, India.` }, { k: 'sp' }, ...clauses(MOU, V, x, (n) => (n === 17 && !x.portfolio ? noShow(17) : null)), ...extra(x, 34), { k: 'p', t: `IN WITNESS WHEREOF, both Parties have executed this Memorandum of Understanding on the date first written above, signifying their mutual understanding and intent to proceed collaboratively on ${project}.` }, { k: 'sign' }] };
  const B: Block[] = [], H = (t: string) => B.push({ k: 'h', t }, { k: 'sp' }), P = (t: string) => B.push({ k: 'p', t }, { k: 'sp' }), L = (a: string[]) => { a.forEach((t) => B.push({ k: 'li', t })); B.push({ k: 'sp' }); }; let n = 0; const N = (t: string) => H(`${++n}. ${t}`), CL = (a: string[]) => { a.forEach((t, i) => { const id = `${n}.${i + 1}`; B.push({ k: 'c', n: id, id, t: x.edits[id]?.trim() || t }); }); B.push({ k: 'sp' }); };
  const pay = () => { B.push({ k: 'row', t: 'Payment', r: 'Amount', head: true }); x.stages.forEach((s) => B.push({ k: 'row', t: `${gap(s.title, 'stage')}, ${s.when}`, r: s.amount ? rs(s.amount) : '[amount]' })); B.push({ k: 'row', t: 'Total', r: T ? rs(T) : '[total fee]', head: true }, { k: 'sp' }); };
  if (kind === 'Proposal') {
    P(`Prepared for ${who} on ${shortDate(date)}. This proposal is open until ${shortDate(d.valid_until || date)}.`);
    N('What you need'); P(gap(x.need, 'what the client wants to achieve, in their words'));
    N('What we will do'); if (!x.services.length) P('[services]'); x.services.forEach((s) => { B.push({ k: 'b', t: s.name }); L(lines(s.details)); });
    N('What is not included'); L(lines(x.excluded));
    N('Timeline'); P(`${x.start ? `We can start on ${shortDate(x.start)}, once the advance is received.` : 'We start as soon as the advance is received.'} ${x.weeks ? `The work takes about ${x.weeks} weeks, as long as feedback and content reach us on time.` : '[number of weeks]'}`);
    N('Investment'); pay(); if (T) P(`${rupeesInWords(T)}. Taxes, bank and payment gateway charges, if any, are extra.`);
    N('How we work together'); CL([`The price includes ${plural(x.revisions, 'round')} of changes at each stage. Please send each round as one list. Further rounds are quoted separately.`, `Please reply to each delivery within ${plural(x.review, 'Business Day')}. After that, the stage is treated as approved so the project keeps moving.`, 'Work starts when the advance is received in our account.', `If a payment is more than ${plural(x.hold, 'day')} late, work pauses until it is cleared, and the delivery date moves by the same time.`, 'New features, pages or changes of direction are quoted in writing and start once you approve them.', `We fix defects in our own work for ${plural(x.warranty, 'day')} after delivery, at no extra cost.`, 'Ownership of the final files passes to you when the full payment is received.', ...lines(x.extra)]);
    N('Next steps'); L(['Sign this proposal to accept it.', 'We send the Project Contract and NDA for your signature.', `Pay the advance${x.stages[0]?.amount ? ` of ${rs(x.stages[0].amount)}` : ''}.`, 'We book the kickoff call and begin.']); B.push({ k: 'sign' });
    return { ...base, cover: cover('PROJECT\nPROPOSAL', 'Project Proposal'), header: 'brand', footer: `${project} | Proposal`, blocks: B };
  }
  const a = x.amc, yr = a.fee * (a.billing === 'yearly' ? 1 : a.billing === 'quarterly' ? a.months / 3 : a.months);
  B.push(...parties(d, C, `This Annual Maintenance Contract (“AMC”) is made and executed on this ${longDate(date)} at Hyderabad, Telangana, India.`));
  N('Purpose'); CL([`The Company shall maintain and support ${project} for the Client on the terms of this AMC.`, 'This AMC covers the product as it was delivered. New features and redesigns are separate projects.']);
  N('Term'); CL([`This AMC starts on ${a.start ? shortDate(a.start) : '[start date]'} and runs for ${plural(a.months, 'month')}.`, 'It renews only when both Parties agree in Writing. The Company shall remind the Client at least thirty (30) days before it ends.']);
  N('What is covered'); L(lines(a.covers)); if (a.hours) CL([`The fee includes up to ${a.hours} hours of work a month. Unused hours do not carry over.`, 'Work beyond these hours is quoted and approved in Writing before it starts.']);
  N('What is not covered'); L(['New pages, features, modules or integrations', 'Redesign or change of brand direction', 'Problems caused by changes made by anyone other than the Company', 'Hosting, domain, licence, API and app store fees', 'Failures of third-party services, and recovery from them']);
  N('Response times'); CL([`The Company shall reply to a request within ${gap(a.reply, 'reply time')}.`, `For a fault that stops the product from working, the Company shall aim to restore it within ${gap(a.fix, 'repair time')}.`, 'These times are counted in Business Days, Monday to Saturday, excluding public holidays in Hyderabad.']);
  N('Fees and payment'); CL([`The fee is ${a.fee ? rs(a.fee) : '[fee]'} ${a.billing}, payable in advance${a.fee ? `, which comes to ${rs(yr)} for the full term` : ''}.`, `If a payment is more than ${numWord(x.hold)} calendar days late, support pauses until it is cleared.`, 'Delayed payments carry interest as allowed under the MSMED Act, 2006, where applicable.', 'Taxes, bank charges and payment gateway fees are borne by the Client.']);
  N('What the Client provides'); CL(['The Client shall give the access, credentials and information needed to do the work, and name one person who can approve it.', 'The Client shall keep its hosting, domain and third-party subscriptions active and paid.', 'Requests shall be sent by email or the agreed channel, with enough detail to repeat the problem.']);
  N('Confidentiality and ownership'); CL(['Each Party shall keep the other’s non-public information confidential. This continues after the AMC ends.', 'Work done under this AMC belongs to the Client once it is paid for. The Company keeps its own tools, templates and reusable code.']);
  N('Limits'); CL(['The Company does not guarantee uninterrupted service, because parts of the product depend on third parties.', 'The Company’s total liability under this AMC shall not exceed the fees the Client paid for it in the last twelve (12) months.']);
  N('Ending this AMC'); CL(['Either Party may end this AMC with thirty (30) days’ written notice.', 'Fees for work already done and for the notice period remain payable.', 'On ending, the Company shall hand over the credentials and files it holds for the Client, once all dues are cleared.']);
  N('Law and disputes'); CL(['This AMC is governed by the laws of India.', 'The Parties shall first try to settle a dispute by discussion within fifteen (15) Business Days. After that, it goes to a sole arbitrator under the Arbitration and Conciliation Act, 1996, seated in Hyderabad, Telangana.', `The Company is registered as an MSME under ${C.msme} and keeps its rights under the MSMED Act, 2006.`]);
  B.push(...extra(x, ++n), { k: 'sign' });
  return { ...base, cover: cover('ANNUAL\nMAINTENANCE\nCONTRACT', 'Annual Maintenance Contract'), header: 'brand', footer: `${project} | Annual Maintenance Contract`, blocks: B };
}
/** What still has to be filled in before this document can go to a client. */
export function missing(d: Row, x: Input, C: Company): string[] {
  const m: string[] = [], need = (ok: unknown, l: string) => { if (!ok) m.push(l); }; need(d.client_name?.trim(), 'Client name'); need(/^\S+@\S+\.\S+$/.test(d.client_email ?? ''), 'Client email'); need(x.project.trim(), 'Project name');
  if (d.kind !== 'Proposal') { need(d.client_address?.trim(), 'Client address'); need(d.client_phone?.trim(), 'Client phone'); }
  if (['Proposal', 'MoU'].includes(d.kind)) need(x.services.length, 'Services'); if (['Proposal', 'Contract', 'MoU'].includes(d.kind)) need(x.stages.length && x.stages.every((s) => s.amount > 0 && s.title.trim() && s.when.trim()), 'Payment stages with amounts');
  if (d.kind === 'Proposal') { need(x.need.trim(), 'What the client needs'); need(x.weeks, 'Number of weeks'); } if (d.kind === 'AMC') { need(x.amc.fee > 0, 'AMC fee'); need(x.amc.start, 'AMC start date'); }
  need(C.signature, 'Your signature'); const t = text(build(d, x, C)), odd = [...new Set([...t].filter((c) => c !== '\n' && !(c in WIDTHS[400])))]; if (odd.length) m.push(`Letters the document font cannot print: ${odd.slice(0, 6).join(' ')}`); return m;
}
export const text = (b: Built) => [b.cover && `${b.cover.title}\n${b.cover.project}\n${b.cover.lines.join('\n')}\n${b.cover.note}`, ...b.blocks.map((x) => [x.n, x.t, x.r].filter(Boolean).join(' '))].filter(Boolean).join('\n');
/** Catches the worst mistake: another client's name, company, email or phone inside this client's document. */
export function strangers(d: Row, x: Input, C: Company, D: Data): string[] {
  const t = text(build(d, x, C)).toLowerCase(), digits = t.replace(/\D/g, ''), mine = new Set([d.client_name, d.client_company, d.client_email, x.project].filter(Boolean).map((s) => s.toLowerCase().trim())), hit = new Set<string>(), own = [...mine].join(' ');
  const look = (...v: unknown[]) => { for (const s0 of v) { const s = String(s0 ?? '').toLowerCase().trim(); if (s.length >= 5 && !mine.has(s) && !own.includes(s) && new RegExp(`(^|[^\\p{L}\\d])${s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}($|[^\\p{L}\\d])`, 'u').test(t)) hit.add(String(s0)); } }, phone = (p: unknown) => { const s = String(p ?? '').replace(/\D/g, '').slice(-10); if (s.length === 10 && s !== String(d.client_phone ?? '').replace(/\D/g, '').slice(-10) && s !== C.phone.replace(/\D/g, '').slice(-10) && digits.includes(s)) hit.add(String(p)); };
  for (const c of D.clients.filter((c) => !c.deleted_at && c.id !== d.client_id)) { look(c.name, c.contact, c.company, c.email); phone(c.phone); } for (const c of D.documents.filter((q) => !q.deleted_at && q.id !== d.id && q.client_name?.trim().toLowerCase() !== d.client_name?.trim().toLowerCase())) { look(c.client_name, c.client_company, c.client_email); phone(c.client_phone); } return [...hit];
}
export const fileName = (d: Row) => { let p = ''; try { p = JSON.parse(d.data || '{}').project || ''; } catch { /* draft */ } return `${({ Proposal: 'Project Proposal', Contract: 'Project Contract', NDA: 'NDA', MoU: 'MoU', AMC: 'AMC' } as any)[d.kind]} - ${(p || d.client_company || d.client_name || 'draft').replace(/[^\p{L}\d ._-]/gu, ' ').replace(/\s+/g, ' ').trim()}.pdf`; };

/* ---------- pages ---------- */
export type Draw = { k: 't'; x: number; y: number; s: number; w: 400 | 600; t: string; c: string; ls: number } | { k: 'r'; x: number; y: number; w: number; h: number; c: string } | { k: 'i'; x: number; y: number; w: number; h: number; who: 'client' | 'company' } | { k: 'd'; x: number; y: number; who: 'client' | 'company' };
export interface Sheet { dark: boolean; draw: Draw[] }
export const A4 = { w: 595.28, h: 841.89 }; const M = 36.9, R = 559.3, TOP = 112, END = 775, INK = '#000000', GREY = '#5b5f66';
export const wide = (t: string, s: number, w: 400 | 600, ls = 0) => { let n = 0, c = 0; for (const ch of t) { n += WIDTHS[w][ch] ?? 600; c++; } return (n * s) / 1000 + ls * c; };
function wrap(t: string, max: number, s: number, w: 400 | 600, ls = 0): string[] { const out: string[] = []; for (const para of t.split('\n')) { let l = ''; for (let word of para.split(' ')) { while (wide(word, s, w, ls) > max) { let k = word.length - 1; while (k > 1 && wide(word.slice(0, k), s, w, ls) > max) k--; if (l) { out.push(l); l = ''; } out.push(word.slice(0, k)); word = word.slice(k); } const q = l ? l + ' ' + word : word; if (l && wide(q, s, w, ls) > max) { out.push(l); l = word; } else l = q; } out.push(l); } return out; }
/** Lays the document out on A4. The preview, the signing page and the PDF all draw exactly these sheets. 'i' and 'd' are the empty places for a signature and its date. `first` is the page number to start from. */
export function paginate(b: Built, first = 1): Sheet[] {
  const sheets: Sheet[] = []; let D: Draw[] = [], y = 0; const T = (x: number, yy: number, t: string, s = 10, w: 400 | 600 = 400, c = INK, ls = 0) => D.push({ k: 't', x, y: yy, s, w, t, c, ls });
  if (b.cover) { const C = b.cover, W = '#ffffff', G = '#c9ccd1'; D = []; sheets.push({ dark: true, draw: D }); let size = 56; const ls = (z: number) => -0.055 * z; while (C.title.split('\n').some((l) => wide(l, size, 400, ls(size)) > R - M)) size -= 1; C.title.split('\n').forEach((l, i) => T(M, 166 + i * size * 1.0, l, size, 400, W, ls(size))); T(M, 609, 'Prepared For:', 10, 600, W); let z = 20; while (wide(C.project, z, 600, -0.6) > R - M && z > 11) z--; let pn = C.project; while (wide(pn, z, 600) > R - M) pn = pn.slice(0, -2).trimEnd() + '…'; T(M, 638, pn, z, 600, W, z > 14 ? -0.6 : 0); T(M, 668, 'Created By:', 10, 600, W); let q = 683; for (const l of C.lines) for (const w of wrap(l, 400, 10, 400)) { T(M, q, w, 10, 400, G); q += 14; } q = Math.max(762, q + 12); for (const w of wrap(C.note, 500, 10, 400).slice(0, 4)) { T(M, q, w, 10, 400, G); q += 14; } }
  const page = () => { D = []; sheets.push({ dark: false, draw: D }); y = TOP; const n = sheets.length + first - 1; if (b.header === 'mou') { const t = 'MEMORANDUM OF UNDERSTANDING (MoU)', p = b.project.toUpperCase().slice(0, 70); T((A4.w - wide(t, 16, 400, -0.8)) / 2, 44, t, 16, 400, INK, -0.8); T((A4.w - wide(p, 10, 400, -0.35)) / 2, 58, p, 10, 400, INK, -0.35); } else T(R - wide('Asterisks.Inc', 18, 400, -1.1), 44, 'Asterisks.Inc', 18, 400, INK, -1.1); let f = b.footer; while (wide(f, 10, 400) > 460) f = f.slice(0, -2); T(M, 815, f, 10, 400); T(R - wide(String(n), 10, 400), 815, String(n), 10, 400); }; page();
  const room = (h: number) => { if (y + h > END) page(); }, para = (t: string, x: number, w: 400 | 600 = 400, hang = 0) => { const ls = wrap(t, R - x - hang, 10, w); ls.forEach((l) => { room(12); T(x + hang, y, l, 10, w); y += 12; }); };
  b.blocks.forEach((k) => {
    if (k.k === 'page') return page(); if (k.k === 'sp') { if (y > TOP) y += 12; return; }
    if (k.k === 'h') { room(60); return para(k.t!, M, 600); } if (k.k === 'b') { room(36); return para(k.t!, M, 600); } if (k.k === 'p') return para(k.t!, M); if (k.k === 'c') { room(Math.min(24, 12)); return para(`${k.n} ${k.t}`, M); } if (k.k === 's') return para(`${k.n} ${k.t}`, M + 14); if (k.k === 'li') return para(`• ${k.t}`, M + 2);
    if (k.k === 'row') { const r = wide(k.r ?? '', 10, k.head ? 600 : 400), ls = wrap(k.t!, R - M - r - 30, 10, k.head ? 600 : 400); room(ls.length * 12 + 10); T(R - r, y + 4, k.r ?? '', 10, k.head ? 600 : 400); ls.forEach((l, j) => T(M, y + 4 + j * 12, l, 10, k.head ? 600 : 400)); y += ls.length * 12 + 2; D.push({ k: 'r', x: M, y: y - 1, w: R - M, h: 0.5, c: '#c4c8ce' }); y += 8; return; }
    if (k.k === 'sign') { const H = 150; if (y + H > END + 10) page(); const t = Math.max(y + 24, TOP + 20), X = [M, 305], w = 220; ([['For the Client', b.signer.client, 'client'], ['For Asterisks.Inc', b.signer.company, 'company']] as const).forEach(([l, name, who], j) => { T(X[j], t, l, 10, 600); D.push({ k: 'i', x: X[j], y: t + 8, w: 150, h: 48, who }); D.push({ k: 'r', x: X[j], y: t + 60, w, h: 0.8, c: INK }); T(X[j], t + 82, 'Date:', 10); D.push({ k: 'd', x: X[j] + 29, y: t + 82, who }); wrap(`Name: ${name}`, w, 10, 400).slice(0, 2).forEach((s, q) => T(X[j], t + 102 + q * 12, s, 10)); }); y = t + 130; }
  });
  return sheets;
}
