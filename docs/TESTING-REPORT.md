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
| Earlier page version | Opened; 192 starting records and 20 reels were unpacked into storage |

## Not tested

- The microphone and the voice on the live page. The automated tests use stand-ins.
- The website on Vercel. It has only run locally.
- A report with several real months behind it.
- The daily reel research. Its first run is on 1 January 2027.

## Documents, signing and messages, 2 January 2027

| Suite | Result |
| --- | --- |
| Rules, `npm test` | 111 of 111 passed |
| Server on a fresh database, `tests/server.mjs` | 15 of 15 passed |
| Sending, signing and email, `tests/signing.mjs`, with a local test mail server | 16 of 16 passed |
| Whole path in a browser, desktop and phone, `tests/docs-browser.mjs` | Passed, no console errors |

Not tested: sending through the real Gmail account, which needs his app password.

DataCircles: 9 server checks and a browser walk, against a stand-in with invented records (137 deals over three pages, a refused key, moved and removed deals). Not tested yet: the real DataCircles API with his key.
