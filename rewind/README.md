# Discord Rewind

Your year. Your signal. A private, retro-styled year-in-review built from your official Discord Data Package — running entirely in your browser. No account, no backend, no uploads.

![Discord Rewind landing](docs/assets/landing.png)

[![CI](https://github.com/xhyrom/year/actions/workflows/ci.yml/badge.svg)](https://github.com/xhyrom/year/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-c8102e.svg)](LICENSE)

## Why

Discord Checkpoint has broken statistics and ignores group DMs. Rewind reads the real export and shows only reproducible numbers: messages, voice time, reactions, app sessions, people, places and rhythms — wrapped in a printed-timetable look with a customizable mascot and shareable cards.

## Features

- **Continuous report** with up to 12 numbered sections and sticky tabs: volume, places, people, rhythm, on air, habits, moments, emoji, screen time, achievements and archetype
- **Real SVG charts**: messages by month, a 24-hour curve, weekdays and a calendar of every day of the year — with mouse, touch and keyboard tooltips
- **People done right**: a sidekick computed from DMs, mentions *and group chats*, plus your crews and message/voice splits
- **Activity stats** from `Activity/analytics` (or `reporting`): voice hours from actual call durations, app opens, session time, reactions, servers joined, slash commands, edits
- **Archetypes, achievements and an original SVG mascot** you can customize
- **Six print-style cards** (including On air and Crew) in **9:16, 4:5 and 1:1**, downloadable as PNG or a ZIP bundle
- **What Discord knows**: a private screen with spending, counters, age signals, ad traits and account counts — never exported
- Anonymous labels by default; real names only when you opt in
- A complete fictional demo, keyboard navigation, reduced motion and mobile layouts

![The Rhythm section](docs/assets/report.png)

## Quick start

Requires **Node.js 22.13+** (Node 24 recommended) and npm.

```bash
git clone https://github.com/xhyrom/year.git
cd year/rewind
bun install
bun run dev
```

Open the address Vite prints, drop in your ZIP, or click **Launch demo**.

<details>
<summary>Get your Discord Data Package</summary>

1. In Discord, open **User Settings → Data & Privacy**.
2. Choose **Request all of my data** and select **JSON**.
3. When Discord emails you the package, download the original ZIP and drop it into Rewind. No need to unzip.

Include activity data if you want voice time, reactions and app sessions. Those sections stay hidden (never zero) when the data is missing.

</details>

## Deploy

It's a static React + Vite app with no server-side component:

```bash
bun install
bun run build
```

Publish the generated **`dist/`** directory on any static host (Vercel, Netlify, GitHub Pages…). Build command `bun run build`, output `dist`, Node 22.13+ or 24. No environment variables, API keys or runtime services.

### Cloudflare Workers Static Assets

The repo includes `wrangler.jsonc` with `assets.directory = "./dist"` and SPA not-found handling. Deploy with:

```bash
bunx wrangler login   # once
bun run deploy        # builds, then wrangler deploy
```

Wrangler serves the files as static assets on your `workers.dev` subdomain or a custom domain. There is no Worker script and no server-side code; everything still runs locally in the visitor's browser.

## What the metrics mean

- Only **your sent messages** count; other people's messages and deleted content aren't in the export.
- Voice time uses the `duration` Discord records when you leave a call, with join/leave pairing as a fallback. No estimates.
- Late night means **22:00–05:59** in the analyzing device's local timezone.
- A streak is the longest run of calendar days with at least one message.
- Sidekick scores DMs, calls and mentions, with group-chat activity split among members. It says who *you* contacted, never who replied.
- Archetypes, levels and rarity are playful interpretations, not science or global rankings.
- Game time and other unavailable values are **never invented**.

## Privacy

Message content becomes aggregate metrics in a Web Worker; components and cards never receive it. Nothing is uploaded, persisted or sent to Discord's CDN. Refresh clears everything. The private **What Discord knows** screen is structurally separate from the card renderer, and names-off mode replaces profile, server, conversation and people labels everywhere, including ZIP exports.

## Development

```bash
bun run test --run   # unit and component tests
bun run typecheck
bun run build
bun run test:e2e    # Playwright, uses installed Chrome
bun audit
```

The browser suite covers real and broken ZIP imports, the demo journey offline, report tabs on desktop and mobile, reduced motion, keyboard focus, PNG dimensions, long names and privacy.

- `src/domain/` — pure aggregation, archetypes, demo, mascot
- `src/import/` + `src/workers/` — streaming Discord ZIP processing
- `src/components/` — landing, report, private screen, Card Studio
- `src/export/` — dimensions, anonymisation, PNG and ZIP
- `e2e/` — real browser verification

Design docs, plans and decision logs live in `docs/superpowers/`.

## Contributing

Issues and pull requests are welcome — see [CONTRIBUTING.md](../../CONTRIBUTING.md). If you like the project, a ⭐ helps :D

## License

[MIT](../../LICENSE) © 2026 xhyrom. Independent project, not affiliated with Discord Inc.
