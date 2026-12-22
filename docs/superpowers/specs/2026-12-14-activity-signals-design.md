# Discord Rewind — activity signals and "What Discord knows"

Extends `2026-12-09-discord-rewind-design.md`. Everything there still holds (local-only, worker analysis, truthful stats, visual system, card formats) unless this document changes it. The UI is English.

## Intent

The first version only reads the profile, the avatar and the user's own messages. The Discord Data Package holds much more: an activity event stream with voice joins and leaves, app sessions, reactions and dozens of counters, the server list and account data such as payments and age signals. The owner wants the recap to use all of it and to feel complete, without giving up the rule that every number is reproducible from the package.

Two audiences inside one product:

- **The recap**: fun, shareable, built on numbers that tell the story of the year.
- **"What Discord knows"**: an honest, private section after the recap that shows what the package reveals about the account. It is never shareable.

## Goals

- Read packages whose top folders are named in the account's language (`Mensajes/`, `Cuenta/`, `Servidores/`…). The current parser only finds `messages/` and `account/` and fails on those packages; this is a bug fix, not a feature.
- Stream the activity event file (hundreds of MB) in the worker without loading it whole, with progress and cancel.
- Add the statistics listed below, per selected year, only where their source exists in the package.
- Add recap scenes, archetypes, achievements and one card template for the new data.
- Add the private "What Discord knows" section.
- Fix the deferred findings M1 (flag and keycap emoji not counted), M2 (partial-package warnings not shown) and M6 (UTF-8 BOM breaks JSON parsing).
- Extend the demo so every new scene and the private section can be seen without a real package.

## Non-goals

- Game playtime. Its format in current packages is unverified; it stays out until a real package shows it.
- Received messages, reactions others gave, friends' activity, comparisons with other users, sentiment analysis.
- Showing message contents anywhere. Words, mentions and links are counted; contents are never displayed, stored or exported.
- Persistence. Reload still clears everything.

## Anti-goals

- Any sensitive value (spend, age signals, ad traits, login or crash counts, IPs, email, phone) reachable from Card Studio, a PNG, the ZIP export or the shareable DOM.
- Estimates presented as facts. If the analytics stream is missing, voice, app and reaction stats are absent, never zero and never guessed.
- A recap that drags. New scenes appear only when they have data, and each one must carry a single clear story.

## Source data (from Discord's documentation and the MIT-licensed dumpus processor, verified there on real exports)

### Locating entries by path shape

Folder names are localized, so entries are found by shape, case-insensitively, with an optional single wrapping folder:

| Entry | Shape |
| --- | --- |
| Profile | `<top>/user.json` at depth 1 |
| Avatar | `avatar.(png|jpg|jpeg|gif|webp)` in the same folder as `user.json` |
| Payments | `<user folder>/user_data_exports/discord_billing/payments.json`, else `user.json` → `payments` |
| Channel | `/c?<16–32 digits>/channel.json` |
| Transcript | `/c?<16–32 digits>/messages.(json|csv)` |
| Messages index | `index.json` in the parent folder of the channel folders |
| Guild | `/<16–32 digits>/guild.json` |
| Servers index | `index.json` in the parent folder of the guild folders (id → name) |
| Activity stream | shards named `events-<year>-<5 digits>-of-<5 digits>.json`; the stream is the shard's parent folder: `analytics` preferred, else `reporting` |

All shards of the chosen stream are read. Shards in any other folder (`modeling`, `tns`) are ignored. dumpus matches `analytics` and `reporting` literally on localized real packages, so those subfolder names are treated as not localized (builder's call); if shards exist but neither folder name matches, the app reads none and adds a warning naming the folders it saw.

**Unknown versus zero.** `reporting` never carries some event types (for example `message_edited`), and the full list is not documented. Rule: an event type that occurs **nowhere in the stream, in any year**, is **unknown** and its stat is hidden or labelled unknown. A type seen at least once in the package counts as 0 in years where it does not occur. This works the same for `analytics` and `reporting` and needs no per-type list (builder's call).

Age signals (`age_assurance.estimated_age_group`, `age_assurance.inferred_age_group`, `predicted_age`), relationships (type 1 friend, type 2 blocked) and `connections` are fields of `user.json`, as Discord's documentation of the Account folder lists them. Payments may also appear in `user.json` → `payments` (`status`, `amount` in minor units, `currency`, `created_at`, `description`).

### Activity stream

Newline-delimited JSON, one event per line. Fields used: `event_type`, `timestamp` (ISO UTC, sometimes wrapped in an extra pair of quotes), `guild_id`, `channel_id`, `emoji_name`, `os`, `application_id`. Lines whose `event_type` is not in the wanted set are skipped by a substring check before any `JSON.parse`. A line that is not valid JSON, or lacks a needed field, is skipped and counted per event type in the warnings.

Wanted event types: `join_voice_channel`, `leave_voice_channel`, `session_start`, `session_end`, `app_opened`, `add_reaction`, `guild_joined`, `application_command_used`, `message_edited`, and for the private section `notification_clicked`, `app_crashed`, `app_native_crash`, `login_successful`, `captcha_served`, `email_opened`, `premium_upsell_viewed`, `message_reported`.

Timestamps are converted to the device's local time like message timestamps (existing ruling: analysis timezone is device-local).

## New statistics

All per selected year. "Activity" marks stats that need the activity stream.

**Years** (builder's call): the year picker offers every year that has sent messages **or** recognized activity events. A package imports when it has messages or an activity stream with recognized events; `EMPTY_PACKAGE` fires only when it has neither. In a year without messages, message scenes (Volume, Places, Rhythm, Habits, Moments, Emoji) are skipped like other empty conditional scenes, and Opening leads with the strongest activity number instead of the message count. This is the Lurker's natural habitat.

### Voice (activity)

- **Pairing**: per channel, each join pairs with the first leave in the same channel at or after it; pairs longer than 24 h are dropped; a join that falls inside an already accepted session is dropped. Same rules as dumpus.
- Total voice time is the **union** of accepted sessions, so overlapping sessions are not double counted.
- A session belongs to the year of its join time.
- Stats: total hours, voice days, longest session (duration and date), share of voice time between 22:00 and 05:59, top 3 voice places by minutes (servers by `guild_id`, DMs and groups by `channel_id`), labelled like existing conversation labels.

### App time (activity)

- `app_opened` count and the busiest opening hour.
- Sessions from `session_start`/`session_end`, paired oldest start first, max 24 h; total time is the union of sessions.
- Device split by `os` grouped into desktop, mobile, browser and other.

### Reactions (activity)

- `add_reaction` count and top 5 `emoji_name`. A name that is not a pictographic emoji displays as `:name:`.

### Community (activity unless noted)

- Servers joined this year (`guild_joined`).
- Slash commands used (`application_command_used`).
- Messages edited (`message_edited`; unknown with `reporting` only).
- Servers the user is in now (Servers index; no activity needed).

### People: sidekick and crew (from messages; voice parts need activity)

Discord Checkpoint ignores group DMs; this recap treats them as first-class. The package only holds the user's own messages, so nothing here claims who replied.

- **Names.** A person's name comes from relationships in `user.json`; for non-friends, from the messages index label of the user's 1:1 DM with them (`Direct Message with <name>`), as dumpus does. Otherwise a neutral label.
- **Sidekick** (owner's choice: DMs, mentions and groups). Per year, each other person scores:
  - 1 point per message the user sent in their 1:1 DM;
  - 1 point per minute of voice in that DM's calls;
  - 3 points per mention of them anywhere (servers, DMs, groups);
  - for every group DM they are a member of: each message the user sent there and each voice minute there is split evenly among the group's other members.
  The top score wins; ties break by id. The scene shows the raw parts as the explanation ("1,204 DM messages · 3 h of calls · 87 mentions · 640 group messages together"). Weights are the builder's to tune only if a test shows an obviously wrong winner; the explanation always shows raw parts, never points.
- **Crew** = the top group DM by the user's messages plus voice minutes: its name (or member names), members, messages the user sent there and their share of all messages, group call hours, the member the user mentions most inside it, and the group's busiest hour. Top 3 groups are ranked.
- **Split**: servers versus DMs versus groups as three shares of messages (and of voice time when activity exists), replacing the single DM share in the Places copy.

- **Mentions**: count of `<@id>` / `<@!id>`; most mentioned person, named through relationships when known, otherwise "someone you mention a lot"; `@everyone`/`@here` count.
- **Links**: messages with links, top 5 domains (strip `www.`, fold `youtu.be` into `youtube.com`).
- **GIFs**: links to Tenor or Giphy, or `.gif` links.
- **Questions**: messages containing `?`.
- **Laughter**: messages matching laughter tokens (`haha`, `hehe`, `xd`, `lol`, `lmao`, `rofl`, `kek`) or 😂 🤣.
- **Caps lock**: messages with at least five letters, all uppercase.
- **Message length**: word-count buckets 1, 2–5, 6–20, 21–50, 51+ and the longest message's word count.
- **First and last message of the year** (Moments): date, time and place label. No contents.
- **Longest silence** (Moments): the biggest gap between consecutive active days in the year, and the comeback date.
- **Peak hour** (Moments): the single clock hour (date and hour) with the most messages.
- **New places**: channels and servers whose first-ever message in the package falls in this year. Needs a package-wide first-message map, computed in the worker.
- **M1**: regional-indicator flags and keycap sequences count as emoji.

## "What Discord knows" (private)

A separate screen after the archetype scene, reachable from the recap's end and from the studio's back navigation. It opens with one sentence explaining that this section never leaves the screen. Each block appears only when its source exists.

**Time range** (builder's call): spend and counters show the year selected in the app's year picker and all time side by side; the screen follows the picker. Age signals and the account block are a snapshot of the package (no year). So `PrivateInsights` holds a per-year map for spend and counters plus one package-wide part.

- **Spend**: completed payments (status 1) total per currency, selected year and all time, plus the count. Amounts are minor units divided by 100.
- **Age signals**: `age_assurance.estimated_age_group`, `inferred_age_group`, `predicted_age` as Discord stores them, with a one-line plain explanation of each.
- **Ad traits**: from the Ads folder when a traits file is found. Its exact file name is unverified: detect by shape (a JSON file under a folder whose name contains `ads`, holding string traits). If unsure, omit and do not guess.
- **Counters** (activity): notification clicks, app crashes, successful logins, captchas served, emails opened, times a Nitro upsell was shown, messages reported.
- **Account**: friends count, blocked count, connected accounts count (by type, no handles).

### Privacy enforcement

- Private data lives in its own `PrivateInsights` object, separate from `PeriodStats`. Card components and `presentableStats` never receive it.
- The private screen is not inside the export surface. A test asserts that no rendered card or ZIP contains private values.
- `presentableStats` also anonymises the new named items: voice places, the most mentioned person, the sidekick, crew names and members, first and last message places, new places.

## Recap

Scene order, with conditional scenes skipped (and removed from the progress rail) when they have no data:

1. Opening
2. Volume
3. Places
4. **Your people** — sidekick, crew and the servers / DMs / groups split (shown when the year has DM or group activity)
5. Rhythm
6. **On air** — voice (activity)
7. **Habits** — how you write: questions, laughter, caps, links and GIFs, message length
8. **Moments** — when it happened: first and last message, peak hour, longest silence and comeback
9. Emoji, with a **reactions** column when activity exists
10. **Screen time** — app opens, time in app, devices, community counters (activity)
11. Achievements
12. Archetype → entry to "What Discord knows" and Card Studio

Habits and Moments show every listed stat; the split into two scenes (builder's call) is what keeps each one to a single story and inside the viewport.

The existing desktop rule stays: each scene fits a 900 px and 1000 px tall viewport without page scroll; mobile may scroll. Partial-package warnings (M2) appear as one quiet note on the Opening scene that expands into the list. When activity is missing, the Archetype scene says which scenes a new export with analytics would unlock.

## Archetypes and achievements

New archetypes, only possible when activity exists:

- **Voice Goblin**: voice time dominates over messaging.
- **Reaction Machine**: reactions rival or exceed messages sent.
- **Lurker**: many app opens, few messages per open.

Each gets a default mascot configuration built from existing mascot parts and explainers naming the measured traits, as existing archetypes do. New achievements cover voice hours, longest call, reactions, comeback after silence and peak hour. Thresholds are left to the builder, but must be deterministic and covered by tests.

## Card Studio

- New template **On air**: voice hours, longest call and top voice place as a broadcast-schedule composition. Offered only when voice data exists.
- New template **Crew**: the sidekick large with their explanation, and the top group with its members around it. Offered when the year has a sidekick or a group.
- **Field report** adds voice hours and reactions when present.
- No private value can be selected or rendered.

## Import pipeline

- Path shape detection replaces the fixed `account/` and `messages/` patterns.
- Order: profile and metadata, then messages (existing progress), then the activity stream with its own "activity" stage reporting uncompressed bytes read.
- The activity stream is read through a zip.js streaming writer into a line splitter that handles lines split across chunks. Cancel aborts the stream.
- BOM is stripped before every `JSON.parse` (M6).
- Worker output gains `activity: 'analytics' | 'reporting' | null` and per-event-type skip counts in `warnings`.

## Demo

The demo gains a sidekick who mostly lives in the "Weekend Crew" group, and synthetic activity: voice sessions across servers and DMs, sessions on two devices, reactions, community counters, and clearly fake private-section values (spend and age signals labelled as demo).

## Testing

- Unit tests for path detection, including a Spanish-named package and a wrapped root folder.
- Line splitter tests across chunk boundaries, quoted timestamps, invalid lines and BOM.
- Voice and session pairing tests: overlap, missing leave, more than 24 h, year boundary.
- Habit statistic tests for each new counter.
- Sidekick tests: a group-only friend can win; mention weighting; tie break; name from the messages index for a non-friend. Crew ranking and in-group mention tests.
- Privacy test: cards and ZIP never contain private values; anonymisation covers new named items.
- A generated activity stream of at least 200,000 lines parses in the worker test without holding the file in memory.
- Playwright demo flow covers new scenes, the private section and the On air card.

## Acceptance criteria

- A package with localized folder names imports.
- Without an activity stream, the app behaves as today plus habit stats; no activity stat shows as zero.
- With `reporting` only, unknown stats are labelled unknown.
- Every new scene fits desktop viewports without page scroll.
- No private value appears in any PNG, the ZIP or Card Studio.
- Typecheck, unit tests, build, Playwright and `npm audit` pass.

## Approaches

- **Chosen: extend the existing worker pipeline in TypeScript.** Reuses the import, statistics and studio architecture; streaming keeps memory flat.
- **Rejected: port the dumpus processor (Go → WebAssembly plus SQLite).** Proven parser, but a heavy runtime and a database the app does not need.
- **Rejected: count event names by substring only** (as some explorers do). Cheap, but cannot give durations, per-year splits or per-place voice time.

## Risks and open items

- No real package is available while building. Formats come from documentation and dumpus. Parsing must be tolerant, report skips, and be re-checked on a real package before release.
- The ad traits file name is unverified; the block may stay hidden until a real package confirms it.

## Calls left to the builder

Archetype and achievement thresholds, scene copy, the On air composition within the visual system, and the exact device grouping of `os` values.
