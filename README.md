# Discord Rewind

A private, visual year-in-review built from an official Discord Data Package. It runs entirely in the browser: no account, backend, analytics or ZIP uploads. The full interface is in English.

## Features

- One continuous report in up to twelve numbered sections, with sticky tabs that follow your position; People, On air, Habits, Moments and Screen time appear when the export has the data for them
- Charts and ranked tables: messages by month, a 24-hour curve, weekdays and a calendar of every day of the year, all readable by mouse, touch, keyboard and screen reader
- Message statistics for every year available in the export
- Top conversations, servers, emoji, daily/monthly rhythms and activity streaks
- Deterministic archetype, level, rarity and achievements
- Original customizable SVG mascot
- Six print-style card designs in Card Studio, on paper, ink, red or amber stock, including **On air** (voice) and **Crew**
- **9:16 (1080×1920), 4:5 (1080×1350) and 1:1 (1080×1080)** PNG downloads
- Card ZIP bundle download
- Anonymous labels by default, with an option to show real names
- A private **What Discord knows** screen that stays out of cards and downloads
- Complete fictional demo with no import required
- Keyboard navigation, reduced motion and mobile layouts

## Look

Rewind looks like a printed timetable: off-white paper, black ink, hairline rules and one signal red, set in condensed Archivo with aligned figures. Small print-shop touches (a hand-drawn loop, stamps, keycap buttons, registration marks on the cards) keep it playful. Colours are defined in `src/styles/tokens.css`. The font is bundled, and the charts are plain inline SVG.

## Run locally

Requires Node.js 22.13+ (Node 24 recommended) and npm.

```bash
npm install
npm run dev
```

Vite prints the local preview address.

## Deploy

The project is a static React/Vite application with no server-side component.

```bash
npm install
npm run build
```

Deploy the generated **`dist/`** directory to any static host.

Typical settings for Vercel, Netlify or another static provider:

- **Build command:** `npm run build`
- **Install command:** `npm install`
- **Publish/output directory:** `dist`
- **Node version:** 22.13+ or 24

There are no environment variables, serverless functions, API keys or runtime services to configure. Fonts and artwork are bundled locally.

## Get your Discord data

1. In Discord, open **User Settings → Data & Privacy**.
2. Choose **Request all of my data** and select **JSON**.
3. Download the original ZIP when Discord sends it and drop it into Rewind. No need to unzip.

The parser supports:

- **Messages:** current `messages.json`, legacy `messages.csv`, mixed-case paths and message keys, quoted/multiline CSV, profile data, local avatars, channel metadata and recognized relationship names.
- **Localized packages:** entries are located by path shape, so translated folder names work.
- **Activity stream:** the event file under `Activity/analytics` or `Activity/reporting`, which can be very large. It is streamed in chunks and only the event types Rewind uses are parsed. It unlocks voice time, app opens and session time, reactions, servers joined, slash commands and edits.
- **Servers:** the server list, used for names and the "servers you are in now" figure.

Large packages are processed incrementally in a dedicated Web Worker instead of retaining the entire message corpus.

Activity-based stats are **never estimated**. If the export lacks the data, the value is shown as unknown (not zero), and sections or cards that depend on it are hidden.

## What the metrics mean

- Only **your sent messages** included in the export are counted. Other people's messages and deleted content are not included.
- Emoji means Unicode and custom emoji in your message content, not reactions you received.
- Late-night activity is **22:00–05:59** in the analyzing device's local timezone.
- A streak is the longest sequence of calendar days with at least one message.
- Level, rarity and archetype are playful interpretations of your own metrics, not a scientific assessment or global ranking.
- Game time and other unavailable values are **never estimated or invented**. New metrics require reliable data in the export itself.

## What Discord knows

A separate, private screen summarizes what Discord's own data says about you: spending, notification clicks, crashes, logins, captchas, emails opened, Nitro offers shown, reports, age signals, ad traits and account counts. It is reachable from the recap and Card Studio, is never rendered into any card or downloaded file, and is dropped on refresh.

## Privacy

Message content is converted into aggregate metrics in the worker. Components and export cards do not receive raw message content. Emails, tokens, attachments and Discord CDN URLs are not passed into the recap, and no requests are made to them.

Imported data is not stored in `localStorage`; refreshing the page clears it. Export cards use the same renderer as the preview. With names disabled, profile, server and conversation labels are replaced by neutral labels across every composition and every downloaded file.

## Verification

```bash
npm test -- --run
npm run typecheck
npm run build
npm run test:e2e
npm audit
```

Browser tests use the installed Google Chrome through Playwright's `channel: chrome`. If Chrome is unavailable, install it with `npx playwright install chrome`.

The browser suite verifies:

- Real and broken ZIP imports through the Web Worker
- The complete demo journey after going offline
- Report tabs that lead to every section, on desktop and on a phone, without sideways scrolling
- Instant jumps under reduced motion and a visible focus marker for keyboard users
- All three downloaded PNG dimensions and signatures
- The card ZIP, and every card and format with very long names: no overflow, overlaps or split short names
- Name visibility and the private screen

Visual-review screenshots are written to the ignored `artifacts/` directory.

## Project structure

- `src/domain/` — pure aggregation, archetypes, demo and mascot
- `src/import/` + `src/workers/` — local Discord ZIP processing
- `src/components/` — landing, report, private screen, mascot editor and Card Studio
- `src/export/` — dimensions, privacy, PNG and ZIP
- `e2e/` — real browser verification

Independent project, not affiliated with Discord Inc. Discord Checkpoint and its visual identity are not copied.
