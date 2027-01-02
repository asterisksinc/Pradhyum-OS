import 'server-only';
import { createHash } from 'node:crypto';
import { PDFDocument, rgb, setCharacterSpacing } from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import { A4, type Sheet } from '../lib/docs';
import { FONTS } from './doc-fonts';
export const sha256 = (b: Uint8Array) => createHash('sha256').update(b).digest('hex');
export interface Mark { image: Uint8Array; date: string }
const hex = (c: string) => rgb(parseInt(c.slice(1, 3), 16) / 255, parseInt(c.slice(3, 5), 16) / 255, parseInt(c.slice(5, 7), 16) / 255);
/** Draws the laid-out sheets as a real PDF with selectable text. */
export async function renderPdf(sheets: Sheet[], title: string, marks: { client?: Mark; company?: Mark } = {}): Promise<Uint8Array> {
  const doc = await PDFDocument.create(); doc.registerFontkit(fontkit); doc.setTitle(title); doc.setAuthor('Asterisks.Inc'); doc.setCreator('Asterisks.Inc'); doc.setProducer('Asterisks.Inc');
  const F = { 400: await doc.embedFont(Buffer.from(FONTS[400], 'base64'), { subset: true }), 600: await doc.embedFont(Buffer.from(FONTS[600], 'base64'), { subset: true }) }, img: any = {};
  for (const who of ['client', 'company'] as const) if (marks[who]) img[who] = marks[who]!.image[0] === 0xff ? await doc.embedJpg(marks[who]!.image) : await doc.embedPng(marks[who]!.image);
  for (const s of sheets) {
    const p = doc.addPage([A4.w, A4.h]); if (s.dark) p.drawRectangle({ x: 0, y: 0, width: A4.w, height: A4.h, color: rgb(0, 0, 0) }); let sp = 0; const space = (n: number) => { if (n !== sp) { p.pushOperators(setCharacterSpacing(n)); sp = n; } };
    for (const d of s.draw) {
      if (d.k === 't') { if (!d.t) continue; space(d.ls); p.drawText(d.t, { x: d.x, y: A4.h - d.y, size: d.s, font: F[d.w], color: hex(d.c) }); }
      else if (d.k === 'r') p.drawRectangle({ x: d.x, y: A4.h - d.y - d.h, width: d.w, height: d.h, color: hex(d.c) });
      else if (d.k === 'i' && img[d.who]) { const k = Math.min(d.w / img[d.who].width, d.h / img[d.who].height), w = img[d.who].width * k, h = img[d.who].height * k; p.drawImage(img[d.who], { x: d.x, y: A4.h - d.y - d.h, width: w, height: h }); }
      else if (d.k === 'd' && marks[d.who]) { space(0); p.drawText(marks[d.who]!.date, { x: d.x, y: A4.h - d.y, size: 10, font: F[400] }); }
    }
  }
  return doc.save();
}
