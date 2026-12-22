# year

A monorepo of yearly projects — small apps that sum up a year of something. Everything here runs locally and respects your data.

[![CI](https://github.com/xhyrom/year/actions/workflows/ci.yml/badge.svg)](https://github.com/xhyrom/year/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-c8102e.svg)](LICENSE)

## Projects

| App | What it does | Status |
| --- | --- | --- |
| [**Discord Rewind**](apps/discord-rewind) | Your year. Your signal. A private, retro-styled year-in-review built from your Discord Data Package, entirely in the browser. | Ready |

![Discord Rewind](apps/discord-rewind/docs/assets/landing.png)

## Layout

```
apps/
  discord-rewind/   React + Vite app, tests, docs and design history
docs/               shared notes (when there is something to share)
```

Each app has its own README, package.json and tests. Root scripts forward to Discord Rewind for convenience:

```bash
npm install        # installs all workspaces
npm run dev        # start Discord Rewind
npm test           # unit tests
npm run typecheck
npm run build
npm run test:e2e
```

Or work inside the app directly:

```bash
cd apps/discord-rewind
npm run dev
```

## Principles

- **Local first.** No accounts, backends or uploads unless a project explicitly says so.
- **Real data only.** No invented metrics; missing data is unknown, not zero.
- **Playful, not generic.** Each project gets its own visual voice.
- **English UI and docs**, Conventional Commits, tests before merge.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) and the app's own README. New yearly apps are welcome: put them in `apps/<name>`, add them to the table above and keep the root CI green.

## License

[MIT](LICENSE) © 2026 xhyrom. Discord Rewind is an independent project, not affiliated with Discord Inc.
