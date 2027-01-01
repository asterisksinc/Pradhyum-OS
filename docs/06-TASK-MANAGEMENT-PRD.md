# Tasks

## Job

Get everything out of his head and stop quiet postponing.

## Behaviour

- Views: today, all, board, matrix, by company, by client.
- “Empty my head” turns lines into tasks. “today”, “tomorrow” and a client’s name are read from the line. “Break it down” offers the usual steps for that kind of work, from a fixed list.
- Every postponement asks for a reason and is counted. The first due date is kept.
- After two postponements the app offers to break the task down.
- Blocked tasks record who or what they wait for.

## Accepted when

A postponed task shows its count everywhere it appears, and undo restores the task and its history.

## Data

<!-- data: tasks, postponements -->
**tasks** (Task)

| Field | Kind | Required |
| --- | --- | --- |
| title | text | yes |
| description | long text |  |
| company_id | link to companies |  |
| client_id | link to clients |  |
| project_id | link to projects |  |
| goal_id | link to goals |  |
| kind | choice: delivery, sales, creative, admin, learning, other |  |
| priority | choice: P1, P2, P3, P4 |  |
| impact | whole number |  |
| status | choice: todo, doing, blocked, deferred, done |  |
| start_date | day (India time) |  |
| due_date | day (India time) |  |
| original_due | day (India time) |  |
| estimate_min | whole number |  |
| postpone_count | whole number |  |
| blocked_reason | text |  |
| recurrence | choice: none, daily, weekdays, weekly, monthly |  |
| tags | list |  |
| notes | long text |  |
| attachment | file |  |
| completed_on | day (India time) |  |
| completed_at | moment |  |

**postponements** (Postponement)

| Field | Kind | Required |
| --- | --- | --- |
| task_id | link to tasks | yes |
| from_date | day (India time) |  |
| to_date | day (India time) |  |
| reason | text |  |
| date | day (India time) | yes |
<!-- /data -->
