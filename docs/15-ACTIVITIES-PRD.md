# Life

## Job

Protect the parts of the year that are not work: family trip, a trip with his girlfriend, a summit, a talk, a concert, stand-up, new friends, a new city.

## Behaviour

Each has a budget, a month and one next step. Costs count in the personal ledger when paid.

## Data

<!-- data: activities -->
**activities** (Activity)

| Field | Kind | Required |
| --- | --- | --- |
| title | text | yes |
| kind | choice: Place to visit, Activity to try, Event, Travel, Skill, Thing to buy, With friends, Milestone |  |
| status | choice: wishlist, scheduled, done, dropped |  |
| priority | choice: P1, P2, P3, P4 |  |
| cost | whole paise |  |
| date | day (India time) |  |
| location | text |  |
| goal_id | link to goals |  |
| notes | long text |  |
<!-- /data -->
