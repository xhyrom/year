# Retro Report Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Rebuild the whole UI as a retro printed broadcast report (Železník × Hex Annotate): one continuous recap with sticky section tabs, real SVG charts, and all six cards redrawn, without changing data or privacy behaviour.

**Architecture:** New `src/components/report/` tree renders the recap as sections driven by a section list derived from `PeriodStats`. A shared retro token layer and small primitives (KPI, section head, ranked table, chart tooltip, keycap button, red loop, stamp) replace the scene CSS. Card compositions are restyled in place. Old scene components and their CSS are removed once the report lands.

**Tech Stack:** React 19, TypeScript, Vite, Vitest, Playwright, `@fontsource-variable/archivo` (new dependency), inline SVG.

**Spec:** `docs/superpowers/specs/2026-12-22-retro-report-design.md`.

## Global Constraints

- Local only; no new network calls at runtime; fonts bundled locally.
- Privacy unchanged: no private value or message content in PeriodStats/cards/PNG/ZIP; names-off anonymisation keeps working.
- Tokens: paper `#fbfbf7`, sheet `#fff`, ink `#141414`, ink-2 `#4a4a46`, muted `#6f6c66`, hair `#dcd7cc`, tint `#f1eee6`, red `#c8102e`, red-soft `#fbe7ea`, amber `#a85a00`, amber-soft `#fbefdc`, green `#1f6a3b`, green-soft `#e4f1e8`. No cobalt/butter in the UI, no gradients, no rounded SaaS cards.
- Archivo Variable everywhere; display/numbers condensed (`font-stretch: 68–75%`), `font-variant-numeric: tabular-nums`; body 15 px/1.4; report headlines ≤ 2.6 rem.
- Conditional sections follow the existing `sceneList` visibility rules; tabs list only visible sections.
- Charts are inline SVG with text alternatives and keyboard-focusable tooltips.
- PNG exports stay exactly 1080×1920 / 1080×1350 / 1080×1080 with no overflow.
- Copy English, sentence case; numbers en-GB; null stats hidden or "unknown", never 0.
- Branch `feat/activity-signals`; Conventional Commits.
- The old paged Recap and its tests are replaced by the report; e2e updated accordingly (no more scene-count loops).

## Review Focus

1. A year with no activity and a year with no messages must render only valid sections and no empty tabs; Task 2 tests the section list for both.
2. Heatmap must cover the whole selected year (including days with zero messages) and place Jan 1 in the correct weekday column; Task 4 tests leap and non-leap years.
3. Names-off must still anonymise every new place a name can appear (heatmap tooltip has no names; expanded tables, sidekick panel, cards); Task 8 sweeps all templates × formats as before.
4. Long names (40+ chars) must not break tables, the sidekick panel or card layouts; Task 3 and Task 8 use a long-name fixture.
5. Reduced-motion users must get instant tab jumps and no animated chart reveals; Task 3 and e2e check `data-motion` and behaviour.

---

### Task 1: Retro tokens, fonts and primitives

**Files:**
- Modify: `package.json` (add `@fontsource-variable/archivo`), `src/styles/tokens.css`, `src/styles/global.css`, `src/main.tsx` (import Archivo), `src/styles/retro.css` (new)
- Create: `src/components/retro/Keycap.tsx`, `src/components/retro/SectionHead.tsx`, `src/components/retro/KpiRow.tsx`, `src/components/retro/RedLoop.tsx`, `src/components/retro/Stamp.tsx`, `src/components/retro/RankedTable.tsx`, `src/components/retro/retro.test.tsx`

**Interfaces:**
- Produces: CSS variables per spec in `:root`; components
  - `Keycap({ children, onClick, primary?, type? }: ButtonHTMLAttributes & { primary?: boolean })`
  - `SectionHead({ index, title, note }: { index: string; title: string; note?: string })` — number chip + title + right note, 1.5 px ink bottom rule.
  - `KpiRow({ items }: { items: { label: string; value: string; accent?: boolean }[] })` — grid of condensed numbers with labels.
  - `RedLoop({ children }: { children: ReactNode })` — inline SVG hand-drawn red loop around content (decorative, aria-hidden).
  - `Stamp({ children, tone?: 'red' | 'ink' })` — small rotated bordered stamp.
  - `RankedTable({ caption, columns, rows, expandable }: { caption: string; columns: string[]; rows: { label: string; value: string; share?: number }[]; expandable?: boolean })` — shows 5 rows, "Show all N" toggles all; bar cell when share given.

- [ ] **Step 1:** Write failing tests: SectionHead renders chip/title/note; KpiRow renders values with tabular-nums class; RankedTable shows 5 then all on expand, aria-expanded toggles; RedLoop is aria-hidden; Keycap has accessible name and primary variant class.
- [ ] **Step 2:** Run `npx vitest --run src/components/retro` — FAIL.
- [ ] **Step 3:** Implement tokens, global base (body paper/ink/Archivo 15 px/1.4, focus-visible red outline, reduced-motion reset) and the components with retro.css. Install the font package and import its variable CSS in main.tsx.
- [ ] **Step 4:** Run the focused tests and `npm run typecheck` — PASS.
- [ ] **Step 5:** Commit `feat(ui): add retro tokens and primitives`

---

### Task 2: Report section list and daily data

**Files:**
- Create: `src/components/report/sections.ts`, `src/components/report/sections.test.ts`
- Modify: `src/domain/rewind.ts` (`PeriodStats.daily: { date: string; count: number }[]`), `src/domain/statistics.ts`, `src/domain/statistics.test.ts`

**Interfaces:**
- Consumes: existing `sceneList` visibility rules in `src/components/sceneList.ts`.
- Produces:
  - `type SectionId = 'opening' | 'volume' | 'places' | 'people' | 'rhythm' | 'on-air' | 'habits' | 'moments' | 'emoji' | 'screen-time' | 'achievements' | 'archetype'`
  - `reportSections(stats: PeriodStats): { id: SectionId; index: string; title: string; note?: string }[]` — same visibility rules, titles from the spec layout, `index` zero-padded two digits recomputed after filtering.
- `PeriodStats.daily` sorted ascending by date.

- [ ] **Step 1:** Write failing tests: full stats → 12 sections with indexes 01–12 and spec titles; no activity → no on-air/screen-time and indexes renumbered; messageCount 0 → only opening, on-air (if voice), screen-time (if app), achievements, archetype; empty year → opening, achievements, archetype. `daily` contains only active days sorted ascending, counts matching messageCount sum.
- [ ] **Step 2:** Run `npx vitest --run src/components/report src/domain/statistics.test.ts` — FAIL.
- [ ] **Step 3:** Implement `reportSections` reusing the visibility logic (extract a shared predicate module or reuse sceneList and map ids/titles) and expose `daily` from the accumulator.
- [ ] **Step 4:** Run focused tests, full suite and typecheck — PASS (update fixtures that build PeriodStats).
- [ ] **Step 5:** Commit `feat(report): derive sections and daily activity`

---

### Task 3: Report shell with sticky tabs and scrollspy

**Files:**
- Create: `src/components/report/ReportPage.tsx`, `src/components/report/ReportPage.test.tsx`, `src/styles/report.css`
- Modify: `src/App.tsx` (render ReportPage instead of Recap), `src/components/PrivateInsightsView.tsx` (only navigation props if needed)
- Delete (in this task): `src/components/Recap.tsx`, `src/components/recapScenes.tsx`, `src/components/sceneList.ts`, `src/components/scenes/` (after the report renders all sections — the section components are placeholders in this task and filled in Tasks 4–6)

**Interfaces:**
- Consumes: `reportSections`, primitives.
- Produces: `ReportPage({ stats, archetype, mascot, onMascotChange, warnings, activityStream, onOpenStudio, onOpenPrivate }: Props)` with the same data props the old Recap took; `data-motion="reduced|full"` on the root; a `.report-tabs` sticky bar and `<section id={`report-${id}`}>` wrappers.
- Section bodies live in `src/components/report/sections/` with a shared `SectionProps { stats, archetype?, mascot?, onMascotChange?, onOpenPrivate?, onOpenStudio? }`.

- [ ] **Step 1:** Write failing tests: tabs list visible sections only with correct labels; each section wrapper exists in order; clicking a tab calls scrollIntoView (instant when reduced motion); the active tab has aria-current; opening has the warnings expandable note (M2 behaviour kept).
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement the shell with IntersectionObserver scrollspy (fallback: first tab active), sticky masthead/tab bar, and placeholder section components (each renders SectionHead only). App renders ReportPage; private/studio navigation unchanged.
- [ ] **Step 4:** Run focused tests, full suite (delete or replace old Recap/scene tests) and typecheck — PASS.
- [ ] **Step 5:** Commit `feat(report): replace paged recap with continuous report`

---

### Task 4: Charts and the Rhythm section

**Files:**
- Create: `src/components/report/charts/MonthlyBars.tsx`, `HourWave.tsx`, `WeekdayGrid.tsx`, `YearHeatmap.tsx`, `chartUtils.ts`, `charts.test.tsx`
- Create: `src/components/report/sections/RhythmSection.tsx`

**Interfaces:**
- Consumes: `stats.monthly` (12), `stats.hourly` (24), `stats.weekdays` (7, Monday first), `stats.daily`, `stats.year`.
- Produces:
  - `MonthlyBars({ values }: { values: number[] })` — 12 bars with month labels.
  - `HourWave({ values }: { values: number[] })` — 24-hour SVG waveform with peak hour marked.
  - `WeekdayGrid({ values }: { values: number[] })` — 7 rows Mon–Sun with bars.
  - `YearHeatmap({ year, daily }: { year: number; daily: { date: string; count: number }[] })` — GitHub-style 7×53 grid, red intensity 5 steps, empty days `tint`.
  - All charts: `role="img"` + accessible label summarising data, and hover/focus tooltips (`<g tabIndex={0}>` per data point, tooltip with exact value and label).

- [ ] **Step 1:** Write failing tests: heatmap renders every day of the year (365 for 2025, 366 for 2024), Jan 1 in the right weekday row/column, zero days use tint, tooltip text includes date and exact count; HourWave labels the peak hour; MonthlyBars labels months and has text alternatives; tooltips are focusable.
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement charts and the Rhythm section (wave + weekday + heatmap) in the retro style.
- [ ] **Step 4:** Run focused tests and typecheck — PASS.
- [ ] **Step 5:** Commit `feat(report): add svg charts and rhythm section`

---

### Task 5: Data sections — opening, volume, places, people, on air, habits, moments, emoji, screen time

**Files:**
- Create: `src/components/report/sections/` — `OpeningSection.tsx`, `VolumeSection.tsx`, `PlacesSection.tsx`, `PeopleSection.tsx`, `OnAirSection.tsx`, `HabitsSection.tsx`, `MomentsSection.tsx`, `EmojiSection.tsx`, `ScreenTimeSection.tsx`, `sections.test.tsx`
- Modify: `src/styles/report.css`

**Interfaces:**
- Consumes: primitives, `PeriodStats` fields, `SectionProps`.
- Content per spec layout:
  - Opening: KPI row (messages, active days, voice hours if known, reactions if known) + archetype title preview + warnings note; no giant hero.
  - Volume: MonthlyBars + facts (words, characters, attachments, average words, longest streak).
  - Places: two RankedTables (servers, conversations) + split strips for messages and voice.
  - People: sidekick panel (name + raw parts), crew roster RankedTable, splits.
  - On air: voice KPI (hours, days, night share), programme RankedTable (top places by minutes), longest call Stamp, "on air" stamp.
  - Habits: question/laugh/caps/link/GIF counts as KPI or table, length bucket histogram (reuse MonthlyBars-style small bars), top 5 domains RankedTable, most-mentioned person.
  - Moments: first/last message facts, peak hour, longest silence as a small timeline with dates.
  - Emoji: two ranked columns (message emoji, reactions when known).
  - Screen time: opens, session time, device split, community counters (unknown shown as "unknown").

- [ ] **Step 1:** Write failing tests per section: renders its key numbers with en-GB formatting; null activity parts show "unknown" or hide; People hides voice split when null; Moments shows the silence timeline dates; Habits shows all 5 domains and most-mentioned; long-name fixture (40+ chars) renders without layout-specific assertions breaking (assert presence, not layout).
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement the sections reusing existing copy where sensible, in the retro layout.
- [ ] **Step 4:** Run focused tests, full suite, typecheck — PASS.
- [ ] **Step 5:** Commit `feat(report): add data sections`

---

### Task 6: Achievements and archetype sections

**Files:**
- Create: `src/components/report/sections/AchievementsSection.tsx`, `ArchetypeSection.tsx`, tests in `sections.test.tsx`
- Modify: `src/styles/report.css`, `src/domain/mascot.ts` (palettes remapped to retro: paper/ink/red/amber/green), `src/components/mascot/*.tsx` (editor styling only if needed)

**Interfaces:**
- Consumes: existing `Mascot`, `MascotEditor`, `deriveArchetype` results.
- Achievements: stamp grid with unlocked (red/ink stamp) vs locked (hair, muted) and progress `progress/target`.
- Archetype: mascot + editor + explainers + "What Discord knows" and "Open Card Studio" Keycap buttons + unlock hint when the selected year has no activity.

- [ ] **Step 1:** Write failing tests: unlocked vs locked states; progress shown; unlock hint only when activityStream null or stats.activity null; both buttons call their handlers; mascot editor still changes config.
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement; remap `MASCOT_PALETTES` to retro values (paper body, ink outline, red/amber/green accents) without changing MascotConfig types or editor options.
- [ ] **Step 4:** Run focused tests, full suite, typecheck — PASS.
- [ ] **Step 5:** Commit `feat(report): add achievements and archetype sections`

---

### Task 7: Landing and private screen restyle

**Files:**
- Modify: `src/components/Landing.tsx`, `src/styles/landing.css`, `src/components/PrivateInsightsView.tsx`, `src/styles/private.css`, `src/components/ImportDropzone.tsx` (keycap ZIP button), `src/components/ProgressView.tsx` (retro progress), related tests

**Interfaces:**
- Landing: masthead + condensed hero with RedLoop around "signal", mascot on a paper broadcast ticket, keycap "Choose ZIP", demo link, sample report strip (mini KPI row + heatmap preview from demo data), footer. No floating blue poster.
- Private: dense report page (same masthead/tabs style is not required; back buttons stay), spend/counter tables in retro `.tt` style, trait chips, notices.

- [ ] **Step 1:** Write failing tests: landing shows hero, keycap ZIP button, demo link, no old poster class; private renders tables and trait groups with new classes; demo notice still present only for demo.
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Implement restyle.
- [ ] **Step 4:** Run focused tests, full suite, typecheck — PASS.
- [ ] **Step 5:** Commit `feat(ui): restyle landing and private screen`

---

### Task 8: Card Studio and card compositions restyle

**Files:**
- Modify: `src/export/cardOptions.ts` (palettes → paper/ink/red/amber), `src/components/studio/cards.tsx`, `src/components/studio/CardStudio.tsx`, `src/styles/cards.css`, `src/styles/studio.css`, `src/components/studio/CardStudio.test.tsx`, `src/export/cardOptions.test.ts`, `src/export/png.test.ts`

**Interfaces:**
- `StudioPalette = 'paper' | 'ink' | 'red' | 'amber'` with `CARD_PALETTES` retro values; template ids and `availableTemplates` unchanged.
- Compositions per spec (ticket, timetable waveform, route map, timetable report, programme schedule, roster).

- [ ] **Step 1:** Write/adjust failing tests: palette ids updated; every available template × format renders with no real names when names off (existing sweep kept); no private sentinel in cards or ZIP (existing tests kept); PNG dimensions unchanged.
- [ ] **Step 2:** Run — FAIL.
- [ ] **Step 3:** Redraw the six compositions and the studio chrome in retro style; keep the export pipeline untouched.
- [ ] **Step 4:** Run focused tests, full suite, typecheck — PASS.
- [ ] **Step 5:** Commit `feat(studio): redraw cards in retro style`

---

### Task 9: Browser tests, visual review and cleanup

**Files:**
- Modify: `e2e/demo.spec.ts`, `README.md`
- Delete: `src/styles/recap.css`, leftover scene files if any

**Interfaces:**
- e2e: offline demo journey exports truthful PNG; report tabs navigate and show all demo sections at desktop and mobile without horizontal overflow; no document-level assertion of "no scroll" (the report is long by design); reduced-motion instant tab jumps; private screen reachable; On air/Crew overflow checks kept; real-ZIP fixture still imports.
- Run `npm run dev`/preview and capture screenshots of landing, every report section at 1440×1000 and 390×844, private screen, and all six cards in three formats; review and fix visual defects.

- [ ] **Step 1:** Update e2e to the report model and run `npm run build && npm run test:e2e` — PASS.
- [ ] **Step 2:** Screenshot review; fix issues; commit `test(e2e): cover the retro report`.
- [ ] **Step 3:** Full gate `npm test -- --run && npm run typecheck && npm run build && npm run test:e2e && npm audit` — PASS; update README visuals description; commit `docs: describe the retro report`.
