# Night discipline

## Job

End the day at 23:30.

## In the app

At bedtime the whole app becomes one screen: punch out and sleep. Fifteen minutes more needs a reason and a 10 second hold, twice a night at most. Nights and passes are logged for the report.

## On other sites

The app cannot close another website. The Night Lock add-on in `extension/` can, in Chrome and Edge on a computer. It covers Instagram, YouTube, films and social sites, with the same two passes. It keeps no history and its settings are frozen until morning.

## Compared with built-in tools

| Tool | Covers | Easy to undo |
| --- | --- | --- |
| Night Lock add-on | Browser on the laptop | Yes, by removing it |
| Screen Time (Apple) or Digital Wellbeing (Android) | Phone apps too | Less, if someone else sets the code |
| Charger outside the bedroom | Everything | Hardest |

Use all three. The charger works best.

## Limits

Removing the add-on or using another browser gets around it. It is friction, not a wall.

## Data

<!-- data: night_logs, sleep_logs -->
**night_logs** (Late night)

| Field | Kind | Required |
| --- | --- | --- |
| date | day (India time) | yes |
| first_at | moment | yes |
| last_at | moment |  |
| passes | whole number |  |
| until | moment |  |
| reason | text |  |

**sleep_logs** (Night)

| Field | Kind | Required |
| --- | --- | --- |
| date | day (India time) | yes |
| bed_at | moment | yes |
| woke_at | moment |  |
| quality | choice: not rated, bad, okay, good, great |  |
| wakeups | whole number |  |
| notes | text |  |
<!-- /data -->
