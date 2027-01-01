# Ask and Memory

## Job

Answer his questions about his own life and work at once, for free, and say so when it does not know.

## Where answers come from

| Order | Source | Code |
| --- | --- | --- |
| 1 | A fact he taught, asked in the same words | `lib/memory.ts` |
| 2 | His records, through the same functions every screen uses | `lib/answer.ts` |
| 3 | The card of a client, project, bill, goal or habit he names | `lib/answer.ts` |
| 4 | A fact he taught, asked another way | `lib/memory.ts` |
| 5 | Lessons, glossary, word list, Mindroom ideas | `lib/know.ts` |
| 6 | “I don’t have that stored.” | logged in `questions` |

## Why it does not guess

- Every word in a question must be understood. One unknown word and the record answer is refused.
- Rare words weigh more, so a near miss on a taught fact stays a miss.
- Nothing is generated. Each sentence is a fixed shape filled from a record, or stored text.

## Training

- “Remember that…”, the Memory page, or the box under an unanswered question.
- Facts can be changed, searched, exported and forgotten.
- Passwords, PINs, card, account and ID numbers are refused.

## Limits

It answers and never changes records. Facts live in the private database, never in the code.
