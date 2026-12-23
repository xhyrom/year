# year

A monorepo of yearly projects — small apps that sum up a year of something. Everything here runs locally and respects your data.

[![CI](https://github.com/xhyrom/year/actions/workflows/ci.yml/badge.svg)](https://github.com/xhyrom/year/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-c8102e.svg)](LICENSE)

## Projects

| App | What it does | Status |
| --- | --- | --- |
| [**Discord Rewind**](rewind) | Your year. Your signal. A private, retro-styled year-in-review built from your Discord Data Package, entirely in the browser. | Ready |

![Discord Rewind](rewind/docs/assets/landing.png)

## Layout

```
  rewind/           Discord Rewind app, tests, docs and design history
  discord/          your Discord bot (countdown) — its own project
docs/               shared notes (when there is something to share)
```

Each app has its own README, package.json and tests. Root scripts forward to Discord Rewind for convenience:

```bash
bun install        # installs all workspaces
bun run dev        # start Discord Rewind
bun run test       # unit tests
bun run typecheck
bun run build
bun run test:e2e
```

Or work inside the app directly:

```bash
cd rewind
bun run dev
```

## Principles

- **Local first.** No accounts, backends or uploads unless a project explicitly says so.
- **Real data only.** No invented metrics; missing data is unknown, not zero.
- **Playful, not generic.** Each project gets its own visual voice.
- **English UI and docs**, Conventional Commits, tests before merge.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the app's own README. New yearly apps are welcome: put them in `<name>/`, add them to the table above and keep the root CI green.

## License

[MIT](LICENSE) © 2026 xhyrom. Discord Rewind is an independent project, not affiliated with Discord Inc.
