# Content studio

## Job

Three posts a week for pradhyum.dhondi, without planning becoming the work.

## Behaviour

- Trends: reels from the last 15 days with views, how far above normal, hook, format and his own angle.
- Pipeline: idea, research, brainstorm, outline, script, production, editing, review, scheduled, published.
- Reel workflow of seven steps, shot list, hook library with real results.
- Boards for free thinking with notes, arrows and images.
- Instagram numbers: typed in, or read from public data by vidIQ.

## Rules

Nothing is ever posted by the app. A hook is never called certain. Numbers keep their source.

## Data

<!-- data: content_items, trend_reels, ig_stats -->
**content_items** (Content)

| Field | Kind | Required |
| --- | --- | --- |
| title | text | yes |
| pillar_id | link to pillars |  |
| platform | choice: Instagram, LinkedIn, YouTube Shorts, X, Other |  |
| format | choice: Reel, Carousel, Post, Short, Story, Article |  |
| stage | choice: Idea, Research, Brainstorm, Outline, Script, Production, Editing, Review, Scheduled, Published |  |
| priority | choice: P1, P2, P3, P4 |  |
| brand | choice: Asterisks.Inc, Personal brand |  |
| topic | text |  |
| audience | text |  |
| hook | long text |  |
| script | formatted text |  |
| cta | text |  |
| caption | long text |  |
| hashtags | text |  |
| links | long text |  |
| research | long text |  |
| publish_on | day (India time) |  |
| publish_at | time |  |
| published_on | day (India time) |  |
| post_url | link |  |

**trend_reels** (Trending reel)

| Field | Kind | Required |
| --- | --- | --- |
| topic | text | yes |
| creator | text |  |
| url | link |  |
| niche | text |  |
| hook | long text |  |
| why | long text |  |
| angle | long text |  |
| format | text |  |
| views | whole number |  |
| likes | whole number |  |
| comments | whole number |  |
| creator_followers | whole number |  |
| outlier | number |  |
| posted_on | day (India time) |  |
| found_on | day (India time) | yes |
| evidence | choice: not stated, the source page, a connected tool, typed by you |  |
| source_url | link |  |
| status | choice: new, saved, used, hidden |  |

**ig_stats** (Instagram numbers)

| Field | Kind | Required |
| --- | --- | --- |
| date | day (India time) | yes |
| handle | text | yes |
| followers | whole number | yes |
| following | whole number |  |
| posts | whole number |  |
| reach | whole number |  |
| views | whole number |  |
| profile_visits | whole number |  |
| interactions | whole number |  |
| source | choice: typed by you, Instagram, a connected tool |  |
<!-- /data -->
