# year — agent notes

## Subagents
- Use Kimi (`e-infra_olda/kimi-k3.1-pro`) for subagents. Do not use Claude Haiku.

## Monorepo
- Bun workspaces: `rewind` (Discord Rewind app), `discord` (countdown bot), `www`.
- Root scripts forward to rewind: `bun run dev|test|typecheck|build|test:e2e`.
- App work happens in `rewind/`; app docs live in `rewind/docs/superpowers/`.

## Verification (rewind)
- `bun run test` — Vitest unit/component tests
- `bun run typecheck`, `bun run build`
- `bun run test:e2e` — Playwright, system Chrome (`channel: 'chrome'`), builds and previews on port 4173. Build first if a preview is already running there.
- `bun audit`

## Rules
- Local only: no uploads, no persistence, no runtime network calls.
- Message contents never leave accumulators; private insights never reach cards/PNG/ZIP.
- Unknown (event type absent from the whole package) is null, never 0.
- Visual system: retro paper/ink/red (see `rewind/src/styles/tokens.css`), Archivo, condensed display, tabular numbers. No gradients, no rounded SaaS cards.
- Licenses: root MIT; `discord/` keeps Apache-2.0.
