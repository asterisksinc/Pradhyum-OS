// What is blocked and when. Pure functions, so they can be tested without a browser.
export const SITES = { reels: 'Instagram', shorts: 'YouTube Shorts', youtube: 'All of YouTube', movies: 'Netflix, Prime, Hotstar, SonyLIV, Zee5', social: 'Facebook, X, Reddit, TikTok' };
export const DEFAULTS = { start: '23:30', end: '06:30', on: true, sites: { reels: true, shorts: true, youtube: true, movies: true, social: true } };
const min = (t) => { const [h, m] = t.split(':').map(Number); return h * 60 + m; };
export const isNight = (s, d = new Date()) => { if (!s.on) return false; const n = d.getHours() * 60 + d.getMinutes(), a = min(s.start), b = min(s.end); return a === b ? false : a < b ? n >= a && n < b : n >= a || n < b; };
/** One id per night, so the two passes reset each evening and not at midnight. */
export const nightId = (s, d = new Date()) => { const x = new Date(d); if (d.getHours() * 60 + d.getMinutes() < min(s.end)) x.setDate(x.getDate() - 1); return `${x.getFullYear()}-${x.getMonth() + 1}-${x.getDate()}`; };
export function kindOf(url) {
  let u; try { u = new URL(url); } catch { return null; } const h = u.hostname, is = (d) => h === d || h.endsWith('.' + d); if (u.protocol !== 'https:' && u.protocol !== 'http:') return null;
  if (is('instagram.com')) return 'reels'; if (is('youtube.com')) return is('studio.youtube.com') ? null : u.pathname.startsWith('/shorts') ? 'shorts' : 'youtube';
  if (['netflix.com', 'primevideo.com', 'hotstar.com', 'jiocinema.com', 'sonyliv.com', 'zee5.com'].some(is)) return 'movies'; if (['facebook.com', 'x.com', 'twitter.com', 'reddit.com', 'tiktok.com'].some(is)) return 'social'; return null;
}
export const blocks = (s, url, d = new Date()) => { const k = kindOf(url); return !!k && s.sites[k] !== false && isNight(s, d); };
