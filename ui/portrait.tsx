import { useEffect, useRef } from 'react';
import { BODY, MUSCLE } from './body-grid';
/** A figure made of dots. Muscles from the last workout light up. With your own photo it fills from the bottom up as the day gets done. */
export const GW = 76, GH = 132;
const KEY: Record<string, string> = { N: 'neck', S: 'shoulders', C: 'chest', A: 'arms', F: 'forearms', B: 'back', K: 'core', L: 'legs' };
function sample(g: CanvasRenderingContext2D, w: number, h: number, stretch = false) {
  const d = g.getImageData(0, 0, w, h).data, v: number[] = [], cw = w / GW, ch = h / GH;
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { let s = 0, n = 0; for (let j = Math.floor(y * ch); j < (y + 1) * ch; j += 2) for (let i = Math.floor(x * cw); i < (x + 1) * cw; i += 2) { const o = (j * w + i) * 4; s += 0.299 * d[o] + 0.587 * d[o + 1] + 0.114 * d[o + 2]; n++; } v.push(1 - s / n / 255); }
  let lo = 0, hi = 1; if (stretch) { const q = [...v].sort((a, b) => a - b); lo = q[Math.floor(q.length * 0.06)]; hi = q[Math.floor(q.length * 0.96)]; }
  return v.map((x) => Math.round(Math.max(0, Math.min(1, (x - lo) / (hi - lo || 1))) * 35).toString(36)).join('');
}
/** Turns a photo into the dot grid on this device. The photo itself is never uploaded or stored. */
export async function gridFromPhoto(f: File) {
  const b = await createImageBitmap(f), c = document.createElement('canvas'); c.width = GW * 8; c.height = GH * 8; const g = c.getContext('2d', { willReadFrequently: true })!, k = Math.max(c.width / b.width, c.height / b.height), w = b.width * k, h = b.height * k; g.drawImage(b, (c.width - w) / 2, (c.height - h) * 0.25, w, h); return sample(g, c.width, c.height, true);
}
export function Portrait({ grid, fill, hot = [], label }: { grid?: string; fill: number; hot?: readonly string[]; label: string }) {
  const r = useRef<HTMLCanvasElement>(null), key = hot.join();
  useEffect(() => {
    const c = r.current!, own = grid?.length === GW * GH, data = own ? grid! : BODY, on = new Set(key.split(',')); let raf = 0;
    const draw = (p: number) => { const w = c.clientWidth, h = c.clientHeight; if (!w || !h) return; const q = Math.min(3, devicePixelRatio || 1); c.width = w * q; c.height = h * q; const g = c.getContext('2d')!; g.scale(q, q); const s = Math.min(w / GW, h / GH), ox = (w - s * GW) / 2, oy = h - s * GH, css = getComputedStyle(document.body), lit = css.getPropertyValue('--orange'), off = css.getPropertyValue('--fig'), line = GH * (1 - fill * p);
      for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const i = y * GW + x, v = parseInt(data[i], 36) / 35; if (v < 0.05) continue; const hit = own ? y >= line : on.has(KEY[MUSCLE[i]]), wave = own ? 1 : Math.max(0, Math.min(1, p * 2.2 - (y / GH) * 1.2)), X = ox + (x + 0.5) * s, Y = oy + (y + 0.5) * s, dot = (k: number, col: string, a: number) => { g.globalAlpha = a; g.fillStyle = col; g.beginPath(); g.arc(X, Y, s * k, 0, 7); g.fill(); }; if (!hit || wave < 1) dot(0.12 + 0.36 * v, off, hit ? 1 - wave : 1); if (hit && wave > 0) dot(0.12 + 0.36 * (own ? v : v * 0.8 + 0.2), lit, wave); } };
    const calm = matchMedia('(prefers-reduced-motion: reduce)').matches, t0 = performance.now(), step = (t: number) => { const p = calm ? 1 : Math.min(1, (t - t0) / 1100), e = 1 - (1 - p) ** 3; draw(e); if (p < 1) raf = requestAnimationFrame(step); }; raf = requestAnimationFrame(step);
    const ro = new ResizeObserver(() => draw(1)); ro.observe(c); const mo = new MutationObserver(() => draw(1)); mo.observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
    return () => { cancelAnimationFrame(raf); ro.disconnect(); mo.disconnect(); };
  }, [grid, fill, key]);
  return <canvas ref={r} role="img" aria-label={label} />;
}
