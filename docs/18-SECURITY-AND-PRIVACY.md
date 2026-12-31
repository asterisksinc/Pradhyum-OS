# Security and privacy

## On the Claude page

Only the owner can read or write the data. Claude, storage and voice run through claude.ai. No keys exist in the page.

## On the website

- First visit needs a setup code kept on the server. It works once.
- Password stored with scrypt. Sessions are random, stored hashed, and sent only in a secure cookie.
- Every route checks the session. Writes from other websites are refused.
- Wrong passwords are limited in the database, so the limit holds across servers.
- Keys live in environment variables. The page cannot reach them.
- A strict content policy stops outside scripts.
- Uploads must be real images. Nothing else is accepted.
- The monthly job needs its own secret and returns only yes or no.

## Threats considered

| Threat | Answer |
| --- | --- |
| Someone finds the address | Password, limits, no public data |
| A web page tries to instruct Claude | Research has no access to records or changes |
| Claude invents a payment | It cannot propose money records |
| A mistaken delete | Undo, and nothing is erased |
| Losing the service | Export everything to one file |

## Not covered

No second factor yet. Anyone holding his unlocked phone can open the app.
