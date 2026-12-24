# Discord Rewind

Your year. Your signal. A retro-styled year-in-review built from your Discord Data Package, running entirely in your browser.

![Discord Rewind landing](docs/assets/landing.png)

[![CI](https://github.com/xhyrom/year/actions/workflows/ci.yml/badge.svg)](https://github.com/xhyrom/year/actions/workflows/ci.yml)

Messages, voice time, reactions, app sessions, people, places and rhythms. Sidekick counts DMs, mentions **and group chats**. Customizable mascot, achievements, archetypes and six print-style cards in 9:16, 4:5 and 1:1.

![The Rhythm section](docs/assets/report.png)

### Requirements

[Bun](https://bun.sh) is required for development. The easiest way to get it is the [official installer](https://bun.sh/docs/installation).

### How to run?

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

### Deploy

It's a static React + Vite app with no server-side component:

```bash
bun install
bun run build
```

Publish the generated **`dist/`** directory on any static host. No environment variables, API keys or runtime services.

For Cloudflare Workers Static Assets, the repo includes `wrangler.jsonc`:

```bash
bunx wrangler login   # once
bun run deploy        # builds, then wrangler deploy
```

<details>
<summary>Development</summary>

```bash
bun run test        # unit and component tests
bun run typecheck
bun run build
bun run test:e2e    # Playwright, uses installed Chrome
bun audit
```

- `src/domain/` — aggregation, archetypes, demo, mascot
- `src/import/` + `src/workers/` — streaming Discord ZIP processing
- `src/components/` — landing, report, private screen, Card Studio
- `src/export/` — dimensions, anonymisation, PNG and ZIP
- `e2e/` — real browser verification

Design docs, plans and decision logs live in `docs/superpowers/`.

</details>
