# Testing

| Layer | Command | Covers |
| --- | --- | --- |
| Rules | `npm test` | Money, streaks, sleep, report, learning, revenue, prompts |
| Server | `node tests/server.mjs` | Login, privacy, bad input, ledgers, undo, report, monthly job |
| Interface | `node tests/browser.mjs` | Full walk through every screen at three sizes, both themes |
| Night Lock | `node tests/extension.mjs` | Blocking, early release, two passes, frozen settings |

Results of the last run are in `TESTING-REPORT.md`. A rule change needs a test that fails without it.
