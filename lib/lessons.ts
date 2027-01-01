/** The written text of the lessons outlined in academy.ts. Plain advice from named sources; figures in examples are made up and say so. */
import type { Quiz, Source } from './academy';
type Text = { body: string; ex: string; quiz: Quiz[]; src: Source[] };
const S = (t: string, k: Source['k'], u?: string): Source => ({ t, k, u });
/** “Question | right answer * | wrong | wrong | why” */
const Q = (...x: string[]): Quiz[] => x.map((l, n) => { const [q, a, b, c, why] = l.split(' | '), o = [b, c], at = n % 3; o.splice(at, 0, a); return { q, o, a: at, why }; });
const PLAIN = S('Federal Plain Language Guidelines', 'Official', 'https://www.plainlanguage.gov/guidelines/'), VOSS = S('Chris Voss, Never Split the Difference', 'Practitioner'), SPIN = S('Neil Rackham, SPIN Selling', 'Practitioner'), HZ = S('Alex Hormozi, $100M Offers and $100M Leads', 'Practitioner', 'https://acquisition.com/training'), CIA = S('Robert Cialdini, Influence', 'Practitioner'), WIN = S('Patrick Winston, How to Speak, MIT OpenCourseWare', 'University', 'https://ocw.mit.edu/courses/res-tll-005-how-to-speak-january-iap-2018/'), VF = S('Varsity, Fundamental Analysis', 'Practitioner', 'https://zerodha.com/varsity/module/fundamental-analysis/'), VP = S('Varsity, Personal Finance', 'Practitioner', 'https://zerodha.com/varsity/module/personalfinance/'), KAH = S('Daniel Kahneman, Thinking, Fast and Slow', 'Practitioner'), MOM = S('Rob Fitzpatrick, The Mom Test', 'Practitioner'), ARITH = S('Standard arithmetic; check every example with a calculator', 'Classic');

export const TEXTS: Record<string, Text> = {
  com4: { body: `A sentence with one idea is easy to follow. A sentence with three makes the listener choose which one to hold.

**The test:** read it aloud. If you need a second breath, it is two sentences.

- **Long:** “We have completed the home page and are now working on the inner pages which will be shared by Friday if the content comes.”
- **Clean:** “The home page is done. The inner pages will reach you on Friday. I need your content by Wednesday.”

Cut at **and, which, so, because**. Put the person first, then the action: “You will get”, not “It will be shared with you”.

**Where it breaks:** ten very short sentences in a row sound cold. Vary them, but keep one idea in each.`, ex: 'Take the last long message you sent a client. Rewrite it with one idea in each sentence, and put the date in its own sentence.', quiz: Q('Where should you split a long sentence? | At “and”, “which” or “so” * | After ten words exactly | Nowhere | Those words usually join a second idea.', 'Which is cleanest? | “You will get the file on Friday.” * | “The file shall be shared by us by Friday.” | “Friday is when file sharing is planned.” | Person, action, date.', 'A quick test for length? | Read it aloud in one breath * | Count the commas | Check the font size | Your breath finds the second idea.').map(fix), src: [PLAIN] },
  com5: { body: `Three tenses cover most client talk.

- **Past, finished:** “I **sent** the design on Monday.” Use it with a time: yesterday, on Monday, last week.
- **Present perfect, done and it matters now:** “I **have sent** the design.” No time word. The result is what counts.
- **Future, a promise:** “I **will send** it by Friday.” Add the time, always.

The common slip is mixing the first two: “I have sent it yesterday.” A finished time needs the simple past: “I sent it yesterday.”

**Plans and arrangements:** “We **are meeting** on Tuesday” is for something already fixed. “I **am going to** redesign this” is for an intention.

**Where it breaks:** “will” without a date is not a promise. It is a wish.`, ex: 'Write three lines to a client: one thing you did with its day, one thing that is now ready, and one promise with a time.', quiz: Q('Which is correct? | “I sent it yesterday.” * | “I have sent it yesterday.” | “I had send it yesterday.” | A finished time takes the simple past.', '“The logo is ready now.” Which tense tells that story? | “I have finished the logo.” * | “I finish the logo.” | “I was finishing the logo.” | The result matters now.', 'What turns “I will send it” into a promise? | A date * | The word “definitely” | An apology | Without a date nobody can hold you to it.').map(fix), src: [S('Cambridge Dictionary, English Grammar Today', 'Official', 'https://dictionary.cambridge.org/grammar/british-grammar/')] },
  com6: { body: `None of these make you unclear. They do make a careful client pause.

- “**Do the needful**” → say the exact action: “Please approve the home page.”
- “**Revert back**” → “reply”.
- “**I am having** a doubt” → “I have a question”.
- “**Discuss about** it” → “discuss it”.
- “**Kindly** do this” → “please”.
- “**Myself** Pradhyumn” → “I am Pradhyumn”.
- “**Prepone**” → fine in India; abroad, “move it earlier”.
- “**Today morning**” → “this morning”.
- “**He is knowing** it” → “he knows it”. Know, want, like and need do not take -ing.
- “**Only**” at the end, “I am here only” → “I am here”.

**How to fix them:** not ten at once. Pick two, and catch them for a week.`, ex: 'Search your sent messages for three of these. Write each original line, then the fixed line.', quiz: Q('Best replacement for “do the needful”? | The exact action you want * | “Do the necessary” | “Do it kindly” | The phrase hides what you need.', 'Which is right? | “Let us discuss the budget.” * | “Let us discuss about the budget.” | “Let us do discussion of the budget.” | Discuss takes no “about”.', 'Why not “I am knowing”? | “Know” is a state, not an action * | It is too formal | It is past tense | States do not take -ing.').map(fix), src: [S('Cambridge Dictionary, English Grammar Today', 'Official', 'https://dictionary.cambridge.org/grammar/british-grammar/')] },
  com7: { body: `A first call has one job: find out if there is a real problem you can be paid to solve. You should talk less than they do.

**Ask in this order:**

- **Situation:** “How do customers find you today?”
- **Problem:** “What is not working about that?”
- **Cost:** “What does it cost you when that happens?”
- **Value:** “If this worked, what would change?”

**Leave knowing four things:** the problem in their words, a budget range, who decides, and a date.

Ask for the budget plainly: “Projects like this usually run from X to Y. Is that range possible for you?” Ask who decides: “Who else will look at this before you say yes?”

**End** by repeating their problem back, then name the next step with a day.

**Where it breaks:** pitching in the first five minutes. You answer a question nobody asked.`, ex: 'Write your six questions for the next call, in order. Then write the last sentence you will say, with a day in it.', quiz: Q('What is a first call for? | Finding a real, paid problem * | Showing your portfolio | Agreeing a discount | Everything else comes after the problem.', 'Which question gets at cost? | “What happens when that goes wrong?” * | “Do you have a website?” | “How did you hear about us?” | It makes the problem measurable.', 'Before hanging up you need… | Problem, budget, decider, date * | Their logo files | A signed contract | Without those four you cannot write a proposal.').map(fix), src: [SPIN, VOSS] },
  com8: { body: `“It is too expensive” is not a no. It usually means one of three things.

- **They do not see the value:** go back to the cost of the problem.
- **They do not have the cash now:** offer stages, not a lower price.
- **They are comparing:** ask with what.

**First sentence, always a question:** “Too expensive compared to what?” Then stay quiet.

**If the budget is really smaller, cut the work, not the price:** “For that amount I can do the landing page now and the inner pages next month.” The price per piece stays the same.

Discounting without removing anything teaches the client that your first price was not honest.

**Where it breaks:** if the problem is small, the price really is too high for it. Say so and part well.`, ex: 'Write your reply to “it is too expensive” for an offer you have open now: one question, then one smaller scope at a fair price.', quiz: Q('Best first reply? | “Compared to what?” * | “I can do 20% less.” | “That is our fixed rate.” | You do not yet know what they mean.', 'The client has half the budget. You… | Offer half the scope * | Do it all for half | Walk away at once | Price and scope move together.', 'Why is a free discount risky? | It says the first price was padded * | It is illegal | It lowers quality by itself | Trust in the next price drops.').map(fix), src: [VOSS, HZ] },
  com9: { body: `Asking for overdue money is not rude. The work is done; the payment is the other half of the deal.

**The message has four parts:** the fact, the amount, the date it was due, and a question that needs a date.

“Hi Ravi, hope the launch is going well. The second payment of ₹25,000 was due on the 5th and has not reached us yet. Which day this week can you send it?”

Ask **which day**, not “could you please check”. A date can be followed up. “Soon” cannot.

**If there is no reply:**

- **Day 3:** the same message, shorter, by phone.
- **Day 7:** say what stops: “I will pause the remaining pages until this clears.”
- **Day 14:** a written note with the invoice, sent to the person who decides.

Only say you will pause if you mean it, and if your terms allow it.

**Where it breaks:** apologising. “Sorry to trouble you” tells them it can wait.`, ex: 'Write the reminder for money that is late right now: fact, amount, due date, and a question asking which day.', quiz: Q('Which ending gets a date? | “Which day this week can you send it?” * | “Please check when free.” | “Sorry to trouble you.” | It can only be answered with a day.', 'No reply after a week. Next? | Say what work pauses, and mean it * | Send the same text daily | Finish the work first | Silence should have a fair, known result.', 'What belongs in the first line? | The amount and the date it was due * | A long apology | Your bank problems | Facts are not rude.').map(fix), src: [VOSS, S('GOV.UK, Late commercial payments', 'Official', 'https://www.gov.uk/late-commercial-payments-interest-debt-recovery')] },
  com10: { body: `A proposal confirms what you agreed on the call. It should surprise nobody.

**One page, six parts:**

- **Their problem,** in their words.
- **The result** they will have at the end.
- **What is included,** as a counted list: “6 pages, 2 rounds of changes”.
- **What is not included.** This line saves most arguments.
- **Price and stages:** how much, and before which step.
- **Next step and date:** “Reply yes by Friday and we start Monday.”

Give two options at most: the one you recommend, and a smaller one.

Walk through it on a call before you send it. A proposal sent cold gets read for the price only.

**Where it breaks:** sending it without knowing who decides.`, ex: 'Write the six parts for one deal you have open. Keep it under 200 words.', quiz: Q('What should a proposal do? | Confirm what was agreed * | Introduce your company | List every service | New information invites new doubts.', 'Which line prevents most disputes? | What is not included * | Your mission | Awards | Unsaid things become free work.', 'How should it end? | A next step with a date * | “Looking forward” | A longer portfolio | A date lets you follow up.').map(fix), src: [HZ, SPIN] },
  com11: { body: `People remember one person with one problem. Use four beats, sixty seconds.

- **Who and what was wrong:** “A mill owner got no enquiries from his website.”
- **Why it mattered:** “Buyers were calling the mill next door.”
- **What changed:** “We cut it to one page with one button.”
- **What happened:** the real result, or the honest state of it now.

Use a place, a day, or something a person actually said. One true detail does more than five adjectives.

If you do not have a number yet, say what you can: “It went live last week; we are counting calls now.” **Never make the result up.** One false number costs every true one.

**Where it breaks:** making yourself the hero. The client is the hero. You are the one who helped.`, ex: 'Write one true client story in four beats. Change the name if the client would prefer it.', quiz: Q('Who is the hero of a client story? | The client * | You | The website | Buyers picture themselves in the story.', 'You have no result yet. You… | Say what is true so far * | Estimate one | Use a competitor’s | An invented number destroys trust.', 'What makes a story feel real? | One specific true detail * | More adjectives | A longer introduction | Details are hard to fake.').map(fix), src: [WIN] },
  com12: { body: `Winston teaches at MIT that a talk should open with a **promise**: what the audience will know at the end that they do not know now.

- **Weak:** “Good morning, I am Pradhyumn, and I run a design agency.”
- **Strong:** “In the next ten minutes you will learn the three things on your website that lose you calls, and how to fix one of them today.”

Introduce yourself after that, in one line, once they have a reason to care.

**Skip:** a joke first, an apology, “can you hear me”, and a slide of contents. People need a minute to settle, so a joke usually dies.

**End** the same way: say what they now have. Winston advises against finishing on a weak “thank you”; finish on your contribution.

**Where it breaks:** a promise you do not keep. Write the promise last, when you know what you will say.`, ex: 'Write your first two sentences for a talk to business owners: the promise, then who you are.', quiz: Q('What comes first? | A promise of what they will learn * | Your name and history | A joke | It gives them a reason to listen.', 'When do you introduce yourself? | After the promise, in one line * | Before anything | Never | Now they have a reason to care who you are.', 'How should it end? | On what they now have * | “That is all” | “Sorry for the time” | The ending is what stays.').map(fix), src: [WIN] },
  com13: { body: `Hard things get harder with every day you wait. Say them early, in private, in person or on a call, never by text when feelings are involved.

**Four steps:**

- **The fact:** “The last three files came after the date we agreed.”
- **The effect:** “I had to push the client twice.”
- **Their side:** “What is going on?” Then listen fully.
- **The agreement:** “From now, if it will be late, you tell me the day before. Agreed?”

Talk about what happened, not what they are. “You were late three times” can be discussed. “You are careless” can only be fought.

Leave out **always** and **never**. They are rarely true, and the other person will argue with that word instead of the point.

**Where it breaks:** softening it so much that they do not hear it. Say the main sentence once, plainly.`, ex: 'Write the first two sentences of a conversation you have been avoiding: the fact and the effect.', quiz: Q('Which opening works? | “The file came two days late.” * | “You are careless.” | “You never care.” | It is a fact, so it can be discussed.', 'After fact and effect you should… | Ask for their side * | Give the punishment | Change the subject | You may not know the whole story.', 'Why avoid “always”? | They will argue with the word * | It is informal | It is too short | One exception ends the discussion.').map(fix), src: [S('Douglas Stone, Bruce Patton, Sheila Heen, Difficult Conversations (Harvard Negotiation Project)', 'Practitioner')] },
  com14: { body: `Persuasion is honest when the other person would still agree if they knew exactly what you were doing and why.

**Use them with the truth only:**

- **Give first:** send one useful finding about their business, with no strings.
- **Proof:** show a similar client, with permission.
- **Scarcity:** “I can take one more project this month”, only if it is so.
- **Small yes:** start with a small paid step.

**The test:** would you be comfortable if they read your notes? If not, do not do it.

**Lines not to cross:** invented deadlines, fake reviews, hiding a cost until the end, pressing someone who has said no.

**Why it pays:** you want clients for years. A trick works once. In a small city and a small industry, people talk.`, ex: 'Write one honest use of scarcity and one of proof for an offer you have now. Check both facts.', quiz: Q('The test for honest persuasion? | It still works if they know what you are doing * | It closes the deal | Nobody complains | Openness is the line.', 'When may you say “one place left”? | When it is true * | Near month end | With slow clients | False scarcity is a lie.', 'They said no clearly. You… | Accept it and stay friendly * | Ask five more times today | Call their family | Respect keeps the door open.').map(fix), src: [CIA] },
  biz4: { body: `Selling to everyone means starting from zero each time. One type of buyer lets every project make the next one easier.

**Score each type from 1 to 5:**

- **Pain:** do they already know it hurts?
- **Money:** can they pay your price without borrowing?
- **Reach:** can you name twenty of them this week?
- **Proof:** have you already done this for one of them?

Multiply, do not add. A zero on money ruins the rest.

**Then write it in one line:** “I help [who] get [result] without [what they fear].” For example: “I help manufacturers get enquiries from their website without managing a designer.”

Choose for ninety days, not for life. Say yes to other work that arrives, but chase only one type.

**Where it breaks:** choosing the type you would like to be seen with, rather than the one who pays.`, ex: 'Score three buyer types on pain, money, reach and proof. Write your one line for the winner.', quiz: Q('Why multiply the scores? | One zero should sink it * | The numbers look bigger | It is faster | Pain without money is not a market.', 'How long should you commit? | About 90 days * | One message | Forever | Long enough to learn, short enough to change.', 'Other work arrives by itself. You… | May take it, but do not chase it * | Must refuse it | Change your focus | Focus is about where you spend effort.').map(fix), src: [HZ] },
  biz5: { body: `They do not know you, and they owe you nothing. The first message has to earn ten seconds.

**Four lines:**

- **Something true about them** that took you a minute to find.
- **What it costs them.**
- **One useful idea,** given free.
- **A small question,** not “a quick call”.

“Hi Meera, I opened your hotel’s site on my phone. The Book button sits below four photos, so a guest has to scroll to find it. Moving it up is an hour’s work. Shall I send you a picture of how it would look?”

No “I hope this finds you well”, no list of services, no attachment.

**Volume matters, but only with this.** Ten messages like that beat a hundred copies, and copies get you marked as spam.

**Where it breaks:** a compliment that could go to anyone.`, ex: 'Write a four-line first message to one real company. Check the true detail today.', quiz: Q('What goes first? | Something true about them * | Your services | Your awards | It proves the message is for them.', 'Best ending? | “Shall I send you a picture of it?” * | “Let us schedule a demo.” | “Waiting for your reply.” | Small and easy to say yes to.', 'What makes it look like spam? | It could be sent to anyone * | It is short | It names a problem | Generic is the tell.').map(fix), src: [HZ] },
  biz6: { body: `Most people do not say no. They get busy. Silence is not an answer.

**Five touches, each with a reason:**

- **Day 3:** one line on the same thread. “Did this land at a bad time?”
- **Day 7:** something useful: a fix, an example.
- **Day 14:** a short result from similar work.
- **Day 30:** something new about them: a launch, a post.
- **Day 45:** close the file politely. “I will stop here. If this becomes important, reply to this and I will pick it up.”

Never write “just following up”. It gives them nothing.

**The system:** every open lead has a next date. No date means the lead is dead, even if it does not feel so.

**Stop at once** when they say no or ask you to stop.

**Where it breaks:** keeping it in your head.`, ex: 'List every open lead. Give each a date for the next touch and the reason you will use.', quiz: Q('What must each follow-up have? | A new reason * | “Just checking” | A discount | It respects their time.', 'A lead without a next date is… | Dead * | Warm | Fine for a month | Nothing will happen to it.', 'They ask you to stop. You… | Stop at once * | Send one more | Use another number | Respect, and often the law.').map(fix), src: [HZ, SPIN] },
  biz7: { body: `You do not need ideas. You need to write down what already happened at work.

**Every project gives five posts:**

- **The problem,** before you touched it.
- **One decision** and why you made it.
- **A mistake** and what you changed.
- **Before and after.**
- **What the client said,** with permission.

Buyers are not looking for design tips. They look for someone who has solved their problem. So name the buyer: “If you run a mill…”.

**Ask for something small:** “Send me your site and I will tell you one thing to fix.” A like does not pay rent; a message might.

**Rhythm:** three a week that you keep up beats daily for ten days.

**Where it breaks:** writing for other designers. They clap. They do not buy.`, ex: 'Take your last project. Write five post titles from the list above.', quiz: Q('Where do post ideas come from? | Work you already did * | Trending audio | Other designers | It is true and nobody else has it.', 'Who should a post speak to? | The buyer * | Other designers | Everyone | Buyers pay.', 'Which rhythm wins? | Three a week, kept up * | Daily for ten days | Whenever inspired | Keeping it up is the hard part.').map(fix), src: [HZ] },
  biz8: { body: `A developer builds what the file says, not what you meant. Every gap becomes a guess, and every guess becomes a fix.

**A handoff is ready when it has:**

- **Every page** at phone and desktop width.
- **Every state:** empty, loading, error, long text, no image.
- **Final text and images,** not placeholder.
- **Fonts, colours and spacing** as named styles.
- **What moves:** what, when, and for how long.
- **Forms:** what is checked, and where the data goes.
- **Links:** where each one leads.

Record a five-minute screen video walking through it. Then ask the developer to tell you back what they will build.

Agree a delivery date in writing before you promise one to the client. Until then the honest answer is “I will confirm the date by Thursday.”

**Where it breaks:** “it is obvious”. Write that part down twice.`, ex: 'Take one project. Tick each line above, and write down the three biggest gaps.', quiz: Q('Which is most often missing? | Empty, error and long-text states * | The logo | The home page | Designs usually show only the perfect case.', 'How do you check you were understood? | They tell you back what they will build * | They say “okay” | You send more files | “Okay” hides gaps.', 'The client asks for a date you do not have. You… | Say when you will confirm it * | Guess | Promise two weeks | A guessed date becomes a broken promise.').map(fix), src: [S('Figma, Guide to developer handoff', 'Practitioner', 'https://www.figma.com/best-practices/guide-to-developer-handoff/')] },
  biz9: { body: `When everything is urgent, rank. Give each project three numbers from 1 to 5.

- **Cash:** how much money does finishing the next step release, and how soon?
- **Date:** how close is the promise you made?
- **Effort:** how little work is left? 5 means almost done.

Add them up. Do the highest first, **to the end of its next step**, before touching the second.

A project at 90% that unlocks a payment beats an exciting new one at 5%. Nobody pays for 90%.

**Two rules above the score:** a broken promise to a client gets a phone call today, and work that is waiting on a payment waits.

Your own products, such as Avanya, get a fixed weekly slot. Otherwise they eat paid work or never move.

**Where it breaks:** ranking again every hour. Do it once in the morning.`, ex: 'Score every open project on cash, date and effort. Write the one next step of the winner.', quiz: Q('Which goes first? | 90% done, unlocks a payment * | New and exciting | The loudest client | Finishing releases cash.', 'How often do you rank? | Once, in the morning * | Every hour | Once a year | Ranking can become avoidance.', 'How do your own products survive? | A fixed weekly slot * | Whenever free | Before client work | “Whenever” means never.').map(fix), src: [S('Peter Drucker, The Effective Executive', 'Practitioner')] },
  biz10: { body: `Owners will tell you your idea is good because they are polite. So do not ask about your idea. Ask about last week.

**Good questions:**

- “Walk me through the last booking you lost.”
- “What did you do about it?”
- “What do you pay for now, and how much?”
- “Who in your team does this, and how long does it take?”

**Bad questions:** “Would you use an app that…?” “How much would you pay?” People are poor at predicting themselves.

**Real signs:** they already pay for a bad solution, they built a spreadsheet for it, they ask when they can have it, they introduce you to another owner.

**Ten talks, then look:** if seven describe the same pain without you naming it, build the smallest thing that removes it. If not, your guess was wrong, and you learned it cheaply.

**Where it breaks:** pitching in the first minute. After that they talk about you, not about themselves.`, ex: 'Write five questions about the past for a hotel owner, and the names of three owners you can call this week.', quiz: Q('Which question is best? | “Tell me about the last booking you lost.” * | “Would you use our app?” | “Do you like it?” | The past is evidence; the future is politeness.', 'The strongest sign of demand? | They already pay for a poor fix * | They say “great idea” | They follow you | Money spent is proof.', 'Seven of ten name the same pain. Next? | Build the smallest thing that removes it * | Build all modules | Do fifty more talks | You have enough to start small.').map(fix), src: [MOM] },
  biz11: { body: `Software has three prices. Mixing them hides a loss.

- **Setup, once:** moving their data, training, settings. It costs you real hours, so charge for it.
- **Monthly:** for using it. Tie it to something that grows with their gain: rooms, branches, users.
- **Support:** what is included, and what a visit or special change costs.

**Find the monthly number from their side:** what does the problem cost them in a month? If a hotel loses ₹40,000 a month to commission and you save half of it, ₹4,000 is easy to agree to. Those are example figures; ask for theirs.

**Check your side too:** servers, messages and support per customer must sit well below the price.

Three plans at most. Price the middle one for the customer you want.

**Start with paid pilots,** at a lower price with an end date. Free pilots get no attention.

**Where it breaks:** unlimited custom changes for a monthly fee. That is an agency at software prices.`, ex: 'For Avanya, write a setup price, a monthly price tied to one unit, and what support includes. Mark every number you still need to check.', quiz: Q('What should the monthly price follow? | Something that grows with their gain * | Your rent | A competitor’s logo | Then they pay more only when they win more.', 'Why charge for setup? | It takes real hours * | To look premium | To avoid tax | Free setup is a hidden loss.', 'Why a paid pilot? | Payment gets attention and honest feedback * | It earns a lot | Law requires it | What is free is ignored.').map(fix), src: [S('Y Combinator Library, pricing', 'Practitioner', 'https://www.ycombinator.com/library'), HZ] },
  fin4: { body: `A balance sheet is one photo of one day. Three lines.

- **Assets:** what you own: bank, cash, money owed to you, laptop at today’s price.
- **Liabilities:** what you owe: loans, card, unpaid bills, advance taken for work not yet done.
- **Equity:** what is left. Assets minus liabilities.

**Example, made up:** bank ₹30,000 + owed to you ₹25,000 + laptop ₹40,000 = ₹95,000. Loan ₹50,000 + unpaid rent ₹15,000 = ₹65,000. Left: **₹30,000**.

Two surprises for most people: an **advance is a debt** until the work is delivered, and money a client owes is an asset only if they will really pay.

Do one for yourself and one for the business. Never mix them.

**Use:** take the photo on the 1st of each month. The direction matters more than the number.`, ex: 'Make two lists today, own and owe, for yourself only. Work out what is left.', quiz: Q('A client paid an advance; the work is not done. It is… | A liability * | Profit | Equity | You owe them work.', 'Assets ₹95,000, liabilities ₹65,000. Equity? | ₹30,000 * | ₹1,60,000 | ₹95,000 | Own minus owe.', 'What does a balance sheet describe? | One day * | One year | Next month | It is a photo, not a film.').map(fix), src: [VF] },
  fin5: { body: `Every transaction touches two places. Something comes in; something goes out. Debit and credit are only the names for left and right.

**Learn one line:** debit what **comes in** or what you **spend on**. Credit where it **came from**.

- **Client pays ₹25,000:** debit Bank, credit Income.
- **You pay office rent ₹10,000:** debit Rent, credit Bank.
- **You buy a laptop on a loan:** debit Laptop, credit Loan.
- **You move money to yourself:** debit Owner’s drawings, credit Bank. Not an expense.
- **You send an invoice:** debit Money owed to us, credit Income.

The two sides are always equal. If they are not, something is missing, which is the whole point.

**Confusing part:** your bank statement says “credited” when money arrives. That is the bank’s view: it now owes you more. In your own books, the same event is a debit to Bank.`, ex: 'Write the two sides of your last five real transactions.', quiz: Q('You pay rent from the bank. Debit what? | Rent * | Bank | Income | You spent on it; the bank is where it came from.', 'Why does your bank say “credited”? | It is their book: they owe you more * | A mistake | It is a gift | Each side keeps its own view.', 'You move money from the business to yourself. It is… | Drawings, not an expense * | Income | Rent | The business did not use it up.').map(fix), src: [VF] },
  fin6: { body: `A profit and loss is a film of a month or a year. Read it from the top and ask what each step ate.

- **Revenue:** work billed.
- **minus direct costs:** freelancers, hosting, anything a project needs. That leaves **gross profit**.
- **minus running costs:** rent, salaries, software. That leaves **operating profit**.
- **minus interest and tax.** That leaves **net profit**.

**Gross margin** is gross profit divided by revenue. If it is low, your prices or your delivery are wrong. If gross is fine and net is poor, your office is too heavy.

**Example, made up:** revenue ₹1,00,000, direct costs ₹30,000, gross ₹70,000 (70%). Running costs ₹55,000. Operating profit ₹15,000.

**Compare with last month,** line by line. One number alone says little.

**Where it breaks:** founders forget their own pay. Work out the profit after a fair salary for you, or the business only looks healthy.`, ex: 'Write last month’s lines for Asterisks.Inc from top to bottom. Name the one line that ate the most.', quiz: Q('Revenue ₹1,00,000, direct costs ₹30,000. Gross margin? | 70% * | 30% | ₹30,000 | 70,000 divided by 1,00,000.', 'Good gross, poor net. Look at… | Running costs * | Prices | Taxes only | The projects earn; the office eats.', 'Whose pay is usually forgotten? | The founder’s * | The bank’s | The client’s | Free labour hides a loss.').map(fix), src: [VF] },
  fin7: { body: `Profit is an opinion about a period. Cash is what is in the bank. They differ because of time.

**Why a profitable month can leave you broke:**

- You billed ₹50,000 and collected ₹20,000.
- You paid a year of software today.
- You repaid a loan. It lowers cash but is not a cost.
- You took an advance last month, and it is already spent.

**Three pots in a cash flow statement:** money from **running** the business, money on **things you buy or sell** to run it, and money from **loans or owners**.

A healthy business fills the first pot by itself. If the third pot keeps you alive, you are not making it yet.

**Weekly habit:** what comes in and goes out in the next 30 days, by date. Not monthly totals: dates. Rent on the 5th and a payment on the 20th is a problem, even if the month adds up.`, ex: 'List every rupee you expect in and out in the next 30 days with its date. Find the lowest day.', quiz: Q('You repaid a loan. It changes… | Cash, not profit * | Profit, not cash | Neither | It is returning money, not a cost. Interest is the cost.', 'Which pot should keep a business alive? | Running the business * | Loans | Selling equipment | Others run out.', 'Why list by date? | A month can add up and still run dry * | Banks require it | It looks neat | Timing is the danger.').map(fix), src: [VF] },
  fin8: { body: `A price means nothing until you subtract your hours.

**Four numbers:** price, money spent on it, hours spent, and the cost of one hour.

**Cost of an hour:** monthly running costs plus a fair salary for you, divided by the hours you can really bill. **Example, made up:** ₹25,000 + ₹35,000 = ₹60,000. At 100 billable hours, one hour costs ₹600.

**Project:** price ₹50,000, freelancer ₹8,000, 60 hours × ₹600 = ₹36,000. Left: ₹6,000, or **12%**.

The same project at 40 hours leaves ₹18,000, or 36%. **Hours, not prices, usually decide.**

Extra rounds of changes are the usual leak. Count them from today.

**Do it at the end of every project,** and quote the next one from the real hours, not the hoped-for ones.

Your own projects show this under Projects, once you track time on them.`, ex: 'Work out your cost per hour. Then take your last project and find what it really left.', quiz: Q('₹50,000 price, ₹8,000 spent, 60 hours at ₹600. Left? | ₹6,000 * | ₹42,000 | ₹14,000 | 50,000 − 8,000 − 36,000.', 'What usually kills the margin? | Extra hours * | Hosting | The logo | Rounds of changes add up quietly.', 'Quote the next project from… | Real hours on the last one * | A competitor’s price | A feeling | Your own record is the best evidence.').map(fix), src: [VF] },
  fin9: { body: `A salary of ₹20,000 never costs ₹20,000.

**Add:** laptop and software, desk, paid leave and holidays, your hours to train and check, and any legal contributions. Ask your CA which ones apply at your size.

**A rough start is 1.3 to 1.5 times the salary.** That is a rule of thumb, not a law; do your own sum.

**What revenue does it need?** If your gross margin is 60%, every ₹1 of cost needs ₹1 ÷ 0.6 = ₹1.67 of sales. A person who costs ₹28,000 a month needs about **₹46,700 a month more in sales**, only to break even.

**Before you hire, check three things:** the work has been too much for three months, the money is recurring, and you have three months of their pay in the bank.

**Try first:** a freelancer on fixed tasks. It costs more per hour and far less per mistake.`, ex: 'Take the next role you want. Work out its full monthly cost and the extra sales it needs.', quiz: Q('Cost ₹28,000, margin 60%. Extra sales to break even? | About ₹46,700 * | ₹28,000 | ₹16,800 | 28,000 ÷ 0.6.', 'The safest time to hire? | Recurring income already covers it * | After one big project | When tired | A project ends; a salary does not.', 'Why try a freelancer first? | A wrong choice costs less * | They are always better | No contract needed | You can stop after the task.').map(fix), src: [VF] },
  fin10: { body: `Break-even is the sales you need before the first rupee of profit.

**Fixed costs ÷ gross margin = break-even sales.**

**Example, made up:** rent, salaries and software ₹30,000. For every ₹100 you bill, ₹75 is left after project costs, so the margin is 75%. ₹30,000 ÷ 0.75 = **₹40,000 a month**.

Add your own pay to the fixed costs. If you need ₹30,000, it becomes ₹60,000 ÷ 0.75 = ₹80,000. That is the real number.

**Use it as a date:** if break-even is ₹40,000 and you reach it on the 12th, everything after that is profit. If you reach it on the 29th, one lost client ends the month in loss.

**Two ways to lower it:** cut a fixed cost, or raise the margin. Retainers help most, because you start the month closer to the line.`, ex: 'Work out your break-even twice: without your pay, then with it. Compare both with your recurring income.', quiz: Q('Fixed ₹30,000, margin 75%. Break-even? | ₹40,000 * | ₹22,500 | ₹30,000 | 30,000 ÷ 0.75.', 'Why add your own pay? | Without it you work for free * | For tax | To look bigger | The business must be able to pay you.', 'What do retainers change? | You start the month closer to the line * | The formula | Your rent | Part of the sales is already there.').map(fix), src: [VF] },
  fin11: { body: `Every yes is a no to something else. Opportunity cost is the value of the best thing you gave up.

**Example, made up:** a ₹15,000 logo takes 30 hours. In those 30 hours you could send 60 good messages. If one in 60 becomes a ₹15,000-a-month client, the logo cost you far more than it paid.

It works for money too. ₹20,000 on a gadget is not ₹20,000. It is also the month of rent it would have covered.

**Ask before a yes:** “If I do this, what will I not do this week?” If you cannot name it, you have not looked.

**Do not count past money.** What you have already spent is gone either way. Only what comes next matters.

**Where it breaks:** comparing with a dream. Compare with something you would really have done.`, ex: 'Name one thing you said yes to this week. Write what you did not do because of it, with a rupee value.', quiz: Q('Opportunity cost is… | The best thing you gave up * | The price you paid | Money lost to tax | Price is only part of the cost.', 'Money already spent should… | Not count in the decision * | Decide it | Be doubled | It is gone either way.', 'The question to ask before a yes? | “What will I not do because of this?” * | “Is it popular?” | “Can I start today?” | It makes the hidden cost visible.').map(fix), src: [S('N. Gregory Mankiw, Principles of Economics', 'University')] },
  fin12: { body: `The order matters more than the product. This is general education, not advice for your own case.

- **1. Know your month:** what you spend at the minimum.
- **2. Small cushion:** one month of it, in a separate account.
- **3. Expensive debt first:** card dues and personal loans. Clearing a 36% card is a certain saving; no investment promises that.
- **4. Emergency fund:** three to six months. With uneven business income, aim for six.
- **5. Insurance:** health cover before any investing.
- **6. Then invest,** in something you understand, money you will not need for years.

**Keep the fund boring:** safe, reachable in a day or two, not in shares.

**Ignore** anything that promises a fixed high return. Check that an adviser is registered with SEBI.

**Where it breaks:** starting at step 6 because it is exciting.`, ex: 'Write your minimum month. Then write which step you are on, and the amount that finishes it.', quiz: Q('What comes before investing? | A cushion, costly debt, insurance * | A demat account | A stock tip | They protect you from selling at a bad time.', 'Uneven income. Emergency fund of… | About six months * | One week | None | The gaps are longer.', 'A scheme promises fixed high returns. You… | Stay away and check SEBI * | Try a little | Tell friends first | High and guaranteed do not go together.').map(fix), src: [VP, S('SEBI Investor', 'Official', 'https://investor.sebi.gov.in/')] },
  psy4: { body: `Researchers Mayer, Davis and Schoorman describe three things people judge before they trust you.

- **Ability:** can you do it?
- **Good will:** do you care about my interest, not only yours?
- **Integrity:** do you do what you said?

**Show all three in a first week:**

- **Ability:** one clear finding about their business.
- **Good will:** tell them about one thing they should not buy from you.
- **Integrity:** make a small promise with a time, and keep it early. “You will have it by 5 today.”

Small kept promises build faster than one large one, because there are more of them.

**When you break one,** say it before they notice, say what you will do, and do it.

**Where it breaks:** saying “trust me”. Evidence does that job better.`, ex: 'Write one small promise, with a time, to make to a client today. Keep it an hour early.', quiz: Q('The three parts of trust? | Ability, good will, integrity * | Price, speed, looks | Charm, age, office | From Mayer, Davis and Schoorman, 1995.', 'What shows good will best? | Advising against something you sell * | A discount | A gift box | It costs you, so it is believable.', 'You will miss a promise. You… | Tell them before they notice * | Wait | Blame someone | Integrity shows most when it is hard.').map(fix), src: [S('Mayer, Davis and Schoorman (1995), An integrative model of organizational trust', 'Peer-reviewed')] },
  psy5: { body: `Cialdini grouped what moves people to say yes. They are shortcuts, and they work best when they are true.

- **Giving back:** people return a favour. Give something useful first.
- **Consistency:** people act in line with what they have said. Ask them to state the problem themselves.
- **What others do:** show someone like them.
- **Liking:** we say yes to people who are like us and on our side.
- **Authority:** relevant experience, shown, not claimed.
- **Scarcity:** what is limited is wanted more.
- **Unity:** being part of the same group.

**In a sales call:** consistency does most of the work. “You said you lose two buyers a month because of this. Shall we fix that first?”

**Know them for defence too.** When you feel a sudden rush to buy, name the one being used on you.`, ex: 'Pick one open deal. Choose two principles that are truly present and write the sentence for each.', quiz: Q('“You said this costs you two buyers a month.” Which one? | Consistency * | Scarcity | Liking | You use their own words.', 'What makes proof work? | The example is like them * | It is a famous brand | It is long | We follow people like us.', 'A shop timer makes you rush. That is… | Scarcity * | Unity | Giving back | Name it, then decide.').map(fix), src: [CIA] },
  psy6: { body: `Every pull costs twice: the minute you look, and the time it takes to get back into the work. So reduce the pulls. Do not rely on resisting them.

**Change the room, not the person:**

- Phone in another room during a work block. Not face down on the desk.
- Notifications off, except calls from a few people.
- Two fixed times to read messages.
- One tab for the task. Write other thoughts on paper.
- Log out of the apps that pull you. One extra step is often enough.

Some studies found that a phone nearby lowers thinking even when it is off. Later studies did not always find it, so treat that as unsure. What is not in doubt: a phone you cannot reach does not interrupt you.

**Start with one block:** 45 minutes, tomorrow, before you open anything.

**Where it breaks:** a perfect system with twelve rules. Use two.`, ex: 'Choose tomorrow’s 45-minute block. Write the time, the task, and where the phone will be.', quiz: Q('The best place for the phone? | Another room * | Face down beside you | In your hand, on silent | You cannot reach what is not there.', 'Is “a phone nearby lowers thinking” settled? | No, studies disagree * | Yes, completely | It was never studied | Some repeats did not find it.', 'How many rules to begin with? | Two * | Twelve | None | A system you keep beats a perfect one.').map(fix), src: [S('Ward et al. (2017), Brain Drain, Journal of the Association for Consumer Research', 'Peer-reviewed')] },
  psy7: { body: `Reading a page again feels like learning. Mostly it is recognising.

**Two habits with strong evidence:**

- **Recall:** close the book and write what you remember. Roediger and Karpicke (2006) found that students who tested themselves remembered more a week later than students who read the text again.
- **Spacing:** the same study time, spread over days, lasts longer than in one sitting. A large review by Cepeda and others (2006) supports this.

**For a business book:**

- Read one chapter. Close it. Write three lines.
- Two days later, write them again without looking.
- A week later, use one of them in real work.

Your flashcards here do the spacing for you.

**It should feel hard.** If it is easy, you are recognising, not recalling.

**Where it breaks:** highlighting everything. Mark one line a page, in your own words.`, ex: 'Without looking, write three things from the last lesson you finished. Then check.', quiz: Q('What beats reading again? | Testing yourself * | Highlighting | Reading faster | Recall strengthens memory.', 'Two hours to study. Best? | Four half-hours over days * | Two hours tonight | Two hours on exam day | Spacing helps it last.', 'It feels hard to recall. That is… | A good sign * | A reason to stop | Poor talent | The effort is what does the work.').map(fix), src: [S('Roediger and Karpicke (2006), Test-enhanced learning, Psychological Science', 'Peer-reviewed'), S('Cepeda et al. (2006), Distributed practice, Psychological Bulletin', 'Peer-reviewed')] },
  psy8: { body: `“It takes 21 days” is not what the research shows.

Lally and others (2010) followed 96 people building one daily habit. It took a **median of 66 days** to feel automatic, and individual people ranged from **18 to 254**. Simple habits, like a glass of water, came faster than exercise.

**Two useful findings:**

- Missing one day did not noticeably harm the habit. So one miss is not a failure.
- Repeating it in the **same situation** matters: after the same event, in the same place.

**Use it:**

- Tie it to something that already happens: “After I punch in, I send one message.”
- Make it so small that a bad day cannot stop it.
- Never miss twice.
- Judge it after ten weeks, not ten days.

**Keep in mind:** it was one small study of volunteers. Take the shape of it, not the exact number.`, ex: 'Write one habit as: After I ___, I will ___, in ___. Make the action under two minutes.', quiz: Q('The median time in the study? | 66 days * | 21 days | 7 days | With a range of 18 to 254.', 'You missed yesterday. You… | Do it today * | Start again from zero | Give up | One miss made no noticeable difference.', 'What helps it become automatic? | The same situation each time * | More apps | A bigger goal | The situation becomes the trigger.').map(fix), src: [S('Lally et al. (2010), How are habits formed, European Journal of Social Psychology', 'Peer-reviewed')] },
  psy9: { body: `Smart people make these mistakes because they feel like good judgement.

- **Sunk cost:** “I have put three months in, so I must go on.” Ask: **if I had nothing in this today, would I start it?**
- **Planning error:** we imagine the best case. Ask how long the **last three** similar jobs took, and use that.
- **Looking for agreement:** we notice what supports us. Ask one person to argue against you.
- **First number:** the first price said pulls everything after it. Work out your number before you hear theirs.
- **Too sure:** write your guess and a percentage. Check it in a month. You will be humbler and better.

Knowing the names does not protect you. **A written question does.** Keep these on one card and read it before any decision above an amount you choose.

**Where it breaks:** using the names to win arguments with other people.`, ex: 'Take a project you are unsure of. Answer: with nothing in it today, would I start it? Write why.', quiz: Q('The question for sunk cost? | “Would I start this today?” * | “How much did I spend?” | “Who chose this?” | Only the future can change.', 'How do you estimate a project? | Time the last three took * | Best case | What the client hopes | Your record is calmer than your hope.', 'What protects you best? | Written questions * | Knowing the names | Being clever | Knowing a bias does not remove it.').map(fix), src: [KAH, S('Arkes and Blumer (1985), The psychology of sunk cost', 'Peer-reviewed'), S('Buehler, Griffin and Ross (1994), Exploring the planning fallacy', 'Peer-reviewed')] },
  psy10: { body: `You cannot choose your first feeling. You can choose the next ten seconds.

**Before you reply:**

- **Breathe out slowly,** longer than you breathe in. Twice.
- **Name it** to yourself: “I am angry because this feels unfair.”
- **Look for another reason** for what they did: under pressure, missing a fact, badly informed.
- **Then ask one question** before you state anything.

Looking at a situation differently before you react is called reappraisal. Gross and others found it lowers the feeling better than hiding it, and that hiding it makes you remember less of what was said.

**For messages:** write the angry reply, do not send it, read it in an hour.

**In a room:** “Give me five minutes, I want to answer this properly.” Nobody respects you less for that.

You know this from MMA: the one who loses his temper leaves an opening.

**Where it breaks:** calm used as silence. Come back and say the thing.`, ex: 'Recall the last message that made you angry. Write two other reasons they may have sent it.', quiz: Q('What works better than hiding anger? | Seeing the situation another way * | Replying fast | Being sarcastic | Reappraisal lowers the feeling itself.', 'An angry reply is ready. You… | Wait an hour and read it again * | Send it | Send it to friends | The hour costs nothing.', 'You need time in a meeting. You say… | “Give me five minutes to answer properly.” * | Nothing, and leave | “You are wrong.” | It is honest and strong.').map(fix), src: [S('Gross (2002), Emotion regulation, Psychophysiology', 'Peer-reviewed'), VOSS] },
  mat4: { body: `Adding grows in a line. Multiplying bends upwards.

**10% a month for a year** is not 120%. Each month grows the month before: 1.10 multiplied by itself 12 times is **3.14**. So ₹10,000 becomes about **₹31,400**.

- 5% a month for a year: × 1.80
- 10%: × 3.14
- 20%: × 8.92

**Rule of 72:** divide 72 by the percent to get the time to double. At 10% a month, about 7 months. At 12% a year, about 6 years.

**It works against you as well.** A card at 3% a month is × 1.43 in a year, so ₹10,000 becomes about ₹14,300.

**Be honest with it:** nobody keeps 20% a month for long. Small percentages on a small base are easy; the same on a large base is hard. Use it to choose habits, not to predict wealth.`, ex: 'Take your recurring income. Work out where it stands in 12 months at 5% and at 10% a month.', quiz: Q('10% a month for 12 months gives… | × 3.14 * | × 2.2 | × 1.2 | 1.1 multiplied by itself 12 times.', 'Doubling time at 8%? | About 9 periods * | 12.5 | 4 | 72 ÷ 8.', '₹10,000 on a card at 3% a month for a year? | About ₹14,300 * | ₹13,600 | ₹10,300 | It compounds too.').map(fix), src: [ARITH] },
  mat5: { body: `Five projects paid: 10, 12, 15, 18 and 95 thousand.

- **Mean:** add and divide: 150 ÷ 5 = **30 thousand**.
- **Median:** the middle one in order: **15 thousand**.

Nobody paid anything near 30. One large project pulled the mean up. If you plan next month on the mean, you will be short.

**Which one to use:**

- **Median** for “what is normal”: project size, reply time, salaries, reel views.
- **Mean** when the total matters: average spend a day × 30 = the month.

**Always ask for the spread.** “Delivery takes 10 days on average” might be 9 to 11, or 2 to 40. For a client those are different promises.

**And how many?** An average of three is a story, not a pattern.

Your own hook results here use the median for this reason.`, ex: 'Find the mean and median of your last five project prices. Write which one you would plan with.', quiz: Q('10, 12, 15, 18, 95. Median? | 15 * | 30 | 95 | The middle in order.', 'What pulls the mean? | One very large value * | The middle value | Nothing | The median stays calm.', 'To get a month’s spending from a day’s, use… | The mean * | The median | The largest | The total matters here.').map(fix), src: [S('OpenStax, Introductory Statistics', 'University', 'https://openstax.org/details/books/introductory-statistics-2e')] },
  mat6: { body: `Two numbers tell you if growing is worth it.

- **Customer cost (CAC):** everything spent to win clients, divided by clients won. Count your hours.
- **Lifetime value (LTV):** monthly fee × margin × months they stay.

**Example, made up:** in a month you spend ₹6,000 on tools and 30 hours at ₹600, so ₹24,000, and win 2 clients. CAC = **₹12,000**. Each pays ₹15,000 a month at a 60% margin and stays 8 months: ₹15,000 × 0.6 × 8 = **₹72,000**. LTV is 6 times CAC.

**Rules of thumb:** 3 times or more is healthy. Also ask how many months it takes to earn back the CAC: here ₹12,000 ÷ ₹9,000, under two months. With little cash, that second number matters more.

**The cheapest way to raise LTV** is keeping a client two months longer.

**Where it breaks:** guessing how long they stay. With a few clients, use the shortest stay you have seen.`, ex: 'Work out CAC for last month and LTV for one monthly client. Mark which numbers are guesses.', quiz: Q('₹24,000 spent, 2 clients won. CAC? | ₹12,000 * | ₹24,000 | ₹48,000 | Spend divided by clients.', '₹15,000 a month, 60% margin, 8 months. LTV? | ₹72,000 * | ₹1,20,000 | ₹9,000 | 15,000 × 0.6 × 8.', 'With little cash, watch… | Months to earn back the cost * | LTV only | Followers | You need the money back soon.').map(fix), src: [ARITH, HZ] },
  mat7: { body: `An equation is a balance. Do the same thing to both sides until the unknown stands alone.

**“How many clients do I need?”** Goal ₹60,000, already have ₹15,000, each new one pays ₹15,000.

- 15,000 + 15,000 × **n** = 60,000
- Take 15,000 from both sides: 15,000 × n = 45,000
- Divide both sides by 15,000: **n = 3**

**“What price gives me what I want?”** You want ₹40,000 after a 20% cost.

- price × 0.8 = 40,000
- price = 40,000 ÷ 0.8 = **₹50,000**

Not ₹48,000. Adding 20% to 40,000 is the common mistake, because the 20% is of the price.

**Three steps every time:** name the unknown, write the sentence as a sum, undo what was done to it, last thing first.

**Check** by putting the answer back in.`, ex: 'Write your own goal as an equation with one unknown. Solve it and check it.', quiz: Q('Want ₹40,000 after 20% goes. Price? | ₹50,000 * | ₹48,000 | ₹60,000 | 40,000 ÷ 0.8.', '12,000 + 20,000n = 52,000. n? | 2 * | 3 | 4 | 40,000 ÷ 20,000.', 'How do you check? | Put the answer back in * | Ask someone | Round it | Both sides must match.').map(fix), src: [S('Khan Academy, Algebra basics', 'Practitioner', 'https://www.khanacademy.org/math/algebra-basics')] },
  mat8: { body: `A deal worth ₹1,00,000 with a 30% chance is not ₹1,00,000. Its **expected value** is ₹30,000.

**Add up a pipeline:**

- ₹1,00,000 × 30% = ₹30,000
- ₹50,000 × 60% = ₹30,000
- ₹20,000 × 90% = ₹18,000
- Total on paper ₹1,70,000, expected **₹78,000**

Each deal still lands fully or not at all. The expected value is useful across many, not for one. **Never spend it.**

**Where do the percentages come from?** Your record. If you sent 10 proposals and won 2, a new one starts at 20%, however good the call felt.

**Chances multiply:** a 50% reply, then a 40% yes, is 0.5 × 0.4 = 20%.

**At least one:** three deals at 30% each. The chance that all fail is 0.7 × 0.7 × 0.7 = 34%. So at least one lands 66% of the time.

More conversations beat better hopes.`, ex: 'List your open deals with a chance from your record. Work out the expected total and compare it with the paper total.', quiz: Q('₹50,000 at 60%. Expected value? | ₹30,000 * | ₹50,000 | ₹20,000 | Multiply.', '50% reply, then 40% yes. Together? | 20% * | 90% | 45% | Chances in a row multiply.', 'Can you spend expected value? | No, it may be zero * | Yes | Half of it | It is a planning number, not cash.').map(fix), src: [S('OpenStax, Introductory Statistics', 'University', 'https://openstax.org/details/books/introductory-statistics-2e')] },
  mat9: { body: `Before you read the line, read the edges.

- **Does the axis start at zero?** Bars must. A bar from 95 to 100 makes 2% look like double. Lines may start higher, if it is said.
- **Two axes?** Two different scales on one chart can make anything look related. Be suspicious.
- **Which dates?** A chart that starts on the worst day always shows growth. Ask for a longer stretch.
- **Running total or per month?** A running total can only go up, even in a dying business.
- **Percent of what?** “200% growth” from 1 to 3 is two more.

**Then say it in one sentence** with numbers: “Enquiries went from 8 to 11 a month.” If you cannot, you have not understood it.

**In your own work:** use charts that would still persuade an honest critic. A client who spots a trick once checks everything after.`, ex: 'Find one chart in an advert or a post. Write what its axis hides, and the honest sentence.', quiz: Q('Which chart must start at zero? | Bars * | Lines | None | Bar length is the message.', 'A running total goes up. That shows… | Nothing about the last month * | Strong growth | Profit | It can only go up.', '“200% growth”, from 1 to 3. Really? | Two more * | Two hundred more | Double the market | Small bases give big percentages.').map(fix), src: [S('Edward Tufte, The Visual Display of Quantitative Information', 'Classic')] },
  mat10: { body: `One forecast is a wish. Three show you the range you must survive.

- **Low:** only what is signed and recurring. No new deals.
- **Middle:** low, plus deals × the chance your record supports.
- **High:** everything closes.

**Example, made up, for one month:** recurring ₹30,000. Open deals: ₹20,000 at 60%, ₹40,000 at 25%.

- Low: **₹30,000**
- Middle: 30,000 + 12,000 + 10,000 = **₹52,000**
- High: **₹90,000**

**Use them for different things:** fixed costs must fit inside **low**. Plan your sales effort from **middle**. Never spend from **high**.

Write down what each case assumes. At month end, compare, and change the assumption, not the memory.

Your Revenue page does this from your own deals.

**Where it breaks:** calling the high case “the plan”.`, ex: 'Build your three cases for next month. Write the one assumption that matters most in each.', quiz: Q('Fixed costs should fit inside… | The low case * | The middle | The high | They must be paid even in a bad month.', 'Recurring ₹30,000, one deal ₹20,000 at 60%. Middle? | ₹42,000 * | ₹50,000 | ₹30,000 | 30,000 + 12,000.', 'The month ended far off. You… | Change the assumption * | Forget it | Blame luck | That is how the next one improves.').map(fix), src: [ARITH] },
};
/** Quiz lines mark the right answer with a star; it is taken off here. */
function fix(q: Quiz): Quiz { return { ...q, o: q.o.map((x) => x.replace(/ \*$/, '')) }; }

/** Business and money words in one line each, for Ask. */
export const GLOSSARY: [string, string][] = [
  ['retainer', 'A fixed amount a client pays every month for agreed work. It is steady, so it can carry your fixed costs.'], ['mrr monthly recurring revenue', 'Monthly recurring revenue: what comes in every month without selling again. One-off projects do not count.'], ['arr annual recurring revenue', 'Annual recurring revenue: monthly recurring revenue × 12.'], ['revenue turnover', 'All the money earned from work, before any cost is taken out.'], ['gross profit', 'Revenue minus the direct costs of doing the work, such as freelancers and hosting.'], ['gross margin', 'Gross profit divided by revenue, as a percent. ₹70 left from every ₹100 is 70%.'], ['net profit', 'What is left after every cost, interest and tax.'], ['net margin', 'Net profit divided by revenue, as a percent.'], ['operating profit', 'Gross profit minus running costs such as rent, salaries and software.'],
  ['markup', 'Profit as a percent of cost. ₹100 cost sold at ₹150 is a 50% markup but a 33% margin.'], ['cash flow', 'Money actually arriving and leaving, by date. A profitable month can still have poor cash flow.'], ['burn rate', 'How much more goes out than comes in each month.'], ['runway', 'How many months you can keep going: cash in the bank divided by monthly burn.'], ['break even breakeven', 'The sales you need to cover all costs. Fixed costs ÷ gross margin.'], ['cac customer acquisition cost', 'Customer acquisition cost: all money and time spent to win clients, divided by the clients won.'], ['ltv lifetime value', 'Lifetime value: monthly fee × margin × the months a client stays.'], ['churn', 'The share of clients or income you lose in a period. 1 of 10 clients leaving in a month is 10%.'], ['roi return on investment', 'Return on investment: (gain − cost) ÷ cost. Spend ₹100, get ₹150 back: 50%.'], ['roas', 'Return on ad spend: sales from ads ÷ money spent on them. It ignores every other cost.'],
  ['asset', 'Something you own that has value: cash, money owed to you, equipment.'], ['liability', 'Something you owe: loans, unpaid bills, and advances for work not done yet.'], ['equity', 'What is left when you take what you owe from what you own. Also: a share in a company.'], ['accounts receivable receivables', 'Money clients owe you for work already billed.'], ['accounts payable payables', 'Money you owe to others for things already received.'], ['working capital', 'What is free to run the business day to day: current assets minus current liabilities.'], ['depreciation', 'Spreading the cost of something, such as a laptop, over the years you use it.'], ['overhead overheads', 'Costs that come every month whether you have work or not.'], ['fixed cost', 'A cost that stays the same however much you sell, such as rent.'], ['variable cost', 'A cost that grows with the work, such as a freelancer per project.'], ['invoice', 'A request for payment for work, with the amount, the date and what it was for.'],
  ['pipeline', 'All the deals that are open and not yet won or lost.'], ['lead', 'A person or company that might buy from you.'], ['discovery call', 'The first proper call, to find the problem, the budget, who decides and by when.'], ['upsell', 'Selling more, or a better version, to someone who is already buying.'], ['scope creep', 'Work growing beyond what was agreed, without the price growing.'], ['sow scope of work', 'Scope of work: the written list of what you will deliver, by when, and what is not included.'], ['nda', 'Non-disclosure agreement: a promise not to share what you are told.'], ['sla', 'Service level agreement: written promises about speed and quality, such as replying within a day.'], ['mvp', 'Minimum viable product: the smallest version that real people can use and you can learn from.'], ['b2b', 'Business to business: selling to companies.'], ['b2c', 'Business to consumer: selling to people.'], ['d2c', 'Direct to consumer: a brand selling to people itself, without shops in between.'], ['saas', 'Software as a service: software paid for monthly or yearly and used online.'], ['erp', 'Enterprise resource planning: one system for a company’s stock, orders, accounts and people.'], ['crm', 'Customer relationship management: one place for every contact, deal and follow-up.'], ['pms', 'Property management system: the software a hotel runs on, for rooms, check-ins and bills.'], ['ota', 'Online travel agency, such as Booking.com or MakeMyTrip. It takes a commission on each booking.'],
  ['cta call to action', 'Call to action: the one thing you ask the reader to do next.'], ['hook', 'The first words or seconds that make someone stop and stay.'], ['conversion rate', 'The share of people who do what you wanted: 3 enquiries from 100 visitors is 3%.'], ['funnel', 'The steps from stranger to client, with fewer people at each step.'], ['kpi', 'Key performance indicator: the few numbers that tell you if it is working.'], ['ux', 'User experience: how it feels and works to use something.'], ['ui', 'User interface: the screens and controls people see and touch.'], ['design system', 'The shared set of colours, type, spacing and parts that keeps every screen consistent.'], ['wireframe', 'A plain sketch of a screen, for structure, before any styling.'], ['compound interest', 'Interest on the interest. Growth on a growing amount.'], ['inflation', 'Prices rising over time, so the same money buys less.'], ['credit score', 'A number lenders use to judge how reliably you repay. In India, CIBIL scores run from 300 to 900.'], ['emi', 'Equated monthly instalment: the fixed amount you repay on a loan each month.'],
];
