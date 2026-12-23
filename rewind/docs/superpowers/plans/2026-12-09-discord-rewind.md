# Discord Rewind Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Build a polished, private browser-only Discord recap with truthful package statistics, a cinematic story, customizable mascot and multi-format social card exports.

**Architecture:** A React/TypeScript SPA keeps imported data in memory, analyzes package entries in a Web Worker and passes only aggregates into the UI. Pure statistics/archetype modules feed both the demo and real imports; inline SVG and fixed-size offscreen DOM scenes provide local PNG/ZIP downloads.

**Tech Stack:** React, TypeScript, Vite, Vitest, React Testing Library, Playwright, @zip.js/zip.js, Papa Parse, html-to-image, bundled Bricolage Grotesque and DM Sans.

**Spec:** `docs/superpowers/specs/2026-12-09-discord-rewind-design.md`

## Global Constraints

- Never upload imported data or fetch remote content at runtime; bundle fonts and artwork.
- Never fabricate unavailable voice/game metrics or expose raw message content to UI/export.
- All product copy and actionable errors are Slovak.
- Respect mobile layout, keyboard operation, visible focus and reduced motion.
- Do not copy Discord Checkpoint artwork, Discord's logo or an existing mascot.
- No git mutations are part of this plan.

## Review Focus

- Quoted/multiline CSV and differently cased JSON keys must not shift or discard messages; covered by parser equivalence and quoted CSV tests in Task 2.
- Partial packages without profile, analytics or readable channel names must still work; covered by partial-package tests in Task 2 and sparse-data UI tests in Task 3.
- Empty years and a single message must not divide by zero or generate impossible streaks; covered by aggregation edge tests in Task 1.
- Privacy mode must affect every template and downloaded file, not only the preview; covered by redaction tests in Task 5 and browser download checks in Task 6.
- Fonts and canvas export must not depend on network/CORS; covered by production asset inspection and offline browser export in Task 6.

---

### Task 1: Statistics, archetypes and demo domain

**Files:**
- Create: `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html`, `src/domain/rewind.ts`
- Create: `src/domain/statistics.ts`, `src/domain/archetypes.ts`, `src/domain/demo.ts`
- Test: `src/domain/statistics.test.ts`, `src/domain/archetypes.test.ts`, `src/domain/demo.test.ts`

**Interfaces:**
- Produces: `RewindMessage`, `ChannelMeta`, `PeriodStats`, `AnalysisResult`, `ArchetypeResult`, `Achievement`, `CardFormat` domain types.
- Produces: `aggregateMessages(messages: RewindMessage[], channels: Map<string, ChannelMeta>, profile: Profile): PeriodStats` and `deriveArchetype(stats: PeriodStats): ArchetypeResult`.
- Produces: `createDemoAnalysis(): AnalysisResult` with at least two selectable years.

- [ ] **Step 1: Scaffold the React/TypeScript/Vite test environment and define domain types.** Include scripts `dev`, `build`, `typecheck`, `test` and `test:e2e`; no runtime network URLs. Define normalized message fields `(id, timestamp, contents, attachments, channelId)`, stats collections and explicit unavailable analytics fields.
- [ ] **Step 2: Write failing aggregation tests.** Assert exact counts for messages/words/attachments, Unicode-aware emoji extraction including `<a:name:id>`, active-day/longest-streak calculations in local dates, all 24 hourly buckets, top server/DM labeling and zero-message/one-message behavior. Write archetype tests for deterministic results, each rule branch, level bounds and achievable locked/unlocked achievements.
- [ ] **Step 3: Run tests and verify the expected failure.** Run `npm test -- --run src/domain`; expect missing implementation errors.
- [ ] **Step 4: Implement pure aggregation and archetype derivation.** Use one-pass accumulation where practical; sort ranked collections deterministically by count then stable label/id. Never retain or return message contents. Add `explainers` to the archetype result referencing measured traits.
- [ ] **Step 5: Implement and verify deterministic demo analysis.** Demo includes realistic channels, nighttime activity, emojis and enough contrast for every studio visual. Run `npm test -- --run src/domain`; expect PASS.

### Task 2: Discord package reader and worker analysis

**Files:**
- Create: `src/import/packageTypes.ts`, `src/import/parsePackage.ts`, `src/import/csvMessages.ts`
- Create: `src/import/browserPackageReader.ts`, `src/workers/package.worker.ts`, `src/import/importClient.ts`
- Test: `src/import/parsePackage.test.ts`, `src/import/csvMessages.test.ts`

**Interfaces:**
- Consumes: `aggregateMessages`, `AnalysisResult` from Task 1.
- Produces: `PackageEntry { path: string; text(): Promise<string>; bytes(): Promise<Uint8Array> }`.
- Produces: `parsePackage(entries: PackageEntry[], onProgress?: (stage: ImportProgress) => void): Promise<AnalysisResult>`; analysis groups all results by year and never returns raw messages.
- Produces: browser client `analyzeDiscordZip(file: File, signal: AbortSignal, onProgress: ProgressCallback): Promise<AnalysisResult>`.

- [ ] **Step 1: Write failing legacy/current fixture tests.** In-memory entries model `account/user.json`, `messages/index.json`, `channel.json` and equivalent JSON/CSV messages. Test case-insensitive paths, both `Contents`/`contents`, quoted commas and multiline CSV, Unicode/invalid timestamps, relationship labels, local avatar data and partial packages without analytics/profile.
- [ ] **Step 2: Write failing malformed-package tests.** Invalid ZIP/JSON and packages without any messages must reject with a stable error code that the UI can translate into Slovak. Missing optional files must warn rather than reject. Assert no `contents`, email or account token appears in `AnalysisResult`.
- [ ] **Step 3: Run tests and verify failure.** Run `npm test -- --run src/import`; expect missing parser exports.
- [ ] **Step 4: Implement normalized entry parsing.** Find entries by normalized suffix, parse JSON arrays and Papa Parse CSV with header detection, group normalized messages by valid year and use Task 1 aggregation. Ignore unknown analytics rather than estimating hours; report recognized coverage/warnings.
- [ ] **Step 5: Implement ZIP/worker boundary and cancellation.** Read entries with @zip.js inside a dedicated worker, surface staged progress, terminate on abort and revoke temporary object/data URLs on replacement. Run `npm test -- --run src/import` and `npm run typecheck`; expect PASS.

### Task 3: Application shell, landing and truthful import flow

**Files:**
- Create: `src/main.tsx`, `src/App.tsx`, `src/state/useRewind.ts`
- Create: `src/components/Landing.tsx`, `src/components/ImportDropzone.tsx`, `src/components/ProgressView.tsx`, `src/components/PeriodPicker.tsx`
- Create: `src/styles/tokens.css`, `src/styles/global.css`, `src/styles/landing.css`
- Test: `src/components/ImportDropzone.test.tsx`, `src/App.test.tsx`

**Interfaces:**
- Consumes: `analyzeDiscordZip`, `createDemoAnalysis`, domain types.
- Produces: application phases `landing | importing | recap | studio` and selected `year`, `archetype`, `avatar`, `privacy` state; raw `File` never enters persistent storage.

- [ ] **Step 1: Write failing interaction tests.** Assert picker/drop accepts ZIP only, demo opens a populated recap, invalid package shows an actionable Slovak error and retry, period selection updates visible totals, and reload does not restore imported stats.
- [ ] **Step 2: Run component tests and verify failure.** Run `npm test -- --run src/components src/App.test.tsx`; expect missing component exports.
- [ ] **Step 3: Build app state and import views.** Add the asymmetric radio-console landing, local-processing explanation, export instructions, progress/cancel, year picker and an independent-project disclaimer. Bundle local fonts and implement the planned tokens/type scale.
- [ ] **Step 4: Make the flow resilient and accessible.** Drag states are not color-only, dropzone is a real button/input, errors use `role=alert`, cancellation returns cleanly and sparse data receives an explicit empty state.
- [ ] **Step 5: Verify.** Run `npm test -- --run src/components src/App.test.tsx` and `npm run typecheck`; expect PASS.

### Task 4: Cinematic recap and original mascot editor

**Files:**
- Create: `src/components/Recap.tsx`, `src/components/recapScenes.tsx`
- Create: `src/components/mascot/Mascot.tsx`, `src/components/mascot/MascotEditor.tsx`, `src/domain/mascot.ts`
- Create: `src/styles/recap.css`, `src/styles/mascot.css`
- Test: `src/components/Recap.test.tsx`, `src/components/mascot/MascotEditor.test.tsx`, `src/domain/mascot.test.ts`

**Interfaces:**
- Consumes: selected `PeriodStats`, `ArchetypeResult`, app navigation and privacy state.
- Produces: `MascotConfig`, `defaultMascotFor(archetype, seed): MascotConfig` and `<Mascot config decorative? />` as pure inline SVG.

- [ ] **Step 1: Write failing scene/mascot tests.** Cover next/previous/swipe-equivalent buttons, arrow keys, progress, skip, reduced-motion behavior and no nonexistent metrics. Assert customization controls update SVG attributes, archetype defaults are deterministic and controls have accessible names.
- [ ] **Step 2: Run tests and verify failure.** Run `npm test -- --run src/components/Recap.test.tsx src/components/mascot src/domain/mascot.test.ts`; expect missing exports.
- [ ] **Step 3: Implement the seven recap scenes.** Concentrate animation in opening/reveal and user-triggered transitions; add fixed progress navigation and direct studio actions. Data illustrations must be actual SVG representations of selected-period values.
- [ ] **Step 4: Implement mascot and editor.** Provide body, eyes, mouth, antenna, accessory, palette and backdrop choices; make the avatar visually dominant and use no external images. Explain archetype derivation in plain Slovak.
- [ ] **Step 5: Verify.** Run focused tests and typecheck; expect PASS.

### Task 5: Card Studio, privacy and deterministic exports

**Files:**
- Create: `src/components/studio/CardStudio.tsx`, `src/components/studio/cards.tsx`, `src/components/studio/ExportSurface.tsx`
- Create: `src/export/cardOptions.ts`, `src/export/png.ts`, `src/export/zip.ts`
- Create: `src/styles/studio.css`, `src/styles/cards.css`
- Test: `src/export/cardOptions.test.ts`, `src/components/studio/CardStudio.test.tsx`

**Interfaces:**
- Produces: `CardTemplateId = 'portrait' | 'frequency' | 'orbit' | 'report'` and `CardOptions { template, format: 'story' | 'portrait' | 'square', palette, showNames, avatar }`.
- Produces: fixed pixel dimensions `story=1080×1920`, `portrait=1080×1350`, `square=1080×1080`.
- Produces: `exportCardPng(element, options): Promise<Blob>` and `exportCardsZip(records): Promise<Blob>` with sanitized deterministic Slovak-free filenames.

- [ ] **Step 1: Write failing option/privacy/studio tests.** Assert exact dimensions, safe filenames, all four template options, all three formats, per-card privacy propagation and exports using selected period statistics. Verify hidden names become neutral labels in every template.
- [ ] **Step 2: Run tests and verify failure.** Run `npm test -- --run src/export src/components/studio`; expect missing exports.
- [ ] **Step 3: Implement Card Studio and four distinct compositions.** Build contact-sheet selection, palette/format/privacy controls and responsive preview. Use the selected stats and mascot without message text or remote resources.
- [ ] **Step 4: Implement fixed-size PNG and multi-card ZIP downloads.** Render an offscreen export surface at target dimensions, embed local styles/fonts, await image/font readiness, revoke URLs and handle renderer failures with actionable UI feedback.
- [ ] **Step 5: Verify focused tests, typecheck and production build.** Expect all to PASS and `dist` to contain local font/assets only.

### Task 6: End-to-end verification and visual correction

**Files:**
- Create: `playwright.config.ts`, `e2e/demo.spec.ts`, `README.md`
- Modify: only styles/components needed to correct observed browser defects.

**Interfaces:**
- Consumes: complete application and demo path.
- Produces: reproducible run/test instructions and screenshots in ignored test output, not imported user data.

- [ ] **Step 1: Add a failing browser smoke test for the complete demo journey.** Open demo, traverse recap, customize mascot, select each template/format, toggle privacy and download one PNG. Verify downloaded signature/dimensions and absence of remote requests.
- [ ] **Step 2: Run the smoke test and use any failure to correct the export flow.** Run `npm run test:e2e`; initial failure must be investigated rather than bypassed.
- [ ] **Step 3: Perform desktop/mobile visual review.** Capture landing, recap, mascot editor and all four cards at desktop and 390px mobile; inspect actual images for clipping, accidental generic-card repetition, contrast, overflow and weak hierarchy. Make minimal visual corrections.
- [ ] **Step 4: Test resilience and accessibility paths.** Cover reduced motion, keyboard-only flow, invalid fixture package and offline-after-load operation. Test malformed CSV/JSON via unit fixtures from Task 2.
- [ ] **Step 5: Document and run final gates.** README explains requesting a Discord package, `npm install`, `npm run dev`, truth/limitations, privacy and browser support. Run `npm test -- --run`, `npm run typecheck`, `npm run build`, `npm run test:e2e`; record actual PASS results before calling the work complete.
