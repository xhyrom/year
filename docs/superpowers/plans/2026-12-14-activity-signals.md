# Activity Signals Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Read localized packages and the activity event stream, add voice, app, reaction, habit, moment and people (sidekick and crew) statistics, new recap scenes, archetypes and cards, and a private "What Discord knows" screen that never reaches shareable output.

**Architecture:** Path-shape detection replaces fixed folder names. The worker streams activity shards line by line into an activity accumulator next to the existing per-year message accumulator; `finish` composes both into `PeriodStats`. Private data travels in a separate `PrivateInsights` object that only the private screen receives.

**Tech Stack:** React 19, TypeScript 5.9, Vite 7, Vitest 5, Playwright, `@zip.js/zip.js`, Papa Parse.

**Spec:** `docs/superpowers/specs/2026-12-14-activity-signals-design.md` (extends `docs/superpowers/specs/2026-12-09-discord-rewind-design.md`).

## Global Constraints

- Local only: no network requests, no persistence; reload clears data.
- UI copy is English, sentence case, numbers via `Intl.NumberFormat('en-GB')`.
- Message contents are never displayed, stored in results or exported. Only counts, domains and ids leave the accumulators.
- A stat whose event type occurs nowhere in the activity stream is `null` (shown hidden or "unknown"), never 0.
- No private value (spend, age signals, ad traits, counters, account counts) can reach `PeriodStats`, Card Studio, a PNG or the ZIP.
- Every recap scene fits 1440×900 and 1440×1000 without document scroll; mobile may scroll.
- Card PNGs stay exactly 1080×1920, 1080×1350, 1080×1080.
- Commit messages follow Conventional Commits; work stays on branch `feat/activity-signals`.

## Review Focus

1. A package whose top folders are localized and wrapped in one extra root folder must import fully, including activity; Task 1 and Task 4 tests use `Discord Data/Mensajes/…`, `Discord Data/Actividad/analytics/…`.
2. An activity line split across two stream chunks, or a line with a quoted timestamp (`"\"2025-03-01T10:00:00.000Z\""`) or a UTF-8 BOM, must still parse; Task 4 feeds 7-character chunks.
3. A `reporting`-only package must show "unknown", not 0, for event types that never occur; Task 5 asserts `messagesEdited === null`.
4. A year with activity but zero messages must be selectable and must not crash scenes built around message counts; Task 5 (years) and Task 8 (scene list) cover it.
5. Turning names off in Card Studio must anonymise the sidekick, crew names and members and voice places; Task 10 asserts no real name appears in any card's text.

---

## Shared types (added to `src/domain/rewind.ts` by the task that first needs them)

```ts
export interface RankedDomain { domain: string; count: number }
export interface HabitStats {
  questionMessages: number; laughMessages: number; capsMessages: number
  linkMessages: number; gifMessages: number; topDomains: RankedDomain[]           // top 5, per link
  lengthBuckets: [number, number, number, number, number]                          // words 1, 2–5, 6–20, 21–50, 51+
  longestMessageWords: number; mentionCount: number; everyoneMentions: number
}
export interface MomentPlace { timestamp: string; placeId: string; placeLabel: string; kind: ChannelKind }
export interface MomentStats {
  firstMessage: MomentPlace | null; lastMessage: MomentPlace | null
  peakHour: { date: string; hour: number; count: number } | null
  longestSilence: { days: number; lastActive: string; comeback: string } | null
  newConversations: number; newServers: number
}
export interface ConversationSplit { servers: number; dms: number; groups: number }   // shares of messageCount, 0..1
export interface PersonScore {
  id: string; label: string; score: number
  dmMessages: number; dmVoiceMinutes: number | null; mentions: number
  groupMessages: number; groupVoiceMinutes: number | null
}
export interface CrewStats {
  id: string; label: string; members: string[]; messages: number; share: number
  voiceMinutes: number | null; topMention: string | null; busiestHour: number | null
}
export interface PeopleStats { sidekick: PersonScore | null; crews: CrewStats[]; split: ConversationSplit }
export interface VoiceStats {
  minutes: number; days: number; longest: { minutes: number; date: string } | null
  nightShare: number; topPlaces: RankedItem[]                                        // count = minutes, top 3
}
export interface ActivityStats {
  voice: VoiceStats | null
  app: { opens: number | null; busiestOpenHour: number | null; sessionMinutes: number | null
         devices: { desktop: number; mobile: number; other: number } | null }        // minutes per group
  reactions: { count: number; top: RankedEmoji[] } | null                           // top 5
  community: { serversJoined: number | null; slashCommands: number | null; messagesEdited: number | null; serversNow: number | null }
}
// PeriodStats gains: habits: HabitStats; moments: MomentStats; people: PeopleStats; activity: ActivityStats | null
// AnalysisResult gains: activityStream: 'analytics' | 'reporting' | null; privateInsights: PrivateInsights
export interface MoneyTotal { currency: string; amount: number; count: number }   // amount in major units
export interface PrivateCounters {
  notificationClicks: number | null; appCrashes: number | null; logins: number | null; captchas: number | null
  emailsOpened: number | null; nitroUpsells: number | null; messagesReported: number | null
}
export interface PrivateInsights {
  years: Record<number, { spend: MoneyTotal[]; counters: PrivateCounters | null }>
  allTime: { spend: MoneyTotal[]; counters: PrivateCounters | null }
  ageSignals: { estimatedAgeGroup?: string; inferredAgeGroup?: string; predictedAge?: string } | null
  adTraits: string[] | null
  account: { friends: number; blocked: number; connections: { type: string; count: number }[] } | null
}
```

---

### Task 1: Locate entries by path shape (localized packages) and strip BOM

**Files:**
- Create: `src/import/locate.ts`, `src/import/locate.test.ts`
- Modify: `src/import/parsePackage.ts`, `src/import/parsePackage.test.ts`

**Interfaces:**
- Produces:
  - `interface PackageLayout { user?: string; avatar?: string; payments?: string; messagesIndex?: string; channels: Map<string, { channel?: string; transcript?: string }>; guilds: string[]; serversIndex?: string; activity: { stream: 'analytics' | 'reporting' | null; shards: string[]; ignoredFolders: string[] } }`
  - `locatePackage(paths: string[]): PackageLayout` in `locate.ts`
  - `parseJsonText(text: string): unknown` in `locate.ts` (strips a leading `﻿`, then `JSON.parse`; throws on invalid JSON)

- [ ] **Step 1: Write failing tests in `locate.test.ts`**
  - `finds a Spanish wrapped package`: paths `Discord Data/Cuenta/user.json`, `Discord Data/Cuenta/avatar.png`, `Discord Data/Mensajes/index.json`, `Discord Data/Mensajes/c123/channel.json`, `Discord Data/Mensajes/c123/messages.json`, `Discord Data/Servidores/index.json`, `Discord Data/Servidores/999999999999999999/guild.json`, `Discord Data/Actividad/analytics/events-2025-00000-of-00002.json`, `…/events-2025-00001-of-00002.json`, `Discord Data/Actividad/reporting/events-2025-00000-of-00001.json`, `Discord Data/Actividad/modeling/events-2025-00000-of-00001.json` → `user` and `avatar` set, `channels.get('123')` has both files, `serversIndex` is the `Servidores/index.json`, `activity.stream === 'analytics'`, two shards in name order, modeling ignored.
  - `falls back to reporting` when no analytics shards exist.
  - `reports unknown activity folders`: shards only under `Actividad/analitica/` → `stream: null`, `shards: []`, `ignoredFolders: ['analitica']`.
  - `payments` resolves to `<user folder>/user_data_exports/discord_billing/payments.json` when present.
  - `parseJsonText('﻿{"a":1}')` equals `{ a: 1 }`.

- [ ] **Step 2: Run** `npx vitest --run src/import/locate.test.ts` — expected FAIL (module missing).

- [ ] **Step 3: Implement `locatePackage` and `parseJsonText`.** Shapes are case-insensitive: user = `user.json` at depth 1 or 2; avatar = `avatar.(png|jpe?g|gif|webp)` in the user's folder; channel/transcript = `/c?(\d{16,32}|\d+)/(channel.json|messages.(json|csv))$` (keep accepting short ids, existing tests use `c123`); messages index = `index.json` in the parent folder of channel folders; guild = `/\d{16,32}/guild.json$`; servers index = `index.json` in the parent of guild folders; shards = `events-\d{4}-\d{5}-of-\d{5}\.json$` grouped by parent folder name.

- [ ] **Step 4: Rewire `parsePackage.ts`** to use `locatePackage` and `parseJsonText` for every JSON read. Add a test in `parsePackage.test.ts`: the existing fixture re-rooted as `Discord Data/Cuenta/…` and `Discord Data/Mensajes/…` produces the same `years[2025]` as the English fixture, and a transcript starting with a BOM parses.

- [ ] **Step 5: Run** `npx vitest --run src/import` — expected PASS.

- [ ] **Step 6: Commit** `fix(import): locate package entries by path shape`

---

### Task 2: Habits, moments, split and M1 emoji from messages

**Files:**
- Create: `src/domain/habits.ts`, `src/domain/habits.test.ts`
- Modify: `src/domain/rewind.ts`, `src/domain/statistics.ts`, `src/domain/statistics.test.ts`, `src/import/parsePackage.ts`

**Interfaces:**
- Consumes: `PackageLayout` (Task 1).
- Produces:
  - `HabitStats`, `MomentStats`, `MomentPlace`, `RankedDomain`, `ConversationSplit` in `rewind.ts`; `PeriodStats.habits`, `PeriodStats.moments`.
  - `messageSignals(contents: string): { question: boolean; laugh: boolean; caps: boolean; links: { domain: string; gif: boolean }[]; mentions: string[]; everyone: number }` in `habits.ts`.
  - `interface FinishContext { firstYearByChannel?: Map<string, number>; firstYearByGuild?: Map<string, number>; personNames?: Map<string, string>; activity?: ActivityYear | null }` and `StatsAccumulator.finish(context?: FinishContext): PeriodStats` in `statistics.ts`. (`ActivityYear` is defined in Task 5; until then type it as `unknown` and ignore it.)

- [ ] **Step 1: Write failing tests in `habits.test.ts`**
  - `'Really?'` → question; `'hahaha'`, `'XD'`, `'lmaooo'`, `'that 😂'` → laugh; `'shah'` and `'lollipop'` → not laugh.
  - `'WHAT ARE YOU DOING'` → caps; `'OK'` → not caps (fewer than 5 letters); `'<@123> HELLO THERE'` → caps (mentions stripped first).
  - `'see https://www.youtube.com/watch?v=1 and https://youtu.be/x'` → domains `['youtube.com', 'youtube.com']`; `'https://tenor.com/view/x'` and `'https://cdn.example.com/a.gif'` → `gif: true`.
  - `'<@123> <@!456> @everyone @here'` → mentions `['123', '456']`, everyone `2`.
  - M1: `'🇸🇰 1️⃣'` counts 2 emoji through the existing `findEmoji` path (test in `statistics.test.ts`).

- [ ] **Step 2: Run** `npx vitest --run src/domain/habits.test.ts` — expected FAIL.

- [ ] **Step 3: Implement `messageSignals`.** Laugh regex: `/(?:^|[^\p{L}])(?:a?ha(?:ha)+|he(?:he)+|xd+|lol+|lmao+|rofl|kek)(?=$|[^\p{L}])/iu` or `/😂|🤣/u`. Caps: strip `<@…>`, `<#…>`, `<a?:x:id>` and URLs, take `\p{L}` letters, require ≥ 5 and every letter uppercase-and-not-lowercase. Links: `/https?:\/\/[^\s<>]+/gi`, `new URL` hostname lowercased, strip `www.`, `youtu.be` → `youtube.com`; gif when host ends with `tenor.com` or `giphy.com` or path ends `.gif`. Extend `EMOJI_PATTERN` in `statistics.ts` with `\p{Regional_Indicator}{2}` and `[0-9#*]️?⃣`.

- [ ] **Step 4: Write failing tests in `statistics.test.ts`** for the accumulator:
  - habits sum over messages; `lengthBuckets` for word counts 1, 3, 10, 30, 60 is `[1,1,1,1,1]`; 0-word messages are in no bucket; `longestMessageWords === 60`.
  - `moments.firstMessage`/`lastMessage` carry timestamp, place id and label, no contents (assert `JSON.stringify(stats)` has no message text).
  - `peakHour` picks the (date, hour) with most messages; ties → earliest.
  - active days Jan 1, Jan 2, Jan 20 → `longestSilence = { days: 17, lastActive: '2025-01-02', comeback: '2025-01-20' }`; one active day → `null`.
  - with `firstYearByChannel` `{dm: 2024, group: 2025}` and `firstYearByGuild` `{g1: 2025}` → `newConversations: 1`, `newServers: 1`.
  - `people.split` for 2 guild, 1 dm, 1 group messages → `{ servers: 0.5, dms: 0.25, groups: 0.25 }` (Task 3 adds the rest of `people`; here assert only `split`).

- [ ] **Step 5: Implement in `createStatsAccumulator`** using `messageSignals` per message; keep everything as counters, maps and day keys (no message text retained). Return `people: { sidekick: null, crews: [], split }` until Task 3. `activity: null`.

- [ ] **Step 6: In `parsePackage.ts`** build `firstYearByChannel` and `firstYearByGuild` (minimum year seen per channel and per channel's guild) while reading transcripts and pass them to `finish`.

- [ ] **Step 7: Run** `npx vitest --run src/domain src/import && npm run typecheck` — expected PASS (fix fixtures that build `PeriodStats` literally, e.g. `archetypes.test.ts`, by starting from `aggregateMessages([], …)`).

- [ ] **Step 8: Commit** `feat(stats): add habit and moment statistics`

---

### Task 3: People — names, sidekick, crew

**Files:**
- Create: `src/domain/people.ts`, `src/domain/people.test.ts`
- Modify: `src/domain/rewind.ts`, `src/domain/statistics.ts`, `src/import/parsePackage.ts`, `src/import/parsePackage.test.ts`

**Interfaces:**
- Consumes: `messageSignals` mentions (Task 2), `FinishContext.personNames`.
- Produces:
  - `PersonScore`, `CrewStats`, `PeopleStats` in `rewind.ts`.
  - `interface PeopleInput { channels: Map<string, ChannelMeta>; personNames: Map<string, string>; messagesByChannel: Map<string, number>; mentionsByUser: Map<string, number>; groupMentions: Map<string, Map<string, number>>; groupHourly: Map<string, number[]>; voiceMinutesByChannel: Map<string, number> | null; messageCount: number; split: ConversationSplit }`
  - `buildPeople(input: PeopleInput): PeopleStats` in `people.ts`.
  - `dmNameFromIndex(label: string): string | null` in `people.ts`.

- [ ] **Step 1: Write failing tests in `people.test.ts`**
  - score formula: DM 100 messages + 30 voice minutes + 4 mentions + group (3 others) 90 messages and 30 voice minutes → `score = 100 + 30 + 12 + 30 + 10 = 182`, raw parts preserved.
  - `a group-only friend can win`: Nico has no DM, is in a group of 2 others with 400 messages → beats Mima with 150 DM messages.
  - ties break by id ascending; self id never appears; score 0 → `sidekick: null`.
  - voice parts are `null` when `voiceMinutesByChannel` is `null`.
  - crew ranking by messages + voice minutes, top 3; label = group name, else member names joined `', '`, else `'Group chat'`; members use `personNames` else `'Member 1'…`; `topMention` = most mentioned member inside that group; `busiestHour` from `groupHourly`; `share = messages / messageCount`.
  - unnamed person label is `'Unnamed contact'`.
  - `dmNameFromIndex('Direct Message with mima#0') === 'mima'`; `'Direct Message with Sam'` → `'Sam'`; `'general'` → `null`.

- [ ] **Step 2: Run** `npx vitest --run src/domain/people.test.ts` — expected FAIL.

- [ ] **Step 3: Implement `buildPeople` and `dmNameFromIndex`.** Score per person: `dmMessages + (dmVoiceMinutes ?? 0) + 3 × mentions + Σ_groups (groupMessages + groupVoice) / otherMembers`; `groupMessages`/`groupVoiceMinutes` in `PersonScore` hold the shared raw totals (not divided). Candidates: DM recipients, group members, mentioned ids.

- [ ] **Step 4: Track `mentionsByUser`, `groupMentions`, `groupHourly`, `messagesByChannel`** in the accumulator and call `buildPeople` from `finish` (voice from `context.activity` when present, else `null`).

- [ ] **Step 5: In `parsePackage.ts`** build `personNames`: relationships first, then `dmNameFromIndex` for each 1:1 DM channel's index label keyed by its single recipient. Add a parse test: a non-friend DM labelled `Direct Message with sam#0` names the sidekick `sam`.

- [ ] **Step 6: Run** `npx vitest --run src/domain src/import && npm run typecheck` — expected PASS.

- [ ] **Step 7: Commit** `feat(stats): add sidekick and crew`

---

### Task 4: Stream and parse the activity file

**Files:**
- Create: `src/import/lineStream.ts`, `src/import/lineStream.test.ts`, `src/import/activityEvents.ts`, `src/import/activityEvents.test.ts`
- Modify: `src/import/packageTypes.ts`, `src/import/browserPackageReader.ts`, `src/import/parsePackage.ts`, `src/components/ProgressView.tsx`

**Interfaces:**
- Consumes: `PackageLayout.activity` (Task 1).
- Produces:
  - `PackageEntry` gains `size?: number` and `stream?(onText: (chunk: string) => void): Promise<void>`.
  - `ImportProgress.stage` gains `'activity'` (current/total = uncompressed bytes).
  - `createLineSplitter(onLine: (line: string) => void): { push(chunk: string): void; end(): void }` in `lineStream.ts`.
  - `type ActivityEventType` = the 17 wanted types from the spec; `interface ActivityEvent { type: ActivityEventType; time: number; guildId?: string; channelId?: string; emojiName?: string; os?: string }`.
  - `parseActivityLine(line: string): ActivityEvent | 'skip' | 'invalid'` in `activityEvents.ts`.
  - `readActivityStream(entries: PackageEntry[], onEvent: (event: ActivityEvent) => void, onProgress?: ProgressCallback): Promise<{ seenTypes: Set<string>; invalid: Map<string, number> }>` in `activityEvents.ts`.

- [ ] **Step 1: Write failing tests**
  - `lineStream.test.ts`: chunks `['{"a":', '1}\n{"b"', ':2}\r\n', '{"c":3}']` yield three lines; empty lines ignored; `end()` flushes the tail.
  - `activityEvents.test.ts`:
    - an `add_reaction` line with `"timestamp":"\"2025-03-01T10:00:00.000Z\""` and `emoji_name` parses with `time === Date.parse('2025-03-01T10:00:00.000Z')`;
    - a `voice_quality` line returns `'skip'` without `JSON.parse` (spy on `JSON.parse`);
    - a `join_voice_channel` line missing `channel_id` → `'invalid'`;
    - BOM on the first line is tolerated;
    - `readActivityStream` over entries whose `stream` emits 7-character chunks returns all events, `seenTypes` and per-type `invalid` counts, and reports `'activity'` progress.

- [ ] **Step 2: Run** `npx vitest --run src/import/lineStream.test.ts src/import/activityEvents.test.ts` — expected FAIL.

- [ ] **Step 3: Implement.** Pre-filter: find `"event_type"` and read the following quoted value; skip unless in the wanted set. Required fields: voice join/leave need `channel_id`; `add_reaction` needs `emoji_name`; others need only `timestamp`. In `browserPackageReader.ts` implement `stream` with `entry.getData(new WritableStream({ write }))` and a `TextDecoder` with `{ stream: true }`; set `size` from `entry.uncompressedSize`.

- [ ] **Step 4: Wire `parsePackage`** to call `readActivityStream` after messages (events go to a no-op until Task 5) and add warnings `"<n> <type> events could not be read."` and, for `ignoredFolders`, `"Activity found in <folders>, which this version does not recognize."`. `ProgressView` shows "Reading activity" for the new stage.

- [ ] **Step 5: Run** `npx vitest --run src/import && npm run typecheck` — expected PASS.

- [ ] **Step 6: Commit** `feat(import): stream the activity event file`

---

### Task 5: Activity statistics, years and unknowns

**Files:**
- Create: `src/domain/intervals.ts`, `src/domain/intervals.test.ts`, `src/domain/activityStats.ts`, `src/domain/activityStats.test.ts`
- Modify: `src/domain/rewind.ts`, `src/domain/statistics.ts`, `src/import/parsePackage.ts`, `src/import/parsePackage.test.ts`, `src/state/useRewind.ts`

**Interfaces:**
- Consumes: `ActivityEvent`, `readActivityStream` (Task 4); `FinishContext` (Task 2); `buildPeople` (Task 3).
- Produces:
  - `VoiceStats`, `ActivityStats` in `rewind.ts`; `PeriodStats.activity`; `AnalysisResult.activityStream`.
  - `interface Interval { start: number; end: number; channelId?: string; guildId?: string; os?: string }`
  - `pairVoiceSessions(edges: { join: boolean; time: number; channelId: string; guildId?: string }[]): Interval[]`, `pairAppSessions(edges: { start: boolean; time: number; os?: string }[]): Interval[]`, `unionMinutes(intervals: Interval[]): number`, `nightMinutes(interval: Interval): number` in `intervals.ts`.
  - `interface ActivityYear { stats: ActivityStats; voiceMinutesByChannel: Map<string, number> | null }`
  - `createActivityAccumulator(ctx: { seenTypes: Set<string>; channels: Map<string, ChannelMeta>; serverNames: Map<string, string>; serversNow: number | null }): { add(event: ActivityEvent): void; years(): number[]; finishYear(year: number): ActivityYear; privateCounters(year: number | 'all'): PrivateCounters | null }` in `activityStats.ts` (`PrivateCounters` type is added here; Task 6 consumes it).

- [ ] **Step 1: Write failing tests in `intervals.test.ts`**
  - voice: join 10:00, leave 11:00 same channel → 60 min; a leave in another channel does not close it; join with no later leave dropped; a pair longer than 24 h dropped; a join at 10:30 inside an accepted 10:00–11:00 session (any channel) dropped; joins processed in global time order.
  - app sessions: each end pairs with the oldest pending start within 24 h; starts older than 24 h before the end are discarded; negative durations never pair.
  - `unionMinutes` of 10:00–11:00 and 10:30–12:00 is 120.
  - `nightMinutes` of local 21:30–23:00 is 60 (22:00–05:59 counts).

- [ ] **Step 2: Write failing tests in `activityStats.test.ts`**
  - voice per year by join's local year; `days` distinct join dates; `longest`; `nightShare`; `topPlaces` labelled with server name for guild ids and conversation label for DM/group channel ids, count = minutes.
  - app: `opens`, `busiestOpenHour`, `sessionMinutes` (union), devices grouped `windows|mac os x|macos|linux → desktop`, `android|ios → mobile`, else `other`, as summed minutes.
  - reactions: count and top 5; `emoji_name` `'🔥'` stays, `'pepe'` becomes `':pepe:'` with `custom: true`.
  - community counts per year; `serversNow` copied from ctx.
  - unknowns: with `seenTypes` lacking `message_edited` → `messagesEdited === null`; lacking both voice types → `voice === null`; a type seen only in 2024 → 0 in 2025.
  - `privateCounters(2025)` and `('all')` count `notification_clicked`, `app_crashed`+`app_native_crash`, `login_successful`, `captcha_served`, `email_opened`, `premium_upsell_viewed`, `message_reported`, each `null` when unseen.

- [ ] **Step 3: Run** `npx vitest --run src/domain/intervals.test.ts src/domain/activityStats.test.ts` — expected FAIL.

- [ ] **Step 4: Implement `intervals.ts` and `activityStats.ts`.** The accumulator stores only wanted events' compact fields; pairing runs over all years before splitting by year.

- [ ] **Step 5: Integrate in `parsePackage.ts`:** read the Servers index (id → name, `serversNow` = its size) and guild files; feed events to the accumulator; year options = union of message years and activity years, sorted descending; create an empty message accumulator for activity-only years; `finish(context)` receives `activity: accumulator.finishYear(year)` (or `null` without a stream) so voice reaches `buildPeople`; `EMPTY_PACKAGE` only when both are empty; `activityStream` set from the layout.
  Tests in `parsePackage.test.ts`: a package with analytics but no transcripts imports with an activity-only year; a package with neither still throws `EMPTY_PACKAGE`; a `reporting` package yields `messagesEdited: null`.

- [ ] **Step 6: Update `useRewind.ts`** so `EMPTY_PACKAGE` copy reads: "No sent messages or activity were found in this package. Request a new export with messages included."

- [ ] **Step 7: Run** `npx vitest --run && npm run typecheck` — expected PASS.

- [ ] **Step 8: Commit** `feat(stats): add voice, app, reaction and community statistics`

---

### Task 6: Private insights

**Files:**
- Create: `src/domain/privateInsights.ts`, `src/domain/privateInsights.test.ts`
- Modify: `src/domain/rewind.ts`, `src/import/parsePackage.ts`, `src/import/parsePackage.test.ts`

**Interfaces:**
- Consumes: `PrivateCounters`, `privateCounters()` (Task 5); `PackageLayout.payments` (Task 1).
- Produces:
  - `MoneyTotal`, `PrivateInsights` in `rewind.ts`; `AnalysisResult.privateInsights`.
  - `buildPrivateInsights(input: { user: Record<string, unknown>; payments: unknown[] | null; years: number[]; counters: (year: number | 'all') => PrivateCounters | null; adTraits: string[] | null }): PrivateInsights` in `privateInsights.ts`.
  - `findAdTraits(entries: { path: string; json: unknown }[]): string[] | null` in `privateInsights.ts`.

- [ ] **Step 1: Write failing tests**
  - spend: payments `[{status:1, amount:999, currency:'eur', created_at:'2025-02-01T…'}, {status:1, amount:499, currency:'eur', …2024}, {status:2, amount:999, …}]` → `years[2025].spend = [{ currency: 'EUR', amount: 9.99, count: 1 }]`, `allTime` = 14.98 with count 2, failed payment excluded. `payments.json` wins over `user.json.payments`.
  - age signals from `age_assurance.estimated_age_group`, `age_assurance.inferred_age_group`, `predicted_age`; absent → `null`.
  - account: relationships type 1 → friends, type 2 → blocked; connections grouped by `type`, no names or ids in output (assert `JSON.stringify` contains no connection name).
  - `findAdTraits`: a JSON file under a folder whose name contains `ads` holding an array of strings (or an object whose values are strings) → those strings; anything else → `null`.
  - `parsePackage` result: no private value appears anywhere in `JSON.stringify(result.years)`.

- [ ] **Step 2: Run** `npx vitest --run src/domain/privateInsights.test.ts` — expected FAIL.

- [ ] **Step 3: Implement**, then attach `privateInsights` in `parsePackage.ts` (read ads-folder JSON files with `parseJsonText`, ignore failures).

- [ ] **Step 4: Run** `npx vitest --run && npm run typecheck` — expected PASS.

- [ ] **Step 5: Commit** `feat(stats): collect private insights separately`

---

### Task 7: Archetypes, achievements and mascots

**Files:**
- Modify: `src/domain/rewind.ts` (`ArchetypeId` adds `'voice-goblin' | 'reaction-machine' | 'lurker'`), `src/domain/archetypes.ts`, `src/domain/archetypes.test.ts`, `src/domain/mascot.ts`, `src/domain/mascot.test.ts`

**Interfaces:**
- Consumes: `PeriodStats.activity`, `PeriodStats.moments` (Tasks 2, 5).
- Produces: `deriveArchetype(stats)` unchanged signature.

- [ ] **Step 1: Write failing tests**
  - Rules are checked first, in this order; any of them is skipped when its stat is `null`:
    - `voice-goblin` when `voice.minutes ≥ 3000` and `voice.minutes ≥ 2 × messageCount`;
    - `reaction-machine` when `reactions.count ≥ 200` and `reactions.count ≥ messageCount`;
    - `lurker` when `app.opens ≥ 300` and `messageCount / app.opens < 0.5`.
  - Copy: Voice Goblin / "Lives on air" / "Your year sounded louder than it read."; Reaction Machine / "One tap, full sentence" / "You answer with reactions faster than anyone can type."; Lurker / "Always watching the feed" / "You open Discord constantly and speak when it counts."
  - Explainers name the measured values (e.g. `'52 hours in voice'`, `'1,204 reactions'`, `'3,100 app opens'`).
  - New achievements, included only when their stat is known: `on-air` 1,440 voice minutes; `marathon-call` longest call ≥ 180 min; `reactor` 500 reactions; `comeback` silence ≥ 14 days; `rush-hour` peak hour ≥ 60 messages. `unlocked = progress ≥ target && progress > 0`.
  - A stats object with `messageCount: 0` and only activity gets a valid archetype and level ≥ 1.
  - `defaultMascotFor('voice-goblin', …)` has `accessory: 'headphones'`, `mouth: 'open'`; `reaction-machine` has `eyes: 'star'`, `antenna: 'loops'`; `lurker` has `eyes: 'sleepy'`, `mouth: 'flat'`.

- [ ] **Step 2: Run** `npx vitest --run src/domain/archetypes.test.ts src/domain/mascot.test.ts` — expected FAIL.

- [ ] **Step 3: Implement** in `archetypes.ts` and `mascot.ts`.

- [ ] **Step 4: Run** `npx vitest --run src/domain && npm run typecheck` — expected PASS.

- [ ] **Step 5: Commit** `feat(archetypes): add voice, reaction and lurker archetypes`

---

### Task 8: Dynamic recap with new scenes and warnings

**Files:**
- Create: `src/components/sceneList.ts`, `src/components/sceneList.test.ts`, `src/components/scenes/PeopleScene.tsx`, `src/components/scenes/OnAirScene.tsx`, `src/components/scenes/HabitsScene.tsx`, `src/components/scenes/MomentsScene.tsx`, `src/components/scenes/ScreenTimeScene.tsx`
- Modify: `src/components/recapScenes.tsx` (Opening warnings note and activity lead, Emoji reactions column, Places split copy, Archetype unlock hint and private link), `src/components/Recap.tsx`, `src/components/Recap.test.tsx`, `src/App.tsx`, `src/styles/recap.css`

**Interfaces:**
- Consumes: all `PeriodStats` fields; `AnalysisResult.warnings`, `AnalysisResult.activityStream`.
- Produces:
  - `type SceneId = 'opening' | 'volume' | 'places' | 'people' | 'rhythm' | 'on-air' | 'habits' | 'moments' | 'emoji' | 'screen-time' | 'achievements' | 'archetype'`
  - `sceneList(stats: PeriodStats): { id: SceneId; title: string }[]` in `sceneList.ts`.
  - `Recap` props gain `warnings: string[]`, `activityStream: 'analytics' | 'reporting' | null`, `onOpenPrivate: () => void`.

- [ ] **Step 1: Write failing tests in `sceneList.test.ts`**
  - full stats → all 12 ids in the spec order.
  - `messageCount: 0` with activity → no `volume`, `places`, `people`, `rhythm`, `habits`, `moments`, `emoji`; keeps `opening`, `on-air`, `screen-time`, `achievements`, `archetype`.
  - `activity: null` → no `on-air`, `screen-time`.
  - no DM or group messages and no sidekick → no `people`.

- [ ] **Step 2: Write failing tests in `Recap.test.tsx`**
  - progress rail renders `sceneList(stats).length` buttons with `aria-label` "Scene i of n: Title"; footer shows `NN / NN`; `End` jumps to the archetype.
  - People scene shows the sidekick label and raw parts ("DM messages", "of calls", "mentions", "group messages together") and the top crew.
  - On air shows hours, longest call, top place; Screen time shows opens, time in app and devices.
  - Emoji scene shows a "Reactions" column only when `activity.reactions` is not null.
  - Opening in a year with `messageCount: 0` leads with voice hours, else app opens, else reactions, instead of the message count.
  - Opening shows "Some parts of this package could not be read" with an expandable list when `warnings.length > 0` (M2).
  - Archetype scene with `activityStream: null` shows "A new export with activity data unlocks voice, reactions and screen time."; it has a "What Discord knows" button calling `onOpenPrivate`.

- [ ] **Step 3: Run** `npx vitest --run src/components` — expected FAIL.

- [ ] **Step 4: Implement** `sceneList`, the five scene components in the established visual system (structural rules, solid colour fields, no identical card grid), and make `Recap` use `sceneList` instead of the fixed `titles` and `6`/`07` constants. `App.tsx` passes the new props.

- [ ] **Step 5: Run** `npx vitest --run && npm run typecheck` — expected PASS.

- [ ] **Step 6: Commit** `feat(recap): add people, on air, habits, moments and screen time scenes`

---

### Task 9: "What Discord knows" screen

**Files:**
- Create: `src/components/PrivateInsightsView.tsx`, `src/components/PrivateInsightsView.test.tsx`, `src/styles/private.css`
- Modify: `src/state/useRewind.ts` (`AppPhase` adds `'private'`), `src/App.tsx`, `src/components/studio/CardStudio.tsx` (back navigation offers the private screen), `src/main.tsx` (import `private.css`)

**Interfaces:**
- Consumes: `PrivateInsights` (Task 6), `selectedYear`.
- Produces: `PrivateInsightsView({ insights: PrivateInsights; year: number; onBack: () => void; onOpenStudio: () => void })`.

- [ ] **Step 1: Write failing tests**
  - opens with "This section stays on your screen. It is never added to cards or downloads.";
  - spend shows selected year and all time per currency formatted with `Intl.NumberFormat('en-GB', { style: 'currency' })`;
  - counters show "unknown" for `null` values;
  - each block is absent when its source is `null`;
  - changing the year in the app re-renders the year column.

- [ ] **Step 2: Run** `npx vitest --run src/components/PrivateInsightsView.test.tsx` — expected FAIL.

- [ ] **Step 3: Implement** the view, routing (`phase === 'private'`) and year picker in its header.

- [ ] **Step 4: Run** `npx vitest --run && npm run typecheck` — expected PASS.

- [ ] **Step 5: Commit** `feat(private): add what discord knows screen`

---

### Task 10: Card Studio — On air, Crew, privacy

**Files:**
- Modify: `src/domain/rewind.ts` (`CardTemplateId` adds `'on-air' | 'crew'`), `src/components/studio/cards.tsx`, `src/components/studio/CardStudio.tsx`, `src/components/studio/CardStudio.test.tsx`, `src/export/cardOptions.ts`, `src/export/cardOptions.test.ts`, `src/styles/cards.css`

**Interfaces:**
- Consumes: `PeriodStats.activity.voice`, `PeriodStats.people`.
- Produces: `availableTemplates(stats: PeriodStats): CardTemplateId[]` in `cardOptions.ts`.

- [ ] **Step 1: Write failing tests**
  - `availableTemplates` includes `on-air` only when `activity?.voice` has minutes > 0, `crew` only when there is a sidekick or a crew.
  - `presentableStats(stats, false)` replaces sidekick label with `'Your sidekick'`, crew labels with `'Crew 1'…`, members with `'Member 1'…`, `topMention` with `'Member'`, voice top places with `'Place 1'…`, moment place labels with `'Somewhere'`; a test renders every available template for all three formats with names off and asserts none of the real names from the fixture appear in `textContent`.
  - Field report shows "Voice" hours and "Reactions" rows only when known.
  - No card's `textContent` contains any private fixture value (spend amount, age group).
  - Export renders the On air and Crew cards at exact dimensions (extend the existing PNG dimension test).

- [ ] **Step 2: Run** `npx vitest --run src/components/studio src/export` — expected FAIL.

- [ ] **Step 3: Implement** the two compositions (On air as a broadcast schedule: hours as the headline, longest call, top place; Crew: sidekick large with raw parts, top group with members around it) and filter the template picker and ZIP export through `availableTemplates`.

- [ ] **Step 4: Run** `npx vitest --run && npm run typecheck` — expected PASS.

- [ ] **Step 5: Commit** `feat(studio): add on air and crew cards`

---

### Task 11: Demo data and browser tests

**Files:**
- Modify: `src/domain/demo.ts`, `src/domain/demo.test.ts`, `e2e/demo.spec.ts`

**Interfaces:**
- Consumes: everything above. `createDemoAnalysis()` keeps its signature.

- [ ] **Step 1: Write failing `demo.test.ts` assertions**
  - 2025: the sidekick is Nico, who has no DM and lives in "Weekend Crew" (add Nico id to the group and messages there); a crew exists; habits and moments non-empty; `activity.voice.minutes` between 2,000 and 2,800; reactions 380; opens 1,100; devices desktop and mobile; `privateInsights` has spend `[{ currency: 'EUR', amount: 59.88, count: 12 }]` and age signals marked with the label "Demo".
  - The 2025 archetype stays Night Owl (the mobile e2e test depends on it).
  - 2024 has no activity (`activity: null`) to exercise the unlock hint.

- [ ] **Step 2: Run** `npx vitest --run src/domain/demo.test.ts` — expected FAIL; implement by generating synthetic `ActivityEvent`s and feeding them through `createActivityAccumulator`; rerun — PASS.

- [ ] **Step 3: Update `e2e/demo.spec.ts`:** the desktop no-scroll test loops over `sceneList` length read from the rail (`.recap-progress button` count) instead of `7`; add a test that opens "What Discord knows" from the archetype scene and checks the stays-on-screen sentence; download On air and Crew PNGs and assert dimensions; keep the offline request guard.

- [ ] **Step 4: Run** `npm run build && npm run test:e2e` — expected all PASS.

- [ ] **Step 5: Commit** `test(demo): cover activity scenes, private screen and new cards`

---

### Task 12: Scale check and final verification

**Files:**
- Create: `src/import/activityScale.test.ts`
- Modify: `README.md` (supported data, private section, localized packages)

- [ ] **Step 1: Write** `activityScale.test.ts`: generate 200,000 activity lines (mixed wanted and unwanted types) as a `stream` entry emitting 64 KiB chunks, without ever building the full string; `readActivityStream` + accumulator finish under 10 s and the entry's `text()` is never called (spy).

- [ ] **Step 2: Run** `npx vitest --run src/import/activityScale.test.ts` — expected PASS.

- [ ] **Step 3: Update README** and run the full gate: `npm test -- --run && npm run typecheck && npm run build && npm run test:e2e && npm audit` — expected all PASS, 0 vulnerabilities.

- [ ] **Step 4: Commit** `docs: describe activity signals and private insights`
