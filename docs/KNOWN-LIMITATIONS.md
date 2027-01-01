# Known limitations

- Not connected to a bank. Balances are typed.
- Instagram reach and saves need his account connected in vidIQ. Public numbers work without it.
- Reminders, chimes and the night lock work only while the app is open.
- Sleep cycles are estimated from hours in bed.
- Helvetica shows as Inter on Windows and Android.
- 42 Academy lessons are written on first opening and depend on web research. Check their sources.
- The microphone works in Chromium browsers. Elsewhere, type or paste.
- The website version has no microphone recording and no second login factor.
- The website is built and tested locally. It is not deployed.
- Night Lock is not in the Chrome store. It is loaded by hand.

## Nutrients from food
- Figures are estimates: each food has a standard recipe (`lib/recipes.ts`) worked out from the Indian Food Composition Tables 2017, ICMR-NIN (`lib/ingredients.ts`). Oil, portion and brand change the real amount.
- Vitamin B12 is not in those tables and follows the NIH Office of Dietary Supplements list. Goat, rohu, crab, prawns and pork use near relatives.
- Milk, paneer and ghee vitamin A, and oil, ghee and chicken-leg energy, are corrected because the table is blank or misprinted.
- Vitamin tablets, minerals in protein powder, fortified foods, salt (sodium) and vitamin D are not counted.
- Daily amounts are ICMR-NIN 2020 for an adult man with moderate activity.
- Ask understands the subjects and wordings it was built for. It cannot hold a conversation, write for you, or read the web. A question it does not understand is listed under Memory so it can be taught.
