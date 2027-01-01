/** Five tracks. Core lessons are written in full; the rest have an objective and are written on request from cited sources, then saved. */
import { SPEAKING } from './speaking';
export interface Quiz { q: string; o: string[]; a: number; why: string }
export interface Source { t: string; u?: string; k: 'Peer-reviewed' | 'University' | 'Practitioner' | 'Official' | 'Classic' }
export interface Lesson { id: string; title: string; goal: string; min: number; body?: string; ex?: string; quiz?: Quiz[]; src?: Source[]; video?: string; length?: string }
export interface Track { id: string; name: string; why: string; color: string; modules: { name: string; lessons: Lesson[] }[] }
const L = (id: string, title: string, goal: string, min = 12): Lesson => ({ id, title, goal, min });
const MIT: Source = { t: 'Patrick Winston, How to Speak, MIT OpenCourseWare', u: 'https://ocw.mit.edu/courses/res-tll-005-how-to-speak-january-iap-2018/', k: 'University' }, GSB: Source = { t: 'Matt Abrahams, Think Fast, Talk Smart, Stanford GSB', u: 'https://www.gsb.stanford.edu/business-podcasts/think-fast-talk-smart', k: 'University' }, TED: Source = { t: 'Julian Treasure, How to speak so that people want to listen, TED', u: 'https://www.ted.com/talks/julian_treasure_how_to_speak_so_that_people_want_to_listen', k: 'Practitioner' }, HZ: Source = { t: 'Alex Hormozi, free courses, Acquisition.com', u: 'https://acquisition.com/training', k: 'Practitioner' }, VF: Source = { t: 'Varsity, Fundamental Analysis (chapters 4 to 8)', u: 'https://zerodha.com/varsity/module/fundamental-analysis/', k: 'Practitioner' }, VP: Source = { t: 'Varsity, Personal Finance', u: 'https://zerodha.com/varsity/module/personalfinance/', k: 'Practitioner' }, PSY: Source = { t: 'John Gabrieli, Introduction to Psychology, MIT OpenCourseWare', u: 'https://ocw.mit.edu/courses/9-00sc-introduction-to-psychology-fall-2011/', k: 'University' }, II: Source = { t: 'Gollwitzer and Sheeran (2006), if-then plans, 94 tests', u: 'https://kops.uni-konstanz.de/entities/publication/2e749bfb-8533-437c-8203-7e788c910c5f', k: 'Peer-reviewed' }, MON: Source = { t: 'Harkin et al. (2016), monitoring goal progress, 138 studies', u: 'https://eprints.whiterose.ac.uk/id/eprint/87431/', k: 'Peer-reviewed' };
export const TRACKS: Track[] = [
  { id: 'com', name: 'Communication', why: 'Every deal you close is a conversation.', color: 'var(--accent)', modules: [
    { name: 'Say it clearly', lessons: [
      { id: 'com1', title: 'Answer first', goal: 'Give the answer in your first sentence, every time.', min: 10, body: `Most people tell the story and arrive at the point. Busy clients want the point, then the story if they need it.

**The shape:** answer, reason, example, answer again. Four sentences.

Asked “How is the website going?”, the weak version walks through the week. The strong version:

- **Answer:** It will be live on Friday.
- **Reason:** The design is approved and only the contact page is left.
- **Example:** You can click through the other five pages today.
- **Again:** So, Friday, if I get the contact details by tomorrow.

Notice the last line also asks for something. A clear answer makes the next step obvious.

**Where it breaks:** bad news. Say it first too, but add the fix in the same breath: “We will miss Friday. It will be Monday, and here is what I have changed.”`, ex: 'Write four sentences answering: “Why should I pay you every month?” Use answer, reason, example, answer.', quiz: [{ q: 'A client asks if the logo is ready. What comes first?', o: ['Why it took longer than planned', 'Yes, or the date it will be', 'What inspired the concept'], a: 1, why: 'The question was about readiness. Everything else is support.' }, { q: 'You will miss a deadline. Best first sentence?', o: ['“It has been a crazy week.”', '“We will miss Friday; it will be Monday.”', '“I wanted to update you on progress.”'], a: 1, why: 'Bad news early builds more trust than bad news late.' }, { q: 'Why repeat the answer at the end?', o: ['To fill time', 'So the listener leaves with the point and the next step', 'It sounds formal'], a: 1, why: 'People remember endings.' }], src: [GSB, MIT] },
      { id: 'com2', title: 'What, so what, now what', goal: 'Speak well when you are put on the spot.', min: 10, body: `Matt Abrahams teaches a simple structure for moments you did not prepare for.

- **What:** the fact.
- **So what:** why it matters to this person.
- **Now what:** the next step.

On a call with a mill owner: “Your site takes a long time to open on a phone. *(what)* Buyers checking you from a factory floor will leave before they see your products. *(so what)* I can fix that in two weeks; shall I send a one-page plan? *(now what)*”

The middle part is where most people fail. They state facts and expect the client to work out why they should care.

**Train it:** one random question a day, three sentences, recorded. Stop after three.`, ex: 'Record or write three sentences about Z-Axis: one fact about their website, why it costs them, and what you will do next.', quiz: [{ q: '“Your page has no phone number.” Which part is this?', o: ['What', 'So what', 'Now what'], a: 0, why: 'It is a fact. The listener does not yet know why it matters.' }, { q: 'Which part is most often missing?', o: ['What', 'So what', 'Now what'], a: 1, why: 'Speakers assume the meaning is obvious.' }, { q: 'Best “now what” for a first call?', o: ['“Let me know what you think.”', '“Can I send a one-page plan by Thursday?”', '“We offer many services.”'], a: 1, why: 'It is specific, small and easy to accept.' }], src: [GSB] },
      { id: 'com3', title: 'Slow down and finish the sentence', goal: 'Speak at a pace people can follow, without fillers.', min: 12, body: `Fluency is not speed. It is not getting lost.

Three habits make the biggest difference:

- **Pause instead of filling.** When you would say “um” or “basically”, close your mouth for one second. It feels long to you and normal to them.
- **End every sentence.** Many speakers join ten thoughts with “and” or “so”. Say one thought. Stop. Say the next.
- **Drop your pitch at the end.** A sentence that rises sounds like a question. One that falls sounds decided.

Warm up before important calls: hum for 20 seconds, roll your lips, then read a paragraph aloud slowly.

Use the Speaking lab here to count your own fillers. Aim to halve them in a month, not to reach zero.`, ex: 'Record one minute in the Speaking lab about your last project. Then do it again with a full stop after every thought. Write what changed.', quiz: [{ q: 'You feel an “um” coming. Do what?', o: ['Say it quickly', 'Pause for a second', 'Speed up'], a: 1, why: 'Silence reads as thinking. Fillers read as doubt.' }, { q: 'A falling pitch at the end sounds…', o: ['Unsure', 'Decided', 'Angry'], a: 1, why: 'Rising pitch signals a question in English.' }, { q: 'A sensible first target is…', o: ['No fillers at all', 'Half as many in a month', 'Twice the speed'], a: 1, why: 'Chasing zero makes you stiff.' }], src: [TED, MIT] }] },
    { name: 'English foundations', lessons: [L('com4', 'Sentences that carry one idea', 'Write and speak in clean single-idea sentences.'), L('com5', 'Tenses you use in business', 'Use past, present perfect and future correctly with clients.'), L('com6', 'Mistakes Indian English speakers make most', 'Spot and fix your ten most common errors.')] },
    { name: 'Client communication', lessons: [L('com7', 'Running a discovery call', 'Leave a first call knowing the problem, budget, decision maker and date.', 18), L('com8', 'Handling “it is too expensive”', 'Respond to price objections without discounting.', 14), L('com9', 'Asking for overdue money', 'Write a firm, warm payment reminder that gets a date.', 10), L('com10', 'Proposals that get a yes', 'Write a one-page proposal with outcome, scope, price and date.', 16)] },
    { name: 'Persuasion and stage', lessons: [L('com11', 'Stories that sell', 'Tell a client story in 60 seconds.'), L('com12', 'Opening a talk', 'Start with a promise, not an introduction.'), L('com13', 'Difficult conversations', 'Say a hard thing without damage.'), L('com14', 'Ethical influence', 'Use persuasion principles honestly.')] }] },
  { id: 'biz', name: 'Business', why: 'Fewer projects, better terms, monthly money.', color: 'var(--violet)', modules: [
    { name: 'Get paid', lessons: [
      { id: 'biz1', title: 'Terms before talent', goal: 'Set payment stages so work never runs ahead of money.', min: 14, body: `You did ₹2 to 3 lakh of work and waited months. That was not a sales problem. The work had moved further than the payments.

**The rule:** money moves first, then work moves. Each stage unlocks the next.

- **Under ₹25,000:** half to start, half before launch.
- **₹25,000 to ₹1 lakh:** 50 to start, 30 when design is approved, 20 before launch.
- **Above ₹1 lakh:** 40, 30, 20, 10, tied to things the client can see.
- **Monthly work:** paid in advance, on the 1st.

The most important word is *before*. “20% after launch” means you are asking for money when you have nothing left to hold back.

Put four sentences in every agreement: what is included, what a change costs, when each payment is due, and that work pauses if a payment is more than seven days late.

**Say it plainly:** “We start when the advance lands, and the site goes live when the final payment does.” Good clients expect it.

This is a working method, not legal advice. Have a lawyer read your standard agreement once.`, ex: 'Open Projects. Add payment stages to one real project, then write the sentence you will use to tell the client.', quiz: [{ q: 'Which final payment is safest for you?', o: ['20% thirty days after launch', '20% before launch', '20% when they are happy'], a: 1, why: 'Before launch, both sides still need something.' }, { q: 'A ₹12,500 website. Which split?', o: ['Half to start, half before launch', 'Four stages of 25%', 'All at the end'], a: 0, why: 'Small jobs need simple terms.' }, { q: 'A payment is 10 days late mid-project. What now?', o: ['Keep working to stay friendly', 'Pause, politely, as agreed', 'Add a late fee without warning'], a: 1, why: 'Pausing is only easy if it was agreed at the start.' }], src: [HZ] },
      { id: 'biz2', title: 'An offer they can say yes to', goal: 'Describe your service as a result, not a list of tasks.', min: 14, body: `Hormozi’s value idea fits on one line. People value an offer more when the **result** is bigger and more **believable**, and when it takes less **time** and **effort**.

Compare two pitches to the mill in Karnataka.

- *“I will redesign your website for ₹15,000.”* A task. Easy to compare, easy to delay.
- *“In three weeks, buyers who search for you will see your products, prices on request, and a WhatsApp button. You send me photos once; I do the rest. ₹15,000.”* A result, a date, almost no effort for him.

Same work. Different value.

Improve believability with proof he can check: one similar site, one number, one name he can call.

**Watch out:** do not promise what you do not control, such as sales or rankings. Promise what you will deliver and by when.`, ex: 'Rewrite the RYVO ₹20,000 a month offer in three sentences: result, proof, what they must do.', quiz: [{ q: 'Which raises value without more work?', o: ['Adding ten more pages', 'Making the result clearer and the date firm', 'Lowering the price'], a: 1, why: 'Clarity and certainty cost you nothing.' }, { q: 'Which promise is safe?', o: ['“You will get 50 leads a month.”', '“Live in three weeks, or I refund the advance.”', '“Rank first on Google.”'], a: 1, why: 'You control delivery. You do not control buyers.' }, { q: 'The mill owner is busy. What lowers his effort?', o: ['A long form', '“Send me photos once on WhatsApp.”', 'Weekly meetings'], a: 1, why: 'Effort is a hidden price.' }], src: [HZ] },
      { id: 'biz3', title: 'Monthly money beats big projects', goal: 'Turn a finished project into a retainer.', min: 12, body: `₹52,000 a month from three clients is steadier than one ₹3 lakh project paid in June.

The best time to sell monthly work is the week you deliver something they like. Trust is highest and the next problem is visible.

**Three steps:**

- **Show the gap.** “The site is live. Nobody will see it unless something is posted each week.”
- **Name a small fixed scope.** 8 posts, 2 reels, 1 report. Not “social media management”.
- **Price it as a habit.** Paid on the 1st, three months minimum, stop any time after that.

Work out the hours first. If ₹10,000 a month takes 25 hours, you earn ₹400 an hour before costs. If it takes 10, it is ₹1,000. Same price, different business.

**Say no** to a monthly deal with no written limit. “Unlimited” is how agencies die.`, ex: 'Pick Kushal or ONARC. Write the monthly scope as three numbers and estimate the hours. What is your hourly rate?', quiz: [{ q: 'When do you pitch the retainer?', o: ['Before the first project', 'The week you deliver something they like', 'Six months later'], a: 1, why: 'Trust and need are both fresh.' }, { q: '₹20,000 a month taking 40 hours is…', o: ['₹500 an hour', '₹800 an hour', '₹2,000 an hour'], a: 0, why: '20,000 divided by 40.' }, { q: 'Which scope is safest?', o: ['“All your social media”', '“8 posts, 2 reels, 1 report”', '“As needed”'], a: 1, why: 'Countable work cannot quietly grow.' }], src: [HZ] }] },
    { name: 'Find clients', lessons: [L('biz4', 'Choosing who you sell to', 'Define one buyer you can win again and again.'), L('biz5', 'Outreach that gets replies', 'Write a first message about them, not you.', 14), L('biz6', 'The follow-up system', 'Follow up five times without being annoying.', 10), L('biz7', 'Content that brings leads', 'Turn client work into posts that attract buyers.')] },
    { name: 'Run it', lessons: [L('biz8', 'Handing off to DataCircles', 'Write a handoff a developer cannot misread.', 16), L('biz9', 'Choosing between projects', 'Rank work by cash, date and effort.'), L('biz10', 'Validating Avanya', 'Interview ten hotel owners before building.', 18), L('biz11', 'Pricing software', 'Pick setup, monthly and support prices.')] }] },
  { id: 'fin', name: 'Finance', why: 'Know what you have, what you are owed and what is left.', color: 'var(--green)', modules: [
    { name: 'Cash first', lessons: [
      { id: 'fin1', title: 'Revenue is not cash', goal: 'Tell apart what you earned, billed, collected and kept.', min: 12, body: `Four different numbers get called “income”. Mixing them is how a busy founder ends up broke.

- **Signed:** the client agreed. Z-Axis is ₹50,000.
- **Invoiced:** you asked for it.
- **Collected:** it reached your bank. Z-Axis is ₹25,000.
- **Profit:** collected or earned, minus what it cost to deliver.

You can only spend **collected** money, and some of that is already promised to costs and tax.

A month can look like this: signed ₹70,000, invoiced ₹45,000, collected ₹12,000, costs ₹9,000. On Instagram that is a ₹70,000 month. In the bank it is ₹3,000.

That gap has a name, *receivables*: money others are holding that belongs to you. Shrinking it is the fastest raise you can give yourself.`, ex: 'Open Revenue. Write your four numbers for December: signed, invoiced, collected, kept.', quiz: [{ q: 'A client signs for ₹30,000 and pays ₹10,000. You can spend…', o: ['₹30,000', 'Up to ₹10,000, less costs', '₹20,000'], a: 1, why: 'Only collected money is money.' }, { q: 'Receivables are…', o: ['Money you owe', 'Money owed to you', 'Your savings'], a: 1, why: 'Clients are holding it.' }, { q: 'Which is the fastest way to more cash this week?', o: ['Collect an overdue payment', 'Start a new logo', 'Post a reel'], a: 0, why: 'The work is already done.' }], src: [VF] },
      { id: 'fin2', title: 'Two pockets, one rule', goal: 'Keep the business and yourself apart, and set a salary.', min: 12, body: `You have a business account and a savings account. Money crosses between them in one way: a **salary** you decide in advance.

Without it, every rupee in the business looks like yours, and you cannot tell if the business works.

**Setting the first number.** Take confirmed monthly income, not hopes. Today that is ₹12,000. Subtract business costs. Pay yourself part of what is left on a fixed day, and leave the rest as a cushion.

It will feel small. That is the point: it shows you exactly what one more ₹20,000 client is worth.

**The cushion.** First target: one month of your personal expenses. Then one month of business costs. Only after that does the wishlist open.

If you must put personal money into the business, write it down as a loan to the business.`, ex: 'Decide three things and write them: your monthly salary, the day it is paid, and the cushion you will not touch.', quiz: [{ q: 'Your salary should be based on…', o: ['Deals you expect to close', 'Confirmed income after costs', 'What friends earn'], a: 1, why: 'Hopes do not clear.' }, { q: '₹20,000 arrives for a project. First?', o: ['Move it all to savings', 'Leave it in the business and pay the fixed salary on its day', 'Buy the monitor'], a: 1, why: 'The date and amount protect you from good months.' }, { q: 'What unlocks the wishlist?', o: ['A big signed deal', 'One month of expenses saved', 'A good week'], a: 1, why: 'Buffer first, then rewards.' }], src: [VP] },
      { id: 'fin3', title: 'GST and TDS in plain words', goal: 'Know what applies to you and what to ask your CA.', min: 14, body: `This is general education, checked in December 2026. Confirm your case with your CA; rules change every Budget.

**GST.** Service businesses generally must register once turnover passes ₹20 lakh in a financial year (₹10 lakh in some states). Design and marketing services are generally charged at 18%. GST you collect is not your income. Keep it aside.

**TDS.** A business client may hold back tax and pay it to the government in your name. For professional fees this is generally 10% once their payments to you pass ₹50,000 in the year; for technical services it is generally 2%.

Since 1 April 2026 these rules sit in **section 393 of the Income-tax Act, 2025**. Older articles call it section 194J.

**What it means for cash:** a ₹60,000 bill can arrive as ₹54,000. The missing ₹6,000 is not lost. It is tax credit; check that it appears in your tax account and claim it in your return.

**Ask your CA:** Am I required to register? Which category do my services fall in? What should my invoice show?`, ex: 'Write the three questions you will ask your CA. You are calling them this week anyway: ask, then pitch.', quiz: [{ q: 'GST you collect from a client is…', o: ['Extra profit', 'Money held for the government', 'A discount'], a: 1, why: 'Spend it and you owe it.' }, { q: 'A client pays ₹54,000 on a ₹60,000 invoice and mentions TDS. The rest is…', o: ['Lost', 'Tax paid in your name', 'A late fee'], a: 1, why: 'Verify the credit, then claim it.' }, { q: 'An old article cites section 194J. Today look at…', o: ['Section 393 of the 2025 Act', 'Section 80C', 'Nothing, it was removed'], a: 0, why: 'The Act was replaced from April 2026.' }], src: [{ t: 'GST portal', u: 'https://www.gst.gov.in', k: 'Official' }, { t: 'Income Tax Department', u: 'https://www.incometax.gov.in', k: 'Official' }] }] },
    { name: 'Read the numbers', lessons: [L('fin4', 'Assets, liabilities and what is left', 'Build your own balance sheet.', 14), L('fin5', 'Debit and credit without fear', 'Record five real transactions correctly.', 16), L('fin6', 'Reading a profit and loss', 'Explain where the profit went.'), L('fin7', 'The cash flow statement', 'See why profit and cash disagree.')] },
    { name: 'Decide with numbers', lessons: [L('fin8', 'Project profitability', 'Calculate the real margin on Z-Axis.', 14), L('fin9', 'What an employee really costs', 'Find the revenue needed before you hire.'), L('fin10', 'Break-even', 'Know the month’s number before it starts.'), L('fin11', 'Opportunity cost', 'Price the thing you said no to.'), L('fin12', 'Emergency fund and first investments', 'Know the order to do things in.')] }] },
  { id: 'psy', name: 'Psychology', why: 'Understand yourself first, then buyers.', color: 'var(--yellow)', modules: [
    { name: 'Your own mind', lessons: [
      { id: 'psy1', title: 'Why you put things off', goal: 'Name what you are avoiding and shrink the first step.', min: 12, body: `Procrastination is usually not laziness. Researchers describe it as managing a *feeling*: the task brings doubt or boredom, and avoiding it brings relief. The relief is the reward, so it repeats.

That explains your pattern. Sales can end in a no. Reorganising a board cannot.

**Three questions when you catch yourself:**

- What am I feeling about this? Name it in one word.
- What is the smallest version? Not “do sales”. “Open WhatsApp and type Kushal’s name.”
- What happens after two minutes? Usually you continue. If not, you still broke the pattern.

Being harsh with yourself tends to backfire. In experiments, people who treated a failure with kindness were more motivated to improve afterwards, not less.

If low mood or fog lasts for weeks, that is worth taking to a doctor. It is not a character flaw.`, ex: 'Name the task you have avoided longest. Write the feeling, then a first step that takes two minutes. Do it now.', quiz: [{ q: 'The reward for avoiding a task is…', o: ['More time', 'Relief from a feeling', 'Better ideas'], a: 1, why: 'That is why it repeats.' }, { q: 'Best first step for “do sales”?', o: ['Research the market', 'Open the chat and type a name', 'Design a new pitch deck'], a: 1, why: 'The other two are comfortable detours.' }, { q: 'After a bad day, research favours…', o: ['Punishing yourself', 'Being fair to yourself, then acting', 'Ignoring it'], a: 1, why: 'Self-compassion raised the motivation to improve.' }], src: [{ t: 'Breines and Chen (2012), self-compassion and motivation', u: 'https://pubmed.ncbi.nlm.nih.gov/22645164/', k: 'Peer-reviewed' }, PSY] },
      { id: 'psy2', title: 'If this, then that', goal: 'Turn a goal into an automatic trigger.', min: 10, body: `“I will do more outreach” is a wish. “**If** I finish my first coffee, **then** I send one message” is a plan.

Across 94 tests, plans in this form had a medium-to-large effect on reaching goals. They work because the decision is already made. When the cue arrives, you do not negotiate.

**Build yours:**

- **Cue:** something that already happens daily. Coffee, laptop opening, lunch.
- **Action:** one thing, small, visible.
- **Obstacle plan:** “If I feel like opening Instagram at night, then I put the phone on charge in the other room.”

Monitoring helps too. A review of 138 studies found that tracking progress improves the odds of reaching a goal, more so when it is written down. That is what this app is for.

Keep to two plans at a time. Ten triggers is a new to-do list.`, ex: 'Write two if-then plans: one for sales, one for nights.', quiz: [{ q: 'Which is a real if-then plan?', o: ['“I will be more disciplined.”', '“If I open my laptop, then I open the sales list first.”', '“I should sell more.”'], a: 1, why: 'It has a cue and one action.' }, { q: 'A good cue…', o: ['Already happens every day', 'Needs motivation', 'Changes weekly'], a: 0, why: 'You borrow the reliability of an old habit.' }, { q: 'How many at once?', o: ['Two', 'Ten', 'As many as goals'], a: 0, why: 'Focus is what makes them automatic.' }], src: [II, MON] }] },
    { name: 'How buyers decide', lessons: [
      { id: 'psy3', title: 'Price is a comparison', goal: 'Present prices so the client compares the right things.', min: 12, body: `Nobody knows what a website “should” cost. People judge a price against whatever is next to it. This is called **anchoring**: the first number shapes how the next one feels.

If the first thing a client hears is ₹15,000, everything is judged against that. If they first hear what a lost order costs them, ₹15,000 is judged against *that*.

**Use it honestly:**

- Talk about the problem’s cost before your price.
- Offer three options. Most people avoid extremes, so make the middle one the right one.
- Say the price once, then stop talking.

**Loss counts more.** People usually feel a loss more than an equal gain. “Buyers leave before the page loads” moves people more than “a faster site”. Only say it if it is true.

**Limits:** anchors work less well on experts who buy often. And a fake “original price” destroys trust, and may break advertising rules.`, ex: 'Write three options for the CA’s website and social media. Which do you want them to choose, and what makes it the easy choice?', quiz: [{ q: 'What should come before your price?', o: ['Your company history', 'The cost of the problem', 'A discount'], a: 1, why: 'It gives the price a fair comparison.' }, { q: 'After saying the price…', o: ['Explain it again', 'Offer 10% off', 'Stay quiet'], a: 2, why: 'Filling the silence is how you negotiate against yourself.' }, { q: 'Which is dishonest?', o: ['Three real options', 'A fake crossed-out price', 'Naming a true risk'], a: 1, why: 'It is a lie, whatever it is called.' }], src: [PSY] }, L('psy4', 'How trust is built', 'Use proof, consistency and small promises.'), L('psy5', 'Why people say yes', 'Apply Cialdini’s principles honestly.')] },
    { name: 'Attention, memory and mood', lessons: [L('psy6', 'Attention and the phone', 'Design a day with fewer pulls.'), L('psy7', 'Remembering what you learn', 'Use recall and spacing.'), L('psy8', 'How habits form', 'Know what the studies really show.'), L('psy9', 'Biases that cost founders money', 'Catch sunk cost and planning errors.', 14), L('psy10', 'Staying calm in conflict', 'Regulate before you reply.')] }] },
  { id: 'mat', name: 'Business maths', why: 'Five sums that run a company.', color: 'var(--red)', modules: [
    { name: 'The five sums', lessons: [
      { id: 'mat1', title: 'Percent, without panic', goal: 'Work out any percentage in your head.', min: 10, body: `Percent means “out of 100”. Everything comes from **10%**: move the decimal one place left.

₹25,000 → 10% is ₹2,500.

- **5%** is half of that: ₹1,250.
- **20%** is double: ₹5,000.
- **15%** is 10% plus 5%: ₹3,750.
- **1%** is two places left: ₹250. So 18% is 20% minus 2%: ₹5,000 − ₹500 = ₹4,500.

**Change** is different: how much it moved, divided by where it started. From ₹12,000 to ₹52,000 is a rise of ₹40,000. 40,000 ÷ 12,000 = 3.33, so 333%.

**A trap:** down 50% then up 50% does not bring you back. ₹100 → ₹50 → ₹75.`, ex: 'Without a calculator: 18% GST on ₹30,000, and 10% TDS on ₹60,000. Write how you did it.', quiz: [{ q: '15% of ₹20,000?', o: ['₹3,000', '₹2,500', '₹1,500'], a: 0, why: '10% is 2,000, 5% is 1,000.' }, { q: 'From ₹20,000 to ₹25,000 is a rise of…', o: ['20%', '25%', '5%'], a: 1, why: '5,000 divided by the starting 20,000.' }, { q: 'A price falls 20%, then rises 20%. It is now…', o: ['The same', 'Lower than the start', 'Higher'], a: 1, why: '100 → 80 → 96.' }], src: [{ t: 'Khan Academy, Arithmetic', u: 'https://www.khanacademy.org/math/arithmetic', k: 'University' }] },
      { id: 'mat2', title: 'Margin is not markup', goal: 'Price a project so the profit you expect is the profit you get.', min: 12, body: `DataCircles charges you ₹20,000 to build a site. You want “50%”. Fifty percent of what?

- **Markup** is on cost: ₹20,000 + 50% = ₹30,000. Profit ₹10,000.
- **Margin** is on price: profit ÷ price. Here 10,000 ÷ 30,000 = **33%**.

So a 50% markup is only a 33% margin. Agencies go broke confusing them.

**To hit a margin, divide:** price = cost ÷ (1 − margin).

For a 50% margin on ₹20,000: 20,000 ÷ 0.5 = **₹40,000**.

Include your own time as a cost. If you spend 20 hours and want ₹500 an hour, cost is not ₹20,000. It is ₹30,000, and the price becomes ₹60,000.

If the client will not pay that, change the scope, not the maths.`, ex: 'Take ONARC’s ₹12,500 website. Guess the build cost and your hours. What is the margin? Is it worth doing at that price?', quiz: [{ q: 'Cost ₹10,000, price ₹15,000. Margin?', o: ['50%', '33%', '67%'], a: 1, why: '5,000 ÷ 15,000.' }, { q: 'Cost ₹30,000 and you want a 40% margin. Price?', o: ['₹42,000', '₹50,000', '₹45,000'], a: 1, why: '30,000 ÷ 0.6.' }, { q: 'Your own hours are…', o: ['Free', 'A cost', 'Profit'], a: 1, why: 'Otherwise you are paying to work.' }], src: [HZ, VF] },
      { id: 'mat3', title: 'The funnel sum', goal: 'Work backwards from money to messages.', min: 12, body: `Sales feels random until you divide it.

Say you want **one** new ₹20,000 client. Work backwards with *your* rates; these are only examples.

- 1 client ← 4 proposals (25% say yes)
- 4 proposals ← 8 calls (half want one)
- 8 calls ← 80 messages (1 in 10 agrees)

So **80 messages**. At 5 a day, six days a week, that is under three weeks.

Two lessons hide here:

- Improving any single rate helps as much as sending more. Move replies from 10% to 20% and you need 40 messages.
- One message has a value. ₹20,000 a month for 6 months is ₹1,20,000. Divided by 80, each message is worth ₹1,500 on average, even the ones that get no reply.

After 50 real messages, replace my rates with yours. The Sales page counts them for you.`, ex: 'Using these rates, how many messages for two clients? Then write which rate you would fix first and how.', quiz: [{ q: '200 messages, 10% reply. Replies?', o: ['20', '10', '2'], a: 0, why: '10% of 200.' }, { q: 'You need 6 clients and close 1 in 4 proposals. Proposals?', o: ['10', '24', '6'], a: 1, why: '6 × 4.' }, { q: 'Doubling the reply rate means…', o: ['Half the messages for the same result', 'Twice the messages', 'No change'], a: 0, why: 'Every later step gets twice as many people.' }], src: [HZ] }] },
    { name: 'Growing up', lessons: [L('mat4', 'Growth that compounds', 'See what 10% a month does in a year.'), L('mat5', 'Averages that lie', 'Choose between mean and median.'), L('mat6', 'Customer cost and lifetime value', 'Know what you can spend to win a client.', 14), L('mat7', 'Simple equations', 'Solve for the number you need.'), L('mat8', 'Chance and expected value', 'Weigh a pipeline sensibly.', 14), L('mat9', 'Reading a chart', 'Spot a misleading axis.'), L('mat10', 'Forecasting three ways', 'Build a low, middle and high case.', 14)] }] },
];
TRACKS.splice(1, 0, SPEAKING);
export const ALL = TRACKS.flatMap((t) => t.modules.flatMap((m) => m.lessons.map((l) => ({ ...l, track: t, module: m.name }))));
/** Where to begin: money and selling first, then the rest. */
export const PATH = ['biz1', 'fin1', 'com1', 'psy1', 'mat1', 'biz2', 'com2', 'fin2', 'psy2', 'mat2', 'biz3', 'com3', 'mat3', 'psy3', 'fin3'];
export const WORDS: [string, string, string][] = [
  ['articulate', 'able to say exactly what you mean', 'She was articulate about why the design failed.'], ['concise', 'short and complete', 'Send a concise update: three lines.'], ['leverage', 'use one thing to get more from another', 'We can leverage the Capco work to win ONARC.'], ['scope', 'what is included, and what is not', 'A new page is outside the scope.'], ['deliverable', 'a finished thing you hand over', 'The first deliverable is the home page.'], ['contingent on', 'only if something else happens', 'Launch is contingent on the final payment.'], ['mutually beneficial', 'good for both sides', 'A three-month start is mutually beneficial.'], ['streamline', 'make simpler and faster', 'One WhatsApp group will streamline approvals.'], ['bottleneck', 'the slowest point that holds everything back', 'Approvals are the bottleneck.'], ['compelling', 'hard to ignore', 'One real number is more compelling than ten claims.'], ['nuance', 'a small but important difference', 'There is a nuance between margin and markup.'], ['candid', 'honest and direct', 'To be candid, the current logo is hurting you.'], ['reiterate', 'say again, for emphasis', 'Let me reiterate the deadline: Friday.'], ['align', 'agree and point the same way', 'Can we align on the budget first?'], ['tangible', 'real, something you can see', 'Clients want tangible progress each week.'], ['mitigate', 'reduce the harm of', 'An advance mitigates the risk of late payment.'], ['pragmatic', 'practical rather than perfect', 'The pragmatic choice is to launch five pages.'], ['incentive', 'a reason to act', 'Early payment needs an incentive.'], ['discrepancy', 'a difference between things that should match', 'There is a discrepancy between the invoice and the quote.'], ['prerequisite', 'something needed first', 'Brand approval is a prerequisite for the site.'], ['elaborate', 'explain in more detail', 'Could you elaborate on what “modern” means to you?'], ['feasible', 'possible with what you have', 'Two weeks is feasible if content is ready.'], ['redundant', 'not needed because it repeats', 'The second form is redundant.'], ['tentative', 'not yet certain', 'The launch date is tentative.'], ['consensus', 'general agreement', 'We need consensus before development starts.'], ['prioritise', 'decide what comes first', 'I am going to prioritise collections this week.'], ['outstanding', 'still unpaid; also excellent', 'There is ₹25,000 outstanding.'], ['liability', 'something you owe or are responsible for', 'A verbal promise can become a liability.'], ['plausible', 'reasonable enough to be true', 'That is a plausible reason, but check it.'], ['resilient', 'able to recover quickly', 'A retainer makes the business more resilient.']];
export interface Watch { t: string; by: string; u: string; cat: string; min: number; why: string; take: string; deep?: boolean }
export const WATCH: Watch[] = [
  { t: 'How to Speak', by: 'Patrick Winston, MIT', u: 'https://ocw.mit.edu/courses/res-tll-005-how-to-speak-january-iap-2018/', cat: 'Public speaking', min: 63, why: 'The most useful hour on speaking you will find for free.', take: 'Rewrite the opening of your next client call as a promise.', deep: true },
  { t: 'How to speak so that people want to listen', by: 'Julian Treasure, TED', u: 'https://www.ted.com/talks/julian_treasure_how_to_speak_so_that_people_want_to_listen', cat: 'Communication', min: 10, why: 'Voice, tone and a warm-up you can do before calls.', take: 'Do the warm-up once, then record one minute in the Speaking lab.' },
  { t: '$100M Offers, the free course', by: 'Alex Hormozi, Acquisition.com', u: 'https://acquisition.com/training', cat: 'Alex Hormozi', min: 45, why: 'You have five open pitches. This is about the pitch.', take: 'Rewrite one open offer before you close the tab.', deep: true },
  { t: 'How to Build Immense Inner Strength', by: 'David Goggins with Andrew Huberman', u: 'https://www.hubermanlab.com/episode/david-goggins-how-to-build-immense-inner-strength', cat: 'David Goggins', min: 60, why: 'On doing what you do not want to do. Listen on a run, not at the desk.', take: 'Name the task you avoid most and do ten minutes of it today.' },
  { t: 'Think Fast, Talk Smart', by: 'Matt Abrahams, Stanford GSB', u: 'https://www.gsb.stanford.edu/business-podcasts/think-fast-talk-smart', cat: 'Communication', min: 25, why: 'Short episodes on speaking under pressure.', take: 'Answer one question with what, so what, now what.' },
  { t: 'Introduction to Psychology', by: 'John Gabrieli, MIT', u: 'https://ocw.mit.edu/courses/9-00sc-introduction-to-psychology-fall-2011/', cat: 'Human psychology', min: 50, why: 'A real university course, one lecture at a time.', take: 'Write one idea from the lecture that explains a client.', deep: true },
  { t: '2016 letter to shareholders', by: 'Jeff Bezos', u: 'https://www.aboutamazon.com/news/company-news/2016-letter-to-shareholders', cat: 'Business strategy', min: 10, why: 'A short read on deciding fast.', take: 'Decide one thing you have been sitting on.' },
  { t: 'Meditations', by: 'Marcus Aurelius', u: 'https://www.gutenberg.org/ebooks/2680', cat: 'Ancient leaders', min: 20, why: 'An emperor talking himself into doing his job. Read Book 2 first.', take: 'Write your own morning note in three lines.' },
  { t: 'The Autobiography', by: 'Benjamin Franklin', u: 'https://www.gutenberg.org/ebooks/20203', cat: 'Ancient leaders', min: 25, why: 'How a broke young printer built a reputation on purpose.', take: 'Pick one virtue to track this week.' },
  { t: 'The Art of War', by: 'Sun Tzu, translated by Lionel Giles', u: 'https://www.gutenberg.org/ebooks/132', cat: 'Ancient leaders', min: 20, why: 'Short chapters on position and timing.', take: 'Write why you win and why you might lose one open deal.' },
  { t: 'Reading a P&L, balance sheet and cash flow', by: 'Karthik Rangappa, Varsity', u: 'https://zerodha.com/varsity/module/fundamental-analysis/', cat: 'Finance', min: 40, why: 'Chapters 4 to 8, in plain Indian English.', take: 'Write Asterisks.Inc’s profit and loss for December on one page.', deep: true },
  { t: 'Shareholder letters', by: 'Warren Buffett', u: 'https://www.berkshirehathaway.com/letters/letters.html', cat: 'Finance', min: 30, why: 'Clear writing about money and mistakes.', take: 'Note one sentence you wish you had written.', deep: true }];
export const TOPICS = ['Tell me about yourself and what your company does.', 'Why should a business pay for design?', 'Describe a mistake you made and what you changed.', 'Explain your last project to a ten-year-old.', 'A client says your price is too high. Reply.', 'What do you want people to say about you in five years?', 'Explain why a website needs regular work after launch.', 'Convince me to wake up early.', 'What is the hardest thing about running an agency at 21?', 'Pitch Avanya to a hotel owner in one minute.'];
const FILL = /\b(um+|uh+|er+m?|like|basically|actually|literally|you know|i mean|sort of|kind of|so yeah|right\?)\b/gi;
export function speech(text: string, sec: number) { const words = text.trim().split(/\s+/).filter(Boolean).length, fill = (text.match(FILL) ?? []).map((x) => x.toLowerCase()), by = new Map<string, number>(); fill.forEach((f) => by.set(f, (by.get(f) ?? 0) + 1)); const sent = text.split(/[.!?]+/).filter((s) => s.trim()).length || 1; return { words, wpm: sec > 5 ? Math.round((words / sec) * 60) : 0, fillers: fill.length, per100: words ? Math.round((fill.length / words) * 1000) / 10 : 0, top: [...by].sort((a, b) => b[1] - a[1]).slice(0, 3), long: Math.round(words / sent) }; }
/** Spaced repetition: a good answer roughly doubles the wait; a miss brings the card back tomorrow. */
export function nextCard(c: { gap?: number; ease?: number; reps?: number }, grade: 0 | 1 | 2) { const ease = Math.min(3, Math.max(1.3, (c.ease ?? 2.3) + [-0.25, 0, 0.12][grade])), gap = grade === 0 ? 1 : !(c.reps ?? 0) ? [1, 2, 4][grade] : Math.round((c.gap || 1) * (grade === 1 ? ease * 0.8 : ease)); return { ease, gap: Math.min(180, Math.max(1, gap)), reps: grade === 0 ? 0 : (c.reps ?? 0) + 1 }; }
export const lessonPrompt = (l: { title: string; goal: string; module: string; track: { name: string } }, level: string) => `Write one lesson for Pradhyumn, 21, who runs a small design agency in Hyderabad (websites, branding, social media; clients pay ₹10,000 to ₹50,000; Indian context). Track: ${l.track.name}. Module: ${l.module}. Lesson: "${l.title}". Objective: ${l.goal} His level: ${level}.
Use web search. Prefer peer-reviewed studies, university material, official sites and named practitioners' own published work. Paraphrase; never copy sentences. For anything on Indian tax or law, use official or current sources, give the date, and say to confirm with a CA. State where evidence is weak or disputed.
Return ONLY JSON, no code fence: {"body":"180 to 260 words of markdown: short paragraphs, **bold** key terms, at most one list, one worked example from an agency like his, one honest limit","ex":"one exercise he can finish in 10 minutes on his real business","quiz":[{"q":"","o":["","",""],"a":0,"why":""} x3],"src":[{"t":"author, title, year","u":"https://…","k":"Peer-reviewed|University|Practitioner|Official|Classic"} x2 to 4]}`;
export const watchPrompt = (cat: string, min: number, seen: string[], need: string) => `Find ONE excellent, free, currently available video, lecture or course page on "${cat}" that fits in about ${min} minutes, for a 21-year-old Indian agency founder whose current problem is: ${need}. Use web search and confirm that the page exists. Prefer universities, TED, official channels and first-person talks. No clickbait, no motivation compilations. Not any of these: ${seen.slice(-30).join('; ') || 'none'}. Return ONLY JSON: {"t":"title","by":"speaker, source","u":"https://…","cat":"${cat}","min":${min},"why":"one line on why it fits him","take":"one thing to do straight after"}`;
export function parseJson(text: string): any { const a = text.indexOf('{'), b = text.lastIndexOf('}'); if (a < 0 || b <= a) throw new Error('That did not come back in a usable form. Try again.'); try { return JSON.parse(text.slice(a, b + 1)); } catch { throw new Error('That did not come back in a usable form. Try again.'); } }
