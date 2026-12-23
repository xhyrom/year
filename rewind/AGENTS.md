# Discord Rewind — agent notes

## Subagents
- Use Kimi (`e-infra_olda/kimi-k3.1-pro`) for subagents. Do not use Claude Haiku.

## Commands
- `bun run test --run` — unit/component tests (Vitest)
- `bun run typecheck`, `bun run build`
- `bun run test:e2e` — Playwright, system Chrome (`channel: 'chrome'`), builds and previews on port 4173. Build first if a preview is already running on that port.
- `bun audit`

## Layout
- `src/domain/` — types and statistics (messages, activity, people, private insights)
- `src/import/` — package location and streaming parsers
- `src/components/report/` — continuous retro report, sections and SVG charts
- `src/components/retro/` — shared retro primitives
- `src/components/studio/` — card compositions and export
- `docs/superpowers/specs/` — design docs; `docs/superpowers/plans/` — implementation plans; `docs/superpowers/ledgers/` — decision logs

## Rules
- Local only: no uploads, no persistence, no runtime network calls.
- Message contents never leave accumulators; private insights never reach cards/PNG/ZIP.
- Unknown (event type absent from the whole package) is null, never 0.
- Visual system: retro paper/ink/red (see `src/styles/tokens.css`), Archivo, condensed display, tabular numbers. No gradients, no rounded SaaS cards.
