# Sales, clients and projects

## Job

Do sales daily, get paid in stages, and know which client is worth the hours.

## Behaviour

- Daily targets: 5 prospects, 5 messages, 3 follow-ups.
- Deals carry a monthly amount, a one-time amount and a chance. Unconfirmed figures stay out of totals.
- Three income views: agreed only, 50% and better, everything.
- Projects move through fixed steps. A stage that is due before the next step raises a warning.
- Paperwork: proposal, agreement, three reminders and a developer handoff, filled from the project with blanks in brackets.
- Earned per hour appears once an hour is tracked on a project.

## Accepted when

A payment marked received exists both on the project and in the ledger, once.

## Data

<!-- data: clients, projects, stages, leads -->
**clients** (Client)

| Field | Kind | Required |
| --- | --- | --- |
| name | text | yes |
| status | choice: active, paused, past |  |
| service | text |  |
| contact | text |  |
| phone | text |  |
| email | text |  |
| company | text |  |
| address | long text |  |
| color | text |  |
| since | day (India time) |  |
| ended_on | day (India time) |  |
| notes | long text |  |
| sort | whole number |  |

**projects** (Project)

| Field | Kind | Required |
| --- | --- | --- |
| name | text | yes |
| client_id | link to clients |  |
| company_id | link to companies |  |
| status | choice: active, paused, done |  |
| kind | choice: website, branding, marketing, monthly, product, other |  |
| value | whole paise |  |
| received_before | whole paise |  |
| step | choice: Brief, Sitemap, Design, Client approval, Handoff, Development, QA, Client review, Launch, Handed over |  |
| builder | choice: me, DataCircles, not decided |  |
| handoff | list |  |
| figma | link |  |
| next | text |  |
| sort | whole number |  |
| start_date | day (India time) |  |
| due_date | day (India time) |  |
| notes | long text |  |

**stages** (Payment stage)

| Field | Kind | Required |
| --- | --- | --- |
| project_id | link to projects | yes |
| title | text | yes |
| amount | whole paise | yes |
| before | choice: Brief, Sitemap, Design, Client approval, Handoff, Development, QA, Client review, Launch, Handed over |  |
| due_date | day (India time) |  |
| status | choice: planned, asked, received |  |
| received_on | day (India time) |  |

**leads** (Lead)

| Field | Kind | Required |
| --- | --- | --- |
| name | text | yes |
| company | text |  |
| contact | text |  |
| email | text |  |
| phone | text |  |
| website | link |  |
| industry | text |  |
| source | choice: Outbound, Referral, Inbound, LinkedIn, Instagram, Event, Other |  |
| value | whole paise |  |
| monthly | whole paise |  |
| unverified | yes or no |  |
| client_id | link to clients |  |
| probability | whole number |  |
| stage | choice: New lead, Research, Contacted, Responded, Discovery call, Qualified, Proposal sent, Negotiation, Won, Lost |  |
| last_touch | day (India time) |  |
| next_follow_up | day (India time) |  |
| proposal_status | choice: none, drafting, sent, accepted, declined |  |
| won_on | day (India time) |  |
| dc_id | text |  |
| notes | long text |  |
<!-- /data -->
