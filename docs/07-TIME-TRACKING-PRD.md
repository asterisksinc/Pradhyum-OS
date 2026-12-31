# Time

## Job

Show where the hours went, by client and by kind of work.

## Behaviour

- One session at a time. The database refuses a second.
- Breaks have a kind: walk, rest, meal. They never count as work.
- A chime after 50 minutes suggests standing up. The interval can be changed.
- Under 2 hours is not a workday, so a stray punch-in cannot make a streak.
- A session over 12 hours is flagged as forgotten.

## Limit

It knows only punched-in time. It does not watch the screen, by choice.

## Data

<!-- data: work_sessions, breaks -->
**work_sessions** (Work session)

| Field | Kind | Required |
| --- | --- | --- |
| date | day (India time) | yes |
| started_at | moment | yes |
| ended_at | moment |  |
| kind | choice: delivery, sales, creative, admin, learning, other |  |
| company_id | link to companies |  |
| client_id | link to clients |  |
| project_id | link to projects |  |
| task_id | link to tasks |  |
| notes | text |  |
| manual | yes or no |  |

**breaks** (Break)

| Field | Kind | Required |
| --- | --- | --- |
| kind | choice: rest, walk, meal |  |
| session_id | link to work_sessions | yes |
| started_at | moment | yes |
| ended_at | moment |  |
<!-- /data -->
