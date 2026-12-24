# year

Simple monorepo for my yearly projects.

### Projects

- **[rewind](rewind)** — your year. your signal. a retro-styled Discord year-in-review that runs entirely in your browser
- **[discord](discord)** — simple discord bot for countdown(s)
- **[www](www)** — web workspace

### Requirements

[bun](https://bun.sh) is required for development. The easiest way to get it is the [official installer](https://bun.sh/docs/installation)

### How to run?

```bash
git clone https://github.com/xhyrom/year.git
cd year
bun install
bun run dev
```

This starts Discord Rewind. Drop in your Discord Data Package ZIP, or click **Launch demo**.

<details>
<summary>Development</summary>

Work on a specific project:

```bash
cd rewind
bun install
bun run dev
```

Useful commands (from the root):

```bash
bun run test        # unit and component tests
bun run typecheck
bun run build
bun run test:e2e    # Playwright, uses installed Chrome
bun audit
```

Each project has its own README with more details.

</details>
