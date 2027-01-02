/**
 * Single source of truth for the data model.
 * Drives: the Postgres migration (scripts/migrate.ts), request validation (schema/validate.ts),
 * the entry forms (ui/form.tsx) and the data dictionary in /docs.
 * Money is always stored as an integer number of paise. Dates are local calendar days (YYYY-MM-DD).
 */
export type FieldType =
  | 'text' | 'long' | 'rich' | 'int' | 'num' | 'money' | 'date' | 'time' | 'ts' | 'bool' | 'enum' | 'ref' | 'tags' | 'url' | 'file';

export interface Field {
  t: FieldType; label: string; req?: boolean; def?: unknown;
  opts?: readonly string[]; ref?: string; min?: number; max?: number; hint?: string; idx?: boolean;
}
export interface Entity { label: string; title: string; fields: Record<string, Field>; audit?: boolean }

type O = Partial<Omit<Field, 't' | 'label'>>;
const f = (t: FieldType) => (label: string, o: O = {}): Field => ({ t, label, ...o });
const text = f('text'), long = f('long'), rich = f('rich'), int = f('int'), num = f('num'), money = f('money'),
  date = f('date'), time = f('time'), ts = f('ts'), bool = f('bool'), tags = f('tags'), url = f('url'), file = f('file');
const en = (label: string, opts: readonly string[], o: O = {}): Field => ({ t: 'enum', label, opts, def: opts[0], ...o });
const ref = (label: string, to: string, o: O = {}): Field => ({ t: 'ref', label, ref: to, idx: true, ...o });

export const PRIORITY = ['P1', 'P2', 'P3', 'P4'] as const;
export const TASK_STATUS = ['todo', 'doing', 'blocked', 'deferred', 'done'] as const;
export const WORK_KIND = ['delivery', 'sales', 'creative', 'admin', 'learning', 'other'] as const;
export const LEAD_STAGES = ['New lead', 'Research', 'Contacted', 'Responded', 'Discovery call', 'Qualified', 'Proposal sent', 'Negotiation', 'Won', 'Lost'] as const;
export const CONTENT_STAGES = ['Idea', 'Research', 'Brainstorm', 'Outline', 'Script', 'Production', 'Editing', 'Review', 'Scheduled', 'Published'] as const;
export const REEL_STEPS = ['Write script', 'Record video', 'Record voice-over', 'Shoot B-roll', 'Edit reel', 'Editing done', 'Post reel'] as const;
export const HOOK_TYPES = ['Mistake', 'Contrarian', 'Story', 'Number', 'Question', 'How-to', 'Before and after', 'Challenge', 'Confession', 'Relatable truth', 'POV', 'Proof', 'Warning'] as const;
export const SALES_KINDS = ['Prospect researched', 'Outreach sent', 'Email sent', 'Follow-up', 'Call booked', 'Call held', 'Proposal sent'] as const;
export const GOAL_CATS = ['Business', 'Financial', 'Fitness', 'Health & discipline', 'Personal development', 'Reading', 'Content', 'Lifestyle', 'Skills'] as const;
export const GOAL_AUTO = ['by hand', 'followers', 'runs', 'training sessions', 'posts published', 'books finished', 'outreach sent', 'days planned', 'days journalled', 'clients won', 'net worth', 'monthly recurring revenue'] as const;
export const HORIZONS = ['Vision', 'Annual', 'Quarterly', 'Monthly', 'Weekly'] as const;
export const HABIT_SOURCES = ['manual', 'work', 'planning', 'journal', 'reading', 'workout', 'run', 'sales', 'content', 'expenses', 'vitamins', 'water', 'protein', 'sleep', 'learning'] as const;
export const WORKOUT_TYPES = ['Run', 'Push', 'Pull', 'Legs', 'Cardio', 'MMA', 'Strength', 'Arms', 'Abs and core', 'Conditioning', 'Mobility', 'Walk', 'Recovery'] as const;
export const BREAK_KIND = ['rest', 'walk', 'meal'] as const;
export const MUSCLES = ['chest', 'back', 'shoulders', 'arms', 'forearms', 'core', 'legs', 'neck'] as const;
export const STEPS = ['Brief', 'Sitemap', 'Design', 'Client approval', 'Handoff', 'Development', 'QA', 'Client review', 'Launch', 'Handed over'] as const;
export const HANDOFF = ['Project brief', 'Sitemap', 'Figma link', 'Page specifications', 'Responsive rules', 'Functional requirements', 'Assets', 'Design approved'] as const;
export const WISH_CAT = ['Safety', 'Work-enabling', 'Family', 'Everyday', 'Experience', 'Luxury'] as const;
export const CLIENT_STATUS = ['active', 'paused', 'past'] as const;
export const SLEEP_QUALITY = ['not rated', 'bad', 'okay', 'good', 'great'] as const;
export const REMINDER_KIND = ['where I want to be', 'why I started'] as const;
export const VERDICTS = ['Buy', 'Buy later', 'Find a cheaper option', 'Do not buy'] as const;

export const DOC_KINDS = ['Proposal', 'Contract', 'NDA', 'MoU', 'AMC'] as const;
export const DOC_STATUS = ['draft', 'sent', 'viewed', 'signed', 'cancelled'] as const;

export const ENTITIES: Record<string, Entity> = {
  companies: { label: 'Company or area', title: 'name', fields: {
    name: text('Name', { req: true }), kind: en('Kind', ['company', 'area']), color: text('Colour', { def: '#F26B1D' }),
    sort: int('Order', { def: 0 }), archived: bool('Archived', { def: false }) } },
  clients: { label: 'Client', title: 'name', fields: {
    name: text('Client', { req: true }), status: en('Status', CLIENT_STATUS, { idx: true }), service: text('What we do for them'), contact: text('Contact person'), phone: text('Phone'), email: text('Email'), company: text('Registered company name'), address: long('Address for documents'),
    color: text('Colour', { def: '#6F8DF0' }), since: date('Working with them since'), ended_on: date('Stopped on'), notes: long('Notes'), sort: int('Order', { def: 0 }) } },
  projects: { label: 'Project', title: 'name', fields: {
    name: text('Project name', { req: true }), client_id: ref('Client', 'clients'), company_id: ref('Company', 'companies'),
    status: en('Status', ['active', 'paused', 'done']), kind: en('Kind', ['website', 'branding', 'marketing', 'monthly', 'product', 'other']), value: money('Contract value'), received_before: money('Received before you started tracking', { def: 0 }),
    step: en('Where it stands', STEPS), builder: en('Who builds it', ['me', 'DataCircles', 'not decided'], { def: 'not decided' }), handoff: tags('Handoff ready'), figma: url('Figma link'), next: text('Next move'), sort: int('Order', { def: 0 }),
    start_date: date('Start'), due_date: date('Due'), notes: long('Notes') } },
  stages: { label: 'Payment stage', title: 'title', fields: { project_id: ref('Project', 'projects', { req: true }), title: text('Stage', { req: true }), amount: money('Amount', { req: true, min: 1 }), before: en('Must be paid before', STEPS), due_date: date('Due'), status: en('Status', ['planned', 'asked', 'received']), received_on: date('Received on') }, audit: true },
  goals: { label: 'Goal', title: 'title', fields: {
    title: text('Goal', { req: true }), description: long('Why it matters'), category: en('Category', GOAL_CATS),
    horizon: en('Horizon', HORIZONS, { def: 'Quarterly' }), parent_id: ref('Rolls up to', 'goals'),
    start_date: date('Start'), target_date: date('Target date'), target_value: num('Target number', { min: 0 }), current_value: num('Current number', { def: 0 }),
    unit: text('Unit', { hint: 'deals, kg, ₹, books' }), auto: en('Counts from', GOAL_AUTO, { hint: 'Linked goals add up from what you log' }), priority: en('Priority', PRIORITY, { def: 'P2' }), status: en('Status', ['active', 'achieved', 'paused', 'dropped']), notes: long('Notes') } },
  milestones: { label: 'Milestone', title: 'title', fields: {
    goal_id: ref('Goal', 'goals', { req: true }), title: text('Milestone', { req: true }), due_date: date('Due'), done_on: date('Done on') } },
  tasks: { label: 'Task', title: 'title', fields: {
    title: text('What needs doing', { req: true }), description: long('Details'),
    company_id: ref('Company or area', 'companies'), client_id: ref('Client', 'clients'), project_id: ref('Project', 'projects'), goal_id: ref('Goal', 'goals'),
    kind: en('Type of work', WORK_KIND), priority: en('Priority', PRIORITY, { def: 'P2', idx: true }), impact: int('Impact (0–3)', { min: 0, max: 3, def: 1, hint: '3 = moves the business or a major goal' }),
    status: en('Status', TASK_STATUS, { idx: true }), start_date: date('Start date'), due_date: date('Due', { idx: true }), original_due: date('Original due'),
    estimate_min: int('Estimate (minutes)', { min: 1, max: 6000, def: 30 }), postpone_count: int('Times postponed', { def: 0 }),
    blocked_reason: text('Blocked by'), recurrence: en('Repeats', ['none', 'daily', 'weekdays', 'weekly', 'monthly']),
    tags: tags('Tags'), notes: long('Notes'), attachment: file('Attachment'), completed_on: date('Completed on'), completed_at: ts('Completed at') }, audit: true },
  subtasks: { label: 'Subtask', title: 'title', fields: {
    task_id: ref('Task', 'tasks', { req: true }), title: text('Step', { req: true }), done: bool('Done', { def: false }), sort: int('Order', { def: 0 }) } },
  task_dependencies: { label: 'Dependency', title: 'id', fields: {
    task_id: ref('Task', 'tasks', { req: true }), depends_on_id: ref('Waits for', 'tasks', { req: true }) } },
  postponements: { label: 'Postponement', title: 'reason', fields: {
    task_id: ref('Task', 'tasks', { req: true }), from_date: date('From'), to_date: date('To'), reason: text('Reason'), date: date('Logged on', { req: true }) } },
  plan_blocks: { label: 'Time block', title: 'title', fields: {
    date: date('Date', { req: true, idx: true }), start: time('Start', { req: true }), minutes: int('Minutes', { req: true, min: 5, max: 960, def: 30 }),
    title: text('Block', { req: true }), kind: en('Kind', ['task', 'sales', 'fitness', 'growth', 'meeting', 'break', 'admin']), task_id: ref('Task', 'tasks'), done: bool('Done', { def: false }) } },
  events: { label: 'Appointment', title: 'title', fields: {
    title: text('Appointment', { req: true }), date: date('Date', { req: true, idx: true }), start: time('Start', { def: '11:00' }), minutes: int('Minutes', { def: 30, min: 5, max: 1440 }),
    kind: en('Kind', ['meeting', 'sales call', 'personal', 'event']), lead_id: ref('Lead', 'leads'), location: text('Place or link'), notes: long('Notes') } },
  work_sessions: { label: 'Work session', title: 'date', fields: {
    date: date('Date', { req: true, idx: true }), started_at: ts('Punched in', { req: true }), ended_at: ts('Punched out'),
    kind: en('Type of work', WORK_KIND), company_id: ref('Company', 'companies'), client_id: ref('Client', 'clients'), project_id: ref('Project', 'projects'), task_id: ref('Task', 'tasks'),
    notes: text('Notes'), manual: bool('Added by hand', { def: false }) }, audit: true },
  breaks: { label: 'Break', title: 'started_at', fields: { kind: en('Kind', BREAK_KIND),
    session_id: ref('Session', 'work_sessions', { req: true }), started_at: ts('Started', { req: true }), ended_at: ts('Ended') } },
  habits: { label: 'Habit', title: 'name', fields: {
    name: text('Habit', { req: true }), frequency: en('Frequency', ['daily', 'weekly']), target: int('Times per week', { def: 7, min: 1, max: 7 }),
    grace: int('Rest days allowed per week', { def: 1, min: 0, max: 6 }), source: en('Ticks itself from', HABIT_SOURCES, { hint: 'Linked habits complete from real records' }),
    active: bool('Active', { def: true }), sort: int('Order', { def: 0 }) } },
  habit_logs: { label: 'Habit check', title: 'date', fields: {
    habit_id: ref('Habit', 'habits', { req: true }), date: date('Date', { req: true, idx: true }) } },
  workouts: { label: 'Workout', title: 'type', fields: {
    date: date('Date', { req: true, idx: true }), type: en('Type', WORKOUT_TYPES),
    distance_km: num('Distance (km)', { min: 0, max: 200 }), minutes: int('Minutes', { req: true, min: 1, max: 600, def: 60 }), intensity: int('Intensity (1–10)', { min: 1, max: 10, def: 7 }),
    muscles: tags('Muscles worked', { hint: 'These light up on the figure' }), recovery: int('Recovery felt (1–5)', { min: 1, max: 5 }), notes: long('Notes') } },
  workout_sets: { label: 'Set', title: 'exercise', fields: {
    workout_id: ref('Workout', 'workouts', { req: true }), exercise: text('Exercise', { req: true }), sets: int('Sets', { min: 1, max: 50, def: 3 }), reps: int('Reps', { min: 1, max: 500, def: 10 }), weight: num('Weight (kg)', { min: 0, max: 1000 }) } },
  training_plans: { label: 'Training plan', title: 'name', fields: {
    name: text('Plan', { req: true }), weekday: en('Day', ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']), type: en('Type', WORKOUT_TYPES), details: long('Exercises and rounds') } },
  body_metrics: { label: 'Body check', title: 'date', fields: {
    date: date('Date', { req: true }), weight_kg: num('Weight (kg)', { req: true, min: 20, max: 300 }), height_cm: num('Height (cm)', { min: 80, max: 250 }), waist_cm: num('Waist (cm)', { min: 30, max: 250 }), photo: file('Photo'), notes: text('Notes') } },
  sleep_logs: { label: 'Night', title: 'date', fields: {
    date: date('Morning of', { req: true, idx: true }), bed_at: ts('Went to bed', { req: true }), woke_at: ts('Woke up'),
    quality: en('How it felt', SLEEP_QUALITY), wakeups: int('Times you woke up', { min: 0, max: 30 }), notes: text('Notes') } },
  supplements: { label: 'Vitamin or supplement', title: 'name', fields: {
    name: text('Name', { req: true, hint: 'Vitamin D3, omega-3, magnesium' }), dose: text('Dose on the label', { hint: 'Copy it from the bottle or your prescription' }), time: time('Take it at', { def: '09:00' }), with_food: en('How', ['with food', 'empty stomach', 'any time', 'before bed']),
    weekdays: en('Days', ['every day', 'training days', 'weekly on Sunday']), active: bool('Active', { def: true }), stock: int('Pills left', { min: 0, max: 10000 }), notes: text('Notes') } },
  supplement_logs: { label: 'Vitamin taken', title: 'date', fields: { supplement_id: ref('Vitamin', 'supplements', { req: true }), date: date('Date', { req: true, idx: true }), at: ts('Taken at') } },
  water_logs: { label: 'Water', title: 'date', fields: { date: date('Date', { req: true, idx: true }), at: ts('Time', { req: true }), ml: int('Millilitres', { req: true, min: 10, max: 3000, def: 250 }) } },
  meals: { label: 'Meal', title: 'what', fields: {
    what: text('What did you eat?', { req: true }), date: date('Date', { req: true, idx: true }), time: time('Time'), kind: en('Meal', ['Breakfast', 'Lunch', 'Dinner', 'Snack', 'Pre-workout', 'Post-workout']), source: en('From', ['home', 'ordered in', 'ate out']),
    protein_g: int('Protein (grams)', { min: 0, max: 300, hint: 'A rough number is fine' }), veg: bool('Had vegetables or fruit', { def: false }), photo: file('Photo'), notes: text('Notes'), foods: long('What the protein came from'), nutrients: long('Other nutrients (worked out)'), counted_by: en('Protein counted by', ['you', 'food list', 'claude'], { def: 'you' }) } },
  journal_entries: { label: 'Journal entry', title: 'title', fields: {
    title: text('Title'), date: date('Date', { req: true, idx: true }), written_at: ts('Written at'), mood: int('Mood (1–5)', { min: 1, max: 5 }), body: rich('Thoughts'),
    q_accomplished: long('What did I accomplish today?'), q_failed: long('What did I fail to complete?'), q_procrastinated: long('Why did I procrastinate?'),
    q_distraction: long('What was my biggest distraction?'), q_learned: long('What I learned'), q_grateful: long('What am I grateful for?'),
    q_improve: long('What should I improve tomorrow?'), q_tomorrow: long("What is tomorrow's most important task?"),
    tags: tags('Tags'), image: file('Image'), private: bool('Keep out of downloads', { def: false }) } },
  books: { label: 'Book', title: 'title', fields: {
    title: text('Title', { req: true }), author: text('Author'), category: text('Category'), status: en('Status', ['Want to read', 'Reading', 'Completed', 'On hold', 'Abandoned']),
    total_pages: int('Total pages', { min: 1, max: 20000 }), current_page: int('Current page', { def: 0, min: 0, max: 20000 }), start_date: date('Started'), target_date: date('Finish by'), finished_on: date('Finished on'),
    rating: int('Rating (1–5)', { min: 1, max: 5 }), takeaways: long('Key takeaways'), cover: file('Cover') } },
  reading_sessions: { label: 'Reading session', title: 'date', fields: {
    book_id: ref('Book', 'books', { req: true }), date: date('Date', { req: true, idx: true }), pages: int('Pages', { req: true, min: 1, max: 2000 }), minutes: int('Minutes', { min: 0, max: 1440 }) } },
  book_notes: { label: 'Book note', title: 'chapter', fields: {
    book_id: ref('Book', 'books', { req: true }), kind: en('Kind', ['Chapter note', 'Highlight', 'Key idea', 'Action', 'Reflection']), chapter: text('Chapter or page'), body: rich('Note') } },
  pillars: { label: 'Content pillar', title: 'name', fields: { name: text('Pillar', { req: true }), color: text('Colour', { def: '#F26B1D' }) } },
  content_items: { label: 'Content', title: 'title', fields: {
    title: text('Idea', { req: true }), pillar_id: ref('Pillar', 'pillars'), platform: en('Platform', ['Instagram', 'LinkedIn', 'YouTube Shorts', 'X', 'Other'], { idx: true }),
    format: en('Format', ['Reel', 'Carousel', 'Post', 'Short', 'Story', 'Article']), stage: en('Stage', CONTENT_STAGES, { idx: true }), priority: en('Priority', PRIORITY, { def: 'P2' }),
    brand: en('Posting as', ['Asterisks.Inc', 'Personal brand']), topic: text('Topic'), audience: text('Who it is for'), hook: long('Hook'), script: rich('Script'), cta: text('Call to action'), caption: long('Caption'), hashtags: text('Hashtags'),
    links: long('Reference links'), research: long('Research notes'), publish_on: date('Publish on', { idx: true }), publish_at: time('Publish time'), published_on: date('Published on'), post_url: url('Link to the post') } },
  reel_steps: { label: 'Reel step', title: 'step', fields: { content_id: ref('Reel', 'content_items', { req: true }), step: en('Step', REEL_STEPS), sort: int('Order', { def: 0 }), due_date: date('Do it by', { idx: true }), done_on: date('Done on') } },
  shots: { label: 'Shot', title: 'what', fields: { content_id: ref('Reel', 'content_items', { req: true }), kind: en('Kind', ['B-roll', 'Talking to camera', 'Voice-over', 'Screen recording', 'Cutaway']), what: text('What to capture', { req: true }), location: text('Where'), seconds: int('Seconds on screen', { min: 1, max: 600 }), done: bool('Captured', { def: false }), sort: int('Order', { def: 0 }) } },
  trend_reels: { label: 'Trending reel', title: 'topic', fields: { topic: text('What it is about', { req: true }), creator: text('Creator'), url: url('Link'), niche: text('Niche'), hook: long('Hook'), why: long('Why it works'), angle: long('Your angle'), format: text('Format'), views: int('Views', { min: 0 }), likes: int('Likes', { min: 0 }), comments: int('Comments', { min: 0 }), creator_followers: int('Creator followers', { min: 0 }), outlier: num('Times their usual views', { min: 0 }), posted_on: date('Posted on'), found_on: date('Found on', { req: true, idx: true }), evidence: en('Numbers come from', ['not stated', 'the source page', 'a connected tool', 'typed by you']), source_url: url('Where it was found'), status: en('Status', ['new', 'saved', 'used', 'hidden']) } },
  watch_creators: { label: 'Creator to watch', title: 'handle', fields: { handle: text('Instagram handle', { req: true }), niche: text('Niche'), followers: int('Followers', { min: 0 }), why: text('Why watch them') } },
  hooks: { label: 'Hook', title: 'text', fields: { text: long('Hook', { req: true }), kind: en('Type', HOOK_TYPES), niche: text('Niche'), content_id: ref('Used in', 'content_items'), saved: bool('Favourite', { def: false }) } },
  ig_stats: { label: 'Instagram numbers', title: 'date', fields: { date: date('Date', { req: true, idx: true }), handle: text('Account', { req: true }), followers: int('Followers', { req: true, min: 0 }), following: int('Following', { min: 0 }), posts: int('Posts', { min: 0 }), reach: int('Accounts reached (last 7 days)', { min: 0 }), views: int('Views (last 7 days)', { min: 0 }), profile_visits: int('Profile visits (last 7 days)', { min: 0 }), interactions: int('Interactions (last 7 days)', { min: 0 }), source: en('From', ['typed by you', 'Instagram', 'a connected tool']) } },
  content_versions: { label: 'Script version', title: 'created_at', fields: { content_id: ref('Content', 'content_items', { req: true }), script: rich('Script') } },
  content_metrics: { label: 'Post results', title: 'date', fields: {
    content_id: ref('Content', 'content_items', { req: true }), date: date('Checked on', { req: true }), views: int('Views', { min: 0, def: 0 }), impressions: int('Impressions', { min: 0, def: 0 }), likes: int('Likes', { min: 0, def: 0 }),
    comments: int('Comments', { min: 0, def: 0 }), shares: int('Shares', { min: 0, def: 0 }), saves: int('Saves', { min: 0, def: 0 }), reach: int('Accounts reached', { min: 0 }), follows: int('New followers from it', { min: 0 }), watch_s: num('Average watch time (seconds)', { min: 0 }) } },
  boards: { label: 'Board', title: 'name', fields: { name: text('Board name', { req: true }), content_id: ref('Content', 'content_items') } },
  board_objects: { label: 'Board object', title: 'text', fields: {
    board_id: ref('Board', 'boards', { req: true }), kind: en('Kind', ['note', 'text', 'rect', 'ellipse', 'frame', 'image', 'link']), x: num('X', { def: 0 }), y: num('Y', { def: 0 }), w: num('Width', { def: 180 }), h: num('Height', { def: 140 }),
    text: long('Text'), color: text('Colour'), z: int('Layer', { def: 0 }), image: file('Image'), from_id: ref('From', 'board_objects'), to_id: ref('To', 'board_objects') } },
  leads: { label: 'Lead', title: 'name', fields: {
    name: text('Prospect', { req: true }), company: text('Company'), contact: text('Contact person'), email: text('Email'), phone: text('Phone'), website: url('Website'), industry: text('Industry'),
    source: en('Source', ['Outbound', 'Referral', 'Inbound', 'LinkedIn', 'Instagram', 'Event', 'Other']), value: money('One-time value'), monthly: money('Monthly value'), unverified: bool('Figure not confirmed', { def: false }), client_id: ref('Existing client', 'clients'), probability: int('Chance of closing (%)', { min: 0, max: 100, def: 10 }), stage: en('Stage', LEAD_STAGES, { idx: true }),
    last_touch: date('Last contact'), next_follow_up: date('Next follow-up', { idx: true }), proposal_status: en('Proposal', ['none', 'drafting', 'sent', 'accepted', 'declined']), won_on: date('Won on'), dc_id: text('DataCircles id'), notes: long('Notes') } },
  sales_activities: { label: 'Sales activity', title: 'kind', fields: {
    date: date('Date', { req: true, idx: true }), kind: en('Activity', SALES_KINDS), qty: int('How many', { req: true, min: 1, max: 1000, def: 1 }), lead_id: ref('Lead', 'leads'), notes: text('Notes') } },
  accounts: { label: 'Account', title: 'name', fields: {
    name: text('Account', { req: true }), ledger: en('Belongs to', ['personal', 'business']), kind: en('Kind', ['bank', 'cash', 'savings', 'investment', 'credit card', 'loan']), opening_balance: money('Balance on opening date', { def: 0, hint: 'Use a minus for money you owe' }), opening_date: date('Opening date', { req: true }) }, audit: true },
  categories: { label: 'Category', title: 'name', fields: {
    name: text('Category', { req: true }), ledger: en('Belongs to', ['personal', 'business']), flow: en('Used for', ['expense', 'income']), discretionary: bool('Optional spending', { def: false }), sort: int('Order', { def: 0 }) } },
  transactions: { label: 'Transaction', title: 'description', fields: {
    ledger: en('Ledger', ['personal', 'business'], { idx: true }), type: en('Type', ['expense', 'income', 'transfer'], { idx: true }), amount: money('Amount', { req: true, min: 1 }), currency: text('Currency', { def: 'INR' }),
    date: date('Date', { req: true, idx: true }), time: time('Time'), description: text('What for'), merchant: text('Merchant'), category_id: ref('Category', 'categories'),
    account_id: ref('Account', 'accounts'), to_account_id: ref('To account', 'accounts'), method: en('Paid with', ['UPI', 'Card', 'Cash', 'Bank transfer', 'Other']),
    project_id: ref('Project', 'projects'), invoice_id: ref('Invoice paid', 'invoices'), purpose: en('Why', ['needed', 'planned treat', 'impulse'], { hint: 'Be honest — this is how the pattern shows up' }),
    reconciled: bool('Matched with statement', { def: false }), fixed: bool('Fixed monthly cost', { def: false, hint: 'Left out of your daily limit' }), receipt: file('Receipt'), notes: long('Notes') }, audit: true },
  budgets: { label: 'Budget', title: 'id', fields: {
    ledger: en('Ledger', ['personal', 'business']), category_id: ref('Category', 'categories', { hint: 'Leave empty for the overall limit' }), period: en('Every', ['month', 'week', 'day']), amount: money('Limit', { req: true, min: 1 }) }, audit: true },
  invoices: { label: 'Invoice', title: 'client', fields: {
    client: text('Client', { req: true }), number: text('Invoice number'), project_id: ref('Project', 'projects'), kind: en('Kind', ['project', 'retainer']), amount: money('Amount', { req: true, min: 1 }), issue_date: date('Issued', { req: true, idx: true }), due_date: date('Due'),
    status: en('Status', ['draft', 'issued', 'cancelled'], { def: 'issued' }), notes: long('Notes') }, audit: true },
  retainers: { label: 'Retainer', title: 'client', fields: {
    client: text('Client', { req: true }), service: text('What they pay for'), amount: money('Per month', { req: true, min: 1 }), start_date: date('Started', { req: true }), end_date: date('Ended', { hint: 'Leave empty while it is running' }), notes: long('Notes') }, audit: true },
  payables: { label: 'Upcoming payment', title: 'name', fields: {
    name: text('What', { req: true }), ledger: en('Ledger', ['personal', 'business']), amount: money('Amount', { req: true, min: 1 }), due_date: date('Next due', { req: true, idx: true }), repeats: en('Repeats', ['none', 'monthly', 'yearly'], { def: 'monthly' }), category_id: ref('Category', 'categories'), is_subscription: bool('Subscription', { def: false }), paid_on: date('Last paid'), day: int('Day of the month', { min: 1, max: 31, hint: 'Keeps the 31st on the last day of short months' }) }, audit: true },
  purchase_decisions: { label: 'Purchase check', title: 'item', fields: {
    item: text('What do you want to buy?', { req: true }), amount: money('Price', { req: true, min: 1 }), ledger: en('For', ['personal', 'business']), reason: long('Why do you want it?'),
    necessary: bool('I genuinely need it', { def: false }), urgent: bool('It cannot wait', { def: false }), owns_similar: bool('I already own something similar', { def: false }), earns: bool('It will help me earn or save money', { def: false }), date: date('Asked on', { req: true }),
    classification: en('Type', ['Essential', 'Productive investment', 'Business investment', 'Useful but optional', 'Unnecessary', 'Impulsive purchase']), verdict: en('Verdict', VERDICTS), rationale: long('Reasoning'), cooling_until: date('Wait until'), outcome: en('What happened', ['open', 'bought', 'skipped']) }, audit: true },
  activities: { label: 'Activity', title: 'title', fields: {
    title: text('What', { req: true }), kind: en('Kind', ['Place to visit', 'Activity to try', 'Event', 'Travel', 'Skill', 'Thing to buy', 'With friends', 'Milestone']), status: en('Status', ['wishlist', 'scheduled', 'done', 'dropped']), priority: en('Priority', PRIORITY, { def: 'P3' }),
    cost: money('Estimated cost'), date: date('Date'), location: text('Where'), goal_id: ref('Goal', 'goals'), notes: long('Notes') } },
  ai_threads: { label: 'Conversation', title: 'title', fields: { title: text('Title', { req: true }) } },
  ai_messages: { label: 'Message', title: 'role', fields: { thread_id: ref('Conversation', 'ai_threads', { req: true }), role: en('Role', ['user', 'assistant']), content: long('Content', { req: true }) } },
  memories: { label: 'Stored fact', title: 'question', fields: { question: text('Question or topic', { req: true }), answer: long('Answer', { req: true }), words: text('Other words for it', { hint: 'Optional. Different words you might use when you ask' }), topic: en('Topic', ['Business', 'Clients', 'Sales', 'Brand and design', 'Money', 'Me', 'Health', 'Learning', 'Other'], { def: 'Other' }) } },
  questions: { label: 'Question without an answer', title: 'question', fields: { question: text('Question', { req: true }), times: int('Times asked', { def: 1, min: 1 }), last_on: date('Last asked', { req: true }), status: en('Status', ['open', 'answered', 'ignored'], { idx: true }) } },
  reviews: { label: 'Review', title: 'kind', fields: { kind: en('Kind', ['daily', 'weekly', 'monthly', 'journal', 'finance']), date: date('Date', { req: true }), body: long('Review') } },
  reports: { label: 'Saved report', title: 'month', fields: { month: text('Month', { req: true, idx: true }), score: num('Promises kept (%)'), answer: text('Verdict'), days: int('Days of records'), figures: long('Figures'), body: long('Report') } },
  balance_checks: { label: 'Bank check', title: 'date', fields: { account_id: ref('Account', 'accounts', { req: true }), date: date('Date', { req: true, idx: true }), amount: money('Balance the bank shows', { req: true }), gap: money('Difference found') }, audit: true },
  wishes: { label: 'Wish', title: 'title', fields: { title: text('What', { req: true }), category: en('Kind', WISH_CAT, { def: 'Everyday' }), low: money('From', { min: 0 }), high: money('To', { min: 0 }), saved: money('Saved so far', { def: 0, min: 0 }), paid: money('What you paid', { min: 0 }), want_by: date('Want it by'), status: en('Status', ['wanted', 'bought', 'dropped']), bought_on: date('Bought on'), link: url('Link'), notes: long('Notes'), sort: int('Order', { def: 0 }) }, audit: true },
  night_logs: { label: 'Late night', title: 'date', fields: { date: date('Night of', { req: true, idx: true }), first_at: ts('First seen', { req: true }), last_at: ts('Last seen'), passes: int('Times unlocked', { def: 0 }), until: ts('Unlocked until'), reason: text('Reason') } },
  learning: { label: 'Lesson progress', title: 'lesson', fields: { lesson: text('Lesson', { req: true, idx: true }), score: int('Quiz score', { min: 0, max: 100 }), answer: long('Exercise'), note: long('Notes'), starred: bool('Saved', { def: false }), minutes: int('Minutes', { min: 0, def: 0 }), done_on: date('Finished on', { idx: true }), review_on: date('Review on') } },
  lessons: { label: 'Written lesson', title: 'lesson', fields: { lesson: text('Lesson', { req: true, idx: true }), content: long('Content', { req: true }) } },
  cards: { label: 'Flashcard', title: 'front', fields: { front: text('Word or question', { req: true }), back: long('Meaning', { req: true }), example: long('Example'), due: date('Next review', { req: true, idx: true }), gap: int('Days between', { def: 0 }), ease: num('Ease', { def: 2.3 }), reps: int('Times right', { def: 0 }), seen_on: date('Last seen') } },
  speaking: { label: 'Recording', title: 'topic', fields: { date: date('Date', { req: true, idx: true }), topic: text('Topic'), transcript: long('What you said', { req: true }), seconds: int('Seconds', { def: 0 }), feedback: long('Feedback') } },
  watched: { label: 'Watch pick', title: 'title', fields: { title: text('Title', { req: true }), by: text('By'), url: url('Link'), category: text('Category'), minutes: int('Minutes'), why: text('Why'), take: text('Do this after'), date: date('Date', { req: true }), status: en('Status', ['picked', 'done', 'skipped']), learned: long('What I learned') } },
  mind_chats: { label: 'Mindroom answer', title: 'question', fields: { question: text('Question', { req: true }), minds: text('Perspectives'), answer: long('Answer', { req: true }), starred: bool('Saved', { def: false }), date: date('Date', { req: true }) } },
  commitments: { label: 'Promise', title: 'title', fields: { month: text('For the month', { req: true, idx: true }), key: text('Checks', { req: true }), title: text('What you will fix', { req: true }), plan: text('How') } },
  dismissals: { label: 'Dismissed alert', title: 'key', fields: { key: text('Alert', { req: true }), until: date('Until', { req: true }) } },
  reminders: { label: 'Reminder', title: 'text', fields: {
    text: text('Say it to yourself', { req: true }), kind: en('About', REMINDER_KIND), active: bool('Show it', { def: true }) } },
  documents: { label: 'Document', title: 'client_name', fields: {
    kind: en('Document', DOC_KINDS, { idx: true }), status: en('Status', DOC_STATUS, { idx: true }), client_id: ref('Client', 'clients'), lead_id: ref('Lead', 'leads'), project_id: ref('Project', 'projects'), client_name: text('Client name'), client_company: text('Company'), client_email: text('Email'), client_phone: text('Phone'), client_address: long('Address'),
    date: date('Date', { req: true }), valid_until: date('Open until'), data: long('Details'), sent_at: ts('Sent'), viewed_at: ts('Opened'), signed_at: ts('Signed'), signer_name: text('Signed by'), emailed_at: ts('Signed copy emailed') }, audit: true },
  messages: { label: 'Message', title: 'subject', fields: {
    client_id: ref('Client', 'clients'), lead_id: ref('Lead', 'leads'), project_id: ref('Project', 'projects'), scenario: text('Kind'), channel: en('Sent by', ['email', 'whatsapp', 'call', 'other']), status: en('Status', ['opened', 'sent', 'failed']), to_addr: text('To'), subject: text('Subject'), body: long('Message'), files: text('Attachments') } },
  /* A read-only copy of DataCircles, refreshed every day. Kept apart so its deals never mix into your own revenue figures. */
  dc_companies: { label: 'DataCircles company', title: 'name', fields: { ext_id: text('DataCircles id', { req: true, idx: true }), name: text('Company', { req: true }), industry: text('Industry'), email: text('Email'), phone: text('Phone'), website: text('Website'), address: long('Address'), gstin: text('GSTIN'), paperwork: text('Document signed'), ext_created: ts('Created there'), detail_on: date('Details read on') } },
  dc_contacts: { label: 'DataCircles contact', title: 'name', fields: { ext_id: text('DataCircles id', { req: true, idx: true }), name: text('Name', { req: true }), email: text('Email'), phone: text('Phone'), company: text('Company'), stage: text('Stage'), ext_created: ts('Created there') } },
  dc_deals: { label: 'DataCircles deal', title: 'title', fields: { ext_id: text('DataCircles id', { req: true, idx: true }), title: text('Deal', { req: true }), amount: money('Amount'), status: text('Status'), was: text('Status before'), changed_on: date('Status changed on'), company: text('Company'), contact: text('Contact'), ext_created: ts('Created there') } },
  dc_invoices: { label: 'DataCircles invoice', title: 'number', fields: { ext_id: text('DataCircles id', { req: true, idx: true }), number: text('Invoice number'), company: text('Company'), deal: text('Deal'), amount: money('Amount'), paid: money('Paid'), status: text('Status'), issue_date: date('Issued'), due_date: date('Due') } },
  dc_runs: { label: 'DataCircles update', title: 'note', fields: { ok: bool('Worked', { def: false }), by: text('Started by'), companies: int('Companies'), contacts: int('Contacts'), deals: int('Deals'), invoices: int('Invoices'), note: long('What happened') } },
  settings: { label: 'Setting', title: 'key', fields: { key: text('Key', { req: true }), value: long('Value') } },
  audit_log: { label: 'Audit entry', title: 'action', fields: {
    actor: en('By', ['you', 'claude', 'system']), action: en('Action', ['create', 'update', 'delete', 'restore', 'import']), tbl: text('Table', { req: true }), row_id: text('Record'), before: long('Before'), after: long('After') } },
};

export type TableName = keyof typeof ENTITIES & string;
export const TABLES = Object.keys(ENTITIES);
/** Written only by the daily update, never by a form or an import. */
export const MIRROR = ['dc_companies', 'dc_contacts', 'dc_deals', 'dc_invoices', 'dc_runs'];
export interface Row { id: string; created_at?: string; updated_at?: string; deleted_at?: string | null; [k: string]: any }
export type Data = Record<string, Row[]>;
export const emptyData = (): Data => Object.fromEntries(TABLES.map((t) => [t, []]));
