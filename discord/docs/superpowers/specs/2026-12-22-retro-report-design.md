# Discord Rewind — retro report redesign

Supersedes the visual parts of the 2026-12-09 and 2026-12-14 specs. Data, privacy and import behaviour stay as built (including the real-package fixes in `5376406`). Owner's direction: "retro, more like zeleznik.xhyrom.dev and anoma.ly/hex/annotate, interactive, rework reports and statistics".

## Intent

The current cinematic recap feels unfinished: huge headlines, little data per scene, empty space, brutalist offset shadows, and a progress rail that hides what each scene is. The owner wants the whole app rebuilt visually as a retro, dense, interactive report. References: Železník's printed-timetable look (paper, ink, red accent, condensed type, tabular numbers, hairline rules) and Hex Annotate's playful touches (hand-drawn marks, keycap buttons, small interactive surprises).

## Goals

- One coherent retro visual system across landing, recap, private screen and Card Studio.
- Replace the paged recap with a **continuous report** with a sticky section tab bar. All data stays visible in one scroll; no more scenes hidden behind "Next".
- Real charts and tables instead of prose lists, with hover tooltips and expandable rankings.
- Restyle the six export card compositions in the same retro language.
- Keep it playful, not sterile: a red hand-drawn loop on the key number, an "on air" stamp, keycap primary buttons, small interactive details. Restraint: one memorable element per screen.
- Everything stays local, private, keyboard accessible, reduced-motion aware and usable on mobile.

## Non-goals

- No new data sources or statistics beyond the small derived additions listed below.
- No dark/neon theme, no gradients as decoration, no generic rounded SaaS cards, no glassmorphism.
- No WebGL/canvas art framework; charts are inline SVG.

## Visual system

### Color (from Železník)

- `paper` `#fbfbf7` — page background.
- `sheet` `#ffffff` — panels, tables, charts.
- `ink` `#141414` — text and primary rules.
- `ink-2` `#4a4a46`, `muted` `#6f6c66` — secondary text.
- `hair` `#dcd7cc` — hairline borders; `tint` `#f1eee6` — hover/quiet fills.
- `signal red` `#c8102e` + `red-soft` `#fbe7ea` — the accent: active tab, key numbers, marks, errors.
- `amber` `#a85a00` + `amber-soft` `#fbefdc` — warnings, secondary series.
- `green` `#1f6a3b` + `green-soft` `#e4f1e8` — positive/secondary series.

Cobalt and butter leave the UI. Mascot palettes are remapped to ink/red/amber/green/paper so the mascot belongs to the page; existing mascot parts and editor stay.

### Type

Archivo Variable, bundled locally (`@fontsource-variable/archivo`), replaces Bricolage Grotesque. Display and numbers use `font-stretch: 68–75%`, weight 750–800, tight leading; body uses Archivo at normal width, 15 px/1.4. All figures use `font-variant-numeric: tabular-nums`. Headline scale tops out around 2.6 rem in the report (no more viewport-filling type); key KPI numbers may reach 4 rem condensed. Sentence case, no all-caps eyebrows; small labels are plain muted text, sometimes in a bordered "tab number" chip like Železník's `.tabno`.

### Layout

Masthead: wordmark `re/wind` (red slash), year picker, "New import", 3 px ink bottom rule. Under it a scrollable tab bar of report sections with the active tab underlined in red.

The recap is one long page (max-width 1480 px) of numbered sections:

```
01 Your year on air      KPI row: messages · active days · voice · reactions
02 Volume                messages by month (bars) + words/characters/attachments facts
03 Places                top servers & conversations (tables with bars) + split strips
04 Your people           sidekick panel + crew roster + message/voice splits
05 Rhythm                24-hour waveform + weekday grid + year heatmap calendar
06 On air                voice hours KPI + programme table + longest call
07 Habits                questions/laughs/caps/links/GIFs + length histogram + domains
08 Moments               first/last message, peak hour, longest silence timeline
09 Emoji & reactions     two ranked columns
10 Screen time           app opens, time in app, devices, community counters
11 Achievements          stamp grid
12 Archetype             mascot editor + explainers + links to private & studio
```

Conditional sections hide when their data is missing (same rules as the old scene list); tabs only list visible sections. Each section has a `.section-head` with number chip, title, and a quiet right-hand note. Desktop uses two-column grids (1.45fr / 1fr); mobile stacks.

Landing gets the same treatment: masthead, condensed hero, a red hand-drawn loop around "signal", the mascot on a paper "broadcast ticket", keycap ZIP button, demo link, and a sample report strip instead of the floating blue poster.

The private screen becomes a dense "What Discord knows" report page (spend/counter tables, age/account fact grids, trait chips) with the stays-on-screen notice and demo notice.

### Interactivity

- Sticky tabs with scrollspy; clicking scrolls to the section (instant under reduced motion).
- SVG charts with hover/focus tooltips: monthly bars, 24-hour waveform, weekday grid, and a new **year heatmap calendar** (GitHub-style, red intensity) from daily counts.
- Ranked tables expand from top 5 to all rows ("Show all 10").
- Small playful touches: a red hand-drawn loop (SVG path) around the hero word and the archetype's key stat, an "on air" stamp on the On air section, keycap primary buttons, and a tiny underline that follows the active tab.
- No autoplay motion loops; transitions are short and user-triggered.

### Derived data needed

`PeriodStats.daily: { date: string; count: number }[]` (already accumulated internally) for the heatmap. Nothing else new.

## Cards

The six compositions keep their concepts and formats (story/portrait/square, exact PNG sizes) but are redrawn as retro print: paper background, ink frames, condensed display type, red registration marks, mascot as a stamp.

- **Signal portrait** → collectible broadcast ticket with mascot and archetype.
- **Frequency** → 24-hour timetable waveform.
- **Orbit** → route-map of top places around the mascot.
- **Field report** → dense timetable summary.
- **On air** → programme schedule (voice hours, longest call, top place).
- **Crew** → roster: sidekick headline and crew table.

Palettes become `paper`, `ink`, `red`, `amber` instead of cobalt/paper/butter/coral. Names-off anonymisation and PNG export pipeline are unchanged.

## Approaches

- **Chosen: retro continuous report.** Directly follows the owner's references, fixes the emptiness and navigation problems, and reuses all existing data and components' logic.
- **Rejected: keep the paged recap and only restyle it.** Cheaper, but keeps the structural problems (hidden data, empty scenes).
- **Rejected: dark cinematic.** Conflicts with the chosen references and risks a generic neon look.

## Acceptance criteria

- All report sections, landing, private screen and studio use the new tokens; no cobalt/butter UI left.
- Every chart has text alternatives and keyboard-focusable tooltips.
- Report works at 1440 px and 390 px without horizontal overflow; sticky tabs work with keyboard.
- All six cards render in the new style at exact PNG dimensions with no overflow, names-off anonymisation still proven by tests.
- Existing unit tests updated where they assert old copy/scene model; new tests for the heatmap data and section list.
- `npm test -- --run`, typecheck, build, Playwright and `npm audit` pass; screenshots reviewed on desktop and mobile.

## Left to the builder

Exact SVG chart geometry, hand-drawn loop path, stamp styling, section copy, and how the mascot palettes map per archetype.
