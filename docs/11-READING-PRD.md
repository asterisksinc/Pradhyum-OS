# Reading

## Job

Turn books into actions.

## Behaviour

Shelf, pages read, notes by chapter, and tasks made from notes.

## Books and copyright

The app does not download books from 1lib or similar sites. It links to public-domain texts, authors’ free material and legal stores.

## Data

<!-- data: books, book_notes, reading_sessions -->
**books** (Book)

| Field | Kind | Required |
| --- | --- | --- |
| title | text | yes |
| author | text |  |
| category | text |  |
| status | choice: Want to read, Reading, Completed, On hold, Abandoned |  |
| total_pages | whole number |  |
| current_page | whole number |  |
| start_date | day (India time) |  |
| target_date | day (India time) |  |
| finished_on | day (India time) |  |
| rating | whole number |  |
| takeaways | long text |  |
| cover | file |  |

**book_notes** (Book note)

| Field | Kind | Required |
| --- | --- | --- |
| book_id | link to books | yes |
| kind | choice: Chapter note, Highlight, Key idea, Action, Reflection |  |
| chapter | text |  |
| body | formatted text |  |

**reading_sessions** (Reading session)

| Field | Kind | Required |
| --- | --- | --- |
| book_id | link to books | yes |
| date | day (India time) | yes |
| pages | whole number | yes |
| minutes | whole number |  |
<!-- /data -->
