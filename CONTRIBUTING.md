# Contributing

Thanks for wanting to help! Issues, ideas and pull requests are welcome.

## Setup

Requires Node.js 22.13+ (Node 24 recommended) and npm.

```bash
bun install
bun run dev
```

## Before opening a PR

```bash
bun run test --run
bun run typecheck
bun run build
bun run test:e2e
bun audit
```

Browser tests need Google Chrome (`channel: 'chrome'`); install it with `bunx playwright install chrome` if needed. Add or update tests for behaviour changes, and keep test output clean.

## Ground rules

- **Privacy is the product.** No uploads, accounts, analytics or persistence. Message contents must never reach components, cards or exports. The private "What Discord knows" data must never reach cards, PNGs or ZIPs.
- **No invented stats.** A value is shown only when it can be reproduced from the export. Missing data is "unknown", never zero.
- **English UI copy**, sentence case, numbers formatted with `Intl.NumberFormat('en-GB')`.
- **Retro visual system**: tokens in `src/styles/tokens.css`, condensed Archivo, tabular numbers, hairline rules. No gradients or generic rounded cards.
- Keep changes small and focused; follow the existing file structure.
- Commit messages follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `chore:`…), in English.

## Useful context

- Design docs and implementation plans: `docs/superpowers/specs/` and `docs/superpowers/plans/`
- Decision logs: `docs/superpowers/ledgers/`
- Project conventions: `AGENTS.md`
