import { blocks, DEFAULTS, isNight, nightId } from './rules.js';
const get = async () => ({ ...DEFAULTS, ...(await chrome.storage.local.get(['start', 'end', 'on', 'sites'])) });
const passed = async () => { const { until = 0 } = await chrome.storage.local.get('until'); return Date.now() < until; };
async function check(tabId, url) { const s = await get(); if (!blocks(s, url) || (await passed())) return; await chrome.tabs.update(tabId, { url: chrome.runtime.getURL('blocked.html') + '#' + encodeURIComponent(url) }).catch(() => {}); }
const first = (d) => { if (d.frameId === 0) check(d.tabId, d.url); };
chrome.webNavigation.onBeforeNavigate.addListener(first); chrome.webNavigation.onHistoryStateUpdated.addListener(first); // the second one catches in-page moves to /reels and /shorts
/** Pages already open when the lock begins, or when a pass runs out. */
const sweep = async () => { if (!isNight(await get()) || (await passed())) return; for (const t of await chrome.tabs.query({})) if (t.id && t.url) check(t.id, t.url); };
chrome.alarms.onAlarm.addListener(sweep); const arm = () => chrome.alarms.create('tick', { periodInMinutes: 1 }); chrome.runtime.onInstalled.addListener(arm); chrome.runtime.onStartup.addListener(arm);
chrome.runtime.onMessage.addListener((m, _s, reply) => { (async () => { if (m === 'state') { const s = await get(), { night, used = 0 } = await chrome.storage.local.get(['night', 'used']); reply({ ...s, left: Math.max(0, 2 - (night === nightId(s) ? used : 0)) }); } if (m === 'pass') { const s = await get(), id = nightId(s), { night, used = 0 } = await chrome.storage.local.get(['night', 'used']), n = night === id ? used : 0; if (n >= 2) return reply({ ok: false }); await chrome.storage.local.set({ night: id, used: n + 1, until: Date.now() + 15 * 60000 }); chrome.alarms.create('back', { when: Date.now() + 15 * 60000 + 500 }); reply({ ok: true }); } if (m === 'sweep') { sweep(); reply({ ok: true }); } })(); return true; });
