# The monthly report

## Job

Once a month, answer one question honestly: **am I making progress, or repeating myself?** Then hand over at most three things to fix.

## What research supports

| Finding | Source | Effect on the design |
| --- | --- | --- |
| Checking progress makes reaching a goal more likely, more so when it is written down | Harkin et al. 2016, 138 studies, 19,951 people | Everything is recorded, and the report freezes it |
| “If this, then that” plans help people follow through, with a medium to large effect (d = 0.65) | Gollwitzer and Sheeran 2006, 94 tests | Each fix is one concrete action, not advice |
| Treating a failure kindly raises the wish to improve | Breines and Chen 2012 | Mistakes are stated as facts, without insults |
| Short breaks raise energy and lower tiredness; no clear effect on overall performance | Albulescu et al. 2022 | Rest is measured, but no claim is made that it raises output |
| Five minutes of walking each half hour helped blood sugar most | Columbia, 2023, 11 adults | Walking is shown. The sample is small, so it is not a target |

## Rules of measurement

1. A month needs 7 days of records before it is judged.
2. Months are compared per day, and an unfinished month only with the same days of the last one.
3. A change under the noise level reads “about the same”.
4. Something never recorded is listed as not recorded. It is not a failure.
5. Weight and days off are shown without calling them good or bad.
6. The score is the plain average of areas that have data. Each area is a share of promises kept.

## Areas

| Area | A promise kept means |
| --- | --- |
| Work | A workday with real hours |
| Sales | A workday with every target met |
| Money | Inside the limit, and spending logged |
| Body | A planned run or session done |
| Sleep | A night with enough sleep |
| Mind | A day written and read |
| Content | A planned post published |

## Mistakes

Each has a trigger, a fact and one fix. A mistake present in both months is marked **again** and moves up. Three are chosen for next month by weight and repetition. He can turn them into promises, and the next report checks them first.

Examples: spent over the limit, impulse buying, avoided sales, uncollected money, postponing, late nights on the laptop, short sleep, broken running chain, no days off, too few posts, and learning used as a place to hide.

## Flow

1. The 1st: yesterday’s month closes. Its figures are frozen in `reports`, once.
2. The alert says the report is ready.
3. He reads the verdict, the mistakes, the money, the body, then the three things to fix.
4. Claude can explain it. The figures are fixed; Claude may not recompute them.

Freezing matters: later edits to old records cannot quietly rewrite what a month looked like.

## Back end

| Piece | Where |
| --- | --- |
| Calculation | `lib/report.ts`: `monthReport`, `scoreHistory`, `reportText`, `freezable` |
| Read | `GET /api/report?month=2027-01`, add `&format=md` for text. Signed-in owner only |
| Freeze on the website | `GET /api/cron/report`, 07:00 India time on the 1st, with a secret |
| Freeze on the Claude page | When the app opens after month end |

## Maintenance

- New area: add it to `areas()` and `RULE`, with a test for no data, partial data and full data.
- New mistake: add one `add(...)` line with a figure in its fact and one action in its fix. Never add one without a number.
- After a rule changes, past months are shown by the new rule while frozen copies stay as they were. Raise `rules` in `freezable` so old copies show which version made them.
- Each quarter, drop a mistake that has fired every month without changing behaviour. It is noise.

## Accepted when

- The same records always give the same report.
- A month with under 7 days says “too early”.
- A frozen copy is written once and never replaced.
- Every mistake shows a figure that can be found in the app.

## Not in this version

No trend over more than six months, no email, no comparison with other people.

## Data

<!-- data: reports, commitments -->
**reports** (Saved report)

| Field | Kind | Required |
| --- | --- | --- |
| month | text | yes |
| score | number |  |
| answer | text |  |
| days | whole number |  |
| figures | long text |  |
| body | long text |  |

**commitments** (Promise)

| Field | Kind | Required |
| --- | --- | --- |
| month | text | yes |
| key | text | yes |
| title | text | yes |
| plan | text |  |
<!-- /data -->
