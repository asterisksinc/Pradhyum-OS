# Security and privacy

## On the earlier page version

Only the owner can read or write the data. Storage and voice run through claude.ai. No keys exist in the page.

## On the website

- The first password can be chosen once, within three hours of a deploy. It is asked for once a day; each day starts at 5 am.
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
| Private records reach an outside AI | There is none: no key, no library, no route, and the browser may connect only to this site |
| A password is taught to Ask | Passwords, PINs, card, account and ID numbers are refused |
| A mistaken delete | Undo, and nothing is erased |
| Losing the service | Export everything to one file |

## Not covered

No second factor yet. Anyone holding his unlocked phone can open the app.
