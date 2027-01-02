# Database

Defined once in `schema/entities.ts`. `npm run db:sql` writes `db/schema.sql`.

- Money is stored as whole paise. Nothing is rounded until it is shown.
- Days are plain dates in India time.
- Records are hidden, not erased, so a delete can be undone.
- Postgres enforces links, allowed values, one open work session, and separate ledgers.
- Financial changes and deletions go to `audit_log`.

<!-- data: all -->
79 tables.

| Table | Holds | Fields |
| --- | --- | --- |
| companies | Company or area | 5 |
| clients | Client | 13 |
| projects | Project | 16 |
| stages | Payment stage | 7 |
| goals | Goal | 14 |
| milestones | Milestone | 4 |
| tasks | Task | 22 |
| subtasks | Subtask | 4 |
| task_dependencies | Dependency | 2 |
| postponements | Postponement | 5 |
| plan_blocks | Time block | 7 |
| events | Appointment | 8 |
| work_sessions | Work session | 10 |
| breaks | Break | 4 |
| habits | Habit | 7 |
| habit_logs | Habit check | 2 |
| workouts | Workout | 8 |
| workout_sets | Set | 5 |
| training_plans | Training plan | 4 |
| body_metrics | Body check | 6 |
| sleep_logs | Night | 6 |
| supplements | Vitamin or supplement | 8 |
| supplement_logs | Vitamin taken | 3 |
| water_logs | Water | 3 |
| meals | Meal | 12 |
| journal_entries | Journal entry | 16 |
| books | Book | 12 |
| reading_sessions | Reading session | 4 |
| book_notes | Book note | 4 |
| pillars | Content pillar | 2 |
| content_items | Content | 20 |
| reel_steps | Reel step | 5 |
| shots | Shot | 7 |
| trend_reels | Trending reel | 18 |
| watch_creators | Creator to watch | 4 |
| hooks | Hook | 5 |
| ig_stats | Instagram numbers | 10 |
| content_versions | Script version | 2 |
| content_metrics | Post results | 11 |
| boards | Board | 2 |
| board_objects | Board object | 12 |
| leads | Lead | 20 |
| sales_activities | Sales activity | 5 |
| accounts | Account | 5 |
| categories | Category | 5 |
| transactions | Transaction | 19 |
| budgets | Budget | 4 |
| invoices | Invoice | 9 |
| retainers | Retainer | 6 |
| payables | Upcoming payment | 9 |
| purchase_decisions | Purchase check | 14 |
| activities | Activity | 9 |
| ai_threads | Conversation | 1 |
| ai_messages | Message | 3 |
| memories | Stored fact | 4 |
| questions | Question without an answer | 4 |
| reviews | Review | 3 |
| reports | Saved report | 6 |
| balance_checks | Bank check | 4 |
| wishes | Wish | 12 |
| night_logs | Late night | 6 |
| learning | Lesson progress | 8 |
| lessons | Written lesson | 2 |
| cards | Flashcard | 8 |
| speaking | Recording | 5 |
| watched | Watch pick | 10 |
| mind_chats | Mindroom answer | 5 |
| commitments | Promise | 4 |
| dismissals | Dismissed alert | 2 |
| reminders | Reminder | 3 |
| documents | Document | 18 |
| messages | Message | 10 |
| dc_companies | DataCircles company | 11 |
| dc_contacts | DataCircles contact | 7 |
| dc_deals | DataCircles deal | 9 |
| dc_invoices | DataCircles invoice | 9 |
| dc_runs | DataCircles update | 7 |
| settings | Setting | 2 |
| audit_log | Audit entry | 6 |
<!-- /data -->
