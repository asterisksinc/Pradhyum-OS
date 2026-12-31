# Money

## Job

Make it impossible to confuse the company’s money with his own, or hope with cash.

## Rules

- Two ledgers. Money crosses only as salary or a loan, and is never counted twice.
- An invoice is not income until it is paid.
- Monthly bank check: he types the real balance, the app shows the gap.
- Budgets warn at 70, 90 and 100%.
- “Should I buy this?” gives a verdict by fixed rules and says which rule decided.
- The wishlist uses only the checked balance and salary actually drawn.

## What it cannot do

It has no bank connection. It cannot see, block or make a payment.

## Data

<!-- data: accounts, transactions, invoices, balance_checks, wishes -->
**accounts** (Account)

| Field | Kind | Required |
| --- | --- | --- |
| name | text | yes |
| ledger | choice: personal, business |  |
| kind | choice: bank, cash, savings, investment, credit card, loan |  |
| opening_balance | whole paise |  |
| opening_date | day (India time) | yes |

**transactions** (Transaction)

| Field | Kind | Required |
| --- | --- | --- |
| ledger | choice: personal, business |  |
| type | choice: expense, income, transfer |  |
| amount | whole paise | yes |
| currency | text |  |
| date | day (India time) | yes |
| time | time |  |
| description | text |  |
| merchant | text |  |
| category_id | link to categories |  |
| account_id | link to accounts |  |
| to_account_id | link to accounts |  |
| method | choice: UPI, Card, Cash, Bank transfer, Other |  |
| project_id | link to projects |  |
| invoice_id | link to invoices |  |
| purpose | choice: needed, planned treat, impulse |  |
| reconciled | yes or no |  |
| fixed | yes or no |  |
| receipt | file |  |
| notes | long text |  |

**invoices** (Invoice)

| Field | Kind | Required |
| --- | --- | --- |
| client | text | yes |
| number | text |  |
| project_id | link to projects |  |
| kind | choice: project, retainer |  |
| amount | whole paise | yes |
| issue_date | day (India time) | yes |
| due_date | day (India time) |  |
| status | choice: draft, issued, cancelled |  |
| notes | long text |  |

**balance_checks** (Bank check)

| Field | Kind | Required |
| --- | --- | --- |
| account_id | link to accounts | yes |
| date | day (India time) | yes |
| amount | whole paise | yes |
| gap | whole paise |  |

**wishes** (Wish)

| Field | Kind | Required |
| --- | --- | --- |
| title | text | yes |
| category | choice: Safety, Work-enabling, Family, Everyday, Experience, Luxury |  |
| low | whole paise |  |
| high | whole paise |  |
| saved | whole paise |  |
| paid | whole paise |  |
| want_by | day (India time) |  |
| status | choice: wanted, bought, dropped |  |
| bought_on | day (India time) |  |
| link | link |  |
| notes | long text |  |
| sort | whole number |  |
<!-- /data -->
