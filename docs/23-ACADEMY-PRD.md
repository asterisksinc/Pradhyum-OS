# The Academy

## Job

Teach communication, business, finance, psychology and maths through his own clients, and prove it was learned.

## Structure

5 courses, 57 lessons. 15 core lessons are written in full. The other 42 have a title and objective; Claude researches and writes each one on first opening, then it is saved.

## What counts

| Level | Requires |
| --- | --- |
| Lesson finished | Exercise written and quiz at 67% |
| Course complete | Every lesson finished and the course test at 80% |
| Pick watched | One line on what he will do differently |

Opening a lesson counts for nothing.

## Keeping it

Missed questions become flashcards. A good answer roughly doubles the wait; a miss brings the card back tomorrow. Finished lessons return after 7 days.

## Speaking

One topic, one minute. The app shows pace, fillers and sentence length. Only words are kept, never audio. Speech to text drops some fillers, so the count is a minimum. The 90-day plan has six steps of two weeks.

## Against procrastination

30 minutes a day, 120 on Saturday. After that the page sends him back to work. If sales targets are open, it says so first. The monthly report names learning that replaced sales.

## Daily pick

One a day from a library whose pages were opened and checked, steered by what the records show. “Something else” searches the web and says that Claude found it.

## Data

<!-- data: learning, cards, speaking, watched -->
**learning** (Lesson progress)

| Field | Kind | Required |
| --- | --- | --- |
| lesson | text | yes |
| score | whole number |  |
| answer | long text |  |
| note | long text |  |
| starred | yes or no |  |
| minutes | whole number |  |
| done_on | day (India time) |  |
| review_on | day (India time) |  |

**cards** (Flashcard)

| Field | Kind | Required |
| --- | --- | --- |
| front | text | yes |
| back | long text | yes |
| example | long text |  |
| due | day (India time) | yes |
| gap | whole number |  |
| ease | number |  |
| reps | whole number |  |
| seen_on | day (India time) |  |

**speaking** (Recording)

| Field | Kind | Required |
| --- | --- | --- |
| date | day (India time) | yes |
| topic | text |  |
| transcript | long text | yes |
| seconds | whole number |  |
| feedback | long text |  |

**watched** (Watch pick)

| Field | Kind | Required |
| --- | --- | --- |
| title | text | yes |
| by | text |  |
| url | link |  |
| category | text |  |
| minutes | whole number |  |
| why | text |  |
| take | text |  |
| date | day (India time) | yes |
| status | choice: picked, done, skipped |  |
| learned | long text |  |
<!-- /data -->
