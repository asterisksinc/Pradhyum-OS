# System architecture

One interface, one set of rules, two places to run.

| Layer | Files | Job |
| --- | --- | --- |
| Schema | `schema/` | Tables, forms, checks and SQL come from one definition |
| Rules | `lib/` | Pure functions for every number: `engine`, `business`, `report`, `learn`, `ai` |
| Interface | `ui/` | React screens. They display results and never calculate money |
| Private Claude page | `ui/backend-claude.ts` | Storage, Claude, voice and vidIQ inside claude.ai |
| Own website | `app/`, `server/` | Next.js and Postgres on Vercel, with a password |

A backend is an object with the same functions in both places: load, save, ask, research, upload, download. Moving house is an export and an import.

## Why two

The Claude page works today with no setup and uses his Claude plan. The website gives him his own address and database. Both share all rules and tests.

## Saving

A change shows at once, then saves. Saves of the same record, or records it points to, wait for each other. A failed save rolls back and says so.

## Limits to know

The Claude page listens to at most 64 collections, so rarely changed ones load once per visit. The daily reel research writes one bundle to `inbox`, which the app unpacks the next time it opens.
