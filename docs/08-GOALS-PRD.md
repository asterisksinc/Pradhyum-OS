# Goals

## Job

Keep the 2027 goals tied to this week.

## Behaviour

- Goals nest: vision, year, quarter, month, week.
- Linked goals count themselves from records: followers, runs, sessions, posts, money.
- Pace compares progress with the calendar.
- “Will not happen on their own” lists goals that have nothing planned, have passed their date, or are more than 15 points behind.

## Accepted when

No linked goal can be typed up by hand, and adding one task removes the “nothing planned” flag.

## Data

<!-- data: goals, milestones -->
**goals** (Goal)

| Field | Kind | Required |
| --- | --- | --- |
| title | text | yes |
| description | long text |  |
| category | choice: Business, Financial, Fitness, Health & discipline, Personal development, Reading, Content, Lifestyle, Skills |  |
| horizon | choice: Vision, Annual, Quarterly, Monthly, Weekly |  |
| parent_id | link to goals |  |
| start_date | day (India time) |  |
| target_date | day (India time) |  |
| target_value | number |  |
| current_value | number |  |
| unit | text |  |
| auto | choice: by hand, followers, runs, training sessions, posts published, books finished, outreach sent, days planned, days journalled, clients won, net worth, monthly recurring revenue |  |
| priority | choice: P1, P2, P3, P4 |  |
| status | choice: active, achieved, paused, dropped |  |
| notes | long text |  |

**milestones** (Milestone)

| Field | Kind | Required |
| --- | --- | --- |
| goal_id | link to goals | yes |
| title | text | yes |
| due_date | day (India time) |  |
| done_on | day (India time) |  |
<!-- /data -->
