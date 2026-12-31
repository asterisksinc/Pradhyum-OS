# Habits

## Job

Show consistency without busywork.

## Behaviour

- Most habits tick themselves from real records.
- Rest days are part of the rule, so a planned day off never breaks a streak.
- Today never counts as missed until it is over.
- Habits borrowed from the Mindroom start as five days a week.

## Data

<!-- data: habits, habit_logs -->
**habits** (Habit)

| Field | Kind | Required |
| --- | --- | --- |
| name | text | yes |
| frequency | choice: daily, weekly |  |
| target | whole number |  |
| grace | whole number |  |
| source | choice: manual, work, planning, journal, reading, workout, run, sales, content, expenses, vitamins, water, protein, sleep, learning |  |
| active | yes or no |  |
| sort | whole number |  |

**habit_logs** (Habit check)

| Field | Kind | Required |
| --- | --- | --- |
| habit_id | link to habits | yes |
| date | day (India time) | yes |
<!-- /data -->
