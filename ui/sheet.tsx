import { memo } from 'react';
import { A4, type Sheet } from '../lib/docs';
/** One A4 page, drawn from the same positions as the PDF. */
export const SheetView = memo(function SheetView({ s, n, of, marks = {} }: { s: Sheet; n: number; of: number; marks?: { client?: { src: string; date: string }; company?: { src: string; date: string } } }) {
  return <svg className="sheet" viewBox={`0 0 ${A4.w} ${A4.h}`} role="img" aria-label={`Page ${n} of ${of}`} style={{ background: s.dark ? '#000' : '#fff' }}>{s.draw.map((d, i) => d.k === 't' ? <text key={i} x={d.x} y={d.y} fontSize={d.s} fontWeight={d.w} fill={d.c} letterSpacing={d.ls || undefined} xmlSpace="preserve">{d.t}</text> : d.k === 'r' ? <rect key={i} x={d.x} y={d.y} width={d.w} height={d.h} fill={d.c} /> : d.k === 'i' ? marks[d.who] && <image key={i} href={marks[d.who]!.src} x={d.x} y={d.y} width={d.w} height={d.h} preserveAspectRatio="xMinYMax meet" /> : marks[d.who] && <text key={i} x={d.x} y={d.y} fontSize={10}>{marks[d.who]!.date}</text>)}</svg>;
});
