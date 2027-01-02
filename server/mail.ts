import 'server-only';
import nodemailer from 'nodemailer';
import { mailHtml } from '../lib/mail-html';
import { COMPANY, type Company } from '../lib/docs';
/** Sends from the company's Gmail. The address and its app password live only in the server's environment. MAIL_SMTP_URL is for tests. */
const user = () => process.env.GMAIL_USER?.trim(), pass = () => process.env.GMAIL_APP_PASSWORD?.replace(/\s+/g, '');
export const mailReady = () => !!user() && !!(pass() || process.env.MAIL_SMTP_URL);
export const mailFrom = () => user() ?? null;
export interface Mail { to: string; cc?: string; subject: string; text: string; files?: { filename: string; content: Buffer; contentType: string }[] }
export async function sendMail(m: Mail, C: Company = COMPANY) {
  if (!mailReady()) throw new Error('Gmail is not connected yet.');
  const t = nodemailer.createTransport(process.env.MAIL_SMTP_URL ? { url: process.env.MAIL_SMTP_URL } as any : { host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: user(), pass: pass() }, connectionTimeout: 10000, greetingTimeout: 10000, socketTimeout: 20000 });
  try { await t.sendMail({ from: { name: 'Pradhyumn, Asterisks.Inc', address: user()! }, to: m.to, cc: m.cc, subject: m.subject.replace(/[\r\n]+/g, ' '), text: m.text, html: mailHtml(m.text, C), attachments: m.files, disableFileAccess: true, disableUrlAccess: true }); } finally { t.close(); }
}
/** Gmail's own reasons, in plain words. Never includes the password. */
export const mailProblem = (e: any) => (e?.responseCode === 535 || e?.code === 'EAUTH' ? 'Gmail refused the sign-in. Check the app password in Vercel.' : e?.responseCode === 550 || e?.code === 'EENVELOPE' ? 'Gmail would not accept that address, or the daily limit is used up.' : ['ETIMEDOUT', 'ECONNECTION', 'ESOCKET', 'EDNS'].includes(e?.code) ? 'Gmail did not answer. Try again in a minute.' : 'The email could not be sent.');
