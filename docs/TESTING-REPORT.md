# Testing report

Run on 31 December 2026.

| Suite | Result |
| --- | --- |
| Type check | Clean |
| Rules, `npm test` | 39 of 39 passed |
| Server on a fresh Postgres 16 database, `tests/server.mjs` | 15 of 15 passed |
| Website build, `next build` | Succeeded |
| Interface walk-through at 1440, 820 and 375 px, both themes, `tests/browser.mjs` | No errors, no sideways scrolling, no unnamed controls |
| Night Lock in Chromium, `tests/extension.mjs` | All checks passed |
| Live Claude page | Opened; 192 starting records and 20 reels were unpacked into storage |

## Not tested

- Real answers from Claude, the microphone and the voice on the live page. The automated tests use stand-ins.
- The website on Vercel. It has only run locally.
- A report with several real months behind it.
- The daily reel research. Its first run is on 1 January 2027.
