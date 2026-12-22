# Discord Rewind — product and visual design

## Intent

A private, browser-only Discord year recap that is more trustworthy than Discord Checkpoint and more personal than a statistics dashboard. A user drops in their official Discord Data Package, explores a cinematic recap, customizes a generated mascot and downloads several social-ready cards. The interface is Slovak; visual names and short archetype titles may use English where they work as artwork.

## Goals

- Parse the official ZIP locally, with no upload, account, API, tracking, external font request or backend.
- Support current `messages.json` and legacy `messages.csv` exports, case-insensitive package paths, profile/avatar data and channel metadata.
- Let the user select any year represented in the package.
- Show only reproducible message-derived statistics: messages, words, characters, attachments, active days, streaks, busiest day/month, hourly/weekday/monthly activity, conversations, servers, DM share and emoji found in the user's own message contents.
- Use package relationship/channel metadata for labels when available; otherwise use neutral anonymous labels, never network lookups.
- Compute a deterministic archetype, level, rarity and achievements from the selected period's actual statistics.
- Provide an editable original SVG chat-signal mascot, several recap scenes and several independently downloadable visual cards.
- Export 9:16, 4:5 and 1:1 PNG cards; optionally export all selected cards as a ZIP.
- Include a complete demo dataset so the experience can be evaluated without a real package.

## Non-goals

- No Discord login/token, message sending, CDN lookups or comparison with other users.
- No permanent database or persistence of imported messages/statistics. Reload clears them; only harmless UI/avatar preferences may be stored locally.
- No claims about received messages, reactions received, friends' activity or deleted messages.
- No invented voice hours, game playtime or global rankings. Analytics may contribute explicitly named event counts only when recognized; absent data stays absent.

## Anti-goals

- A generic purple SaaS dashboard, a wall of identical rounded statistic cards or decorative motion on every element.
- Sharing raw message content or requiring personal names in exported artwork.
- Treating derived archetypes as scientific personality assessments.
- Blocking the main UI while a large package is parsed.

## Interaction design

### Landing and import

The hero opens with the chat-signal mascot receiving a glowing year-in-review transmission. Copy: “Tvoj rok. Tvoj signál.” The primary action accepts a ZIP via picker or drag/drop; a secondary action opens the demo. A concise local-processing explanation and Discord export instructions sit beside it. During import, a worker reports concrete stages and the user can cancel and return.

### Cinematic recap

Seven swipeable/keyboard-navigable scenes form one restrained page-load/reveal sequence: opening, message total, top places, time pattern, emoji, achievements and archetype reveal. A progress rail and skip control keep navigation clear. Reduced-motion users get immediate transitions. Every scene has a direct “Vytvoriť kartu” route into the studio.

### Mascot and archetype

The mascot is an original bubble-shaped radio creature, not a Discord logo or copied character. Archetype determines its initial silhouette, antenna, expression, palette and accessory. The editor can change body, eyes, mouth, antenna, accessory, colors and backdrop. Controls are actual buttons with accessible names and immediate visual feedback. Archetypes are playful labels such as Nočník, Hlasič, Kronikár and Emoji alchymista; the UI explains which measured traits produced the result.

### Card Studio

A horizontally selectable contact sheet offers four deliberately different compositions rather than recolors of one layout:

1. **Signal portrait** — oversized mascot and archetype, a collectible-poster composition.
2. **Frequency** — the user's 24-hour activity as a graphic waveform/clock with one strong insight.
3. **Orbit** — top servers/conversations arranged as an orbital map around the mascot.
4. **Field report** — a dense editorial summary for people who prefer the numbers.

Each supports format, palette, privacy names and selected period. Export uses a fixed-size offscreen render so the downloaded PNG is sharp regardless of preview screen size.

## Visual system

### Color

- `radio ink` `#14213D` — primary ink and dark scenes.
- `cobalt air` `#4646D8` — signature canvas, not a generic purple gradient.
- `ice static` `#E4EDF2` — light canvas and quiet surfaces.
- `butter signal` `#F2D76E` — emphasis and achievement highlights.
- `coral ping` `#FF826E` — active controls and human warmth.
- `mint receipt` `#8FD6BA` — success and secondary data.

No external gradients as decoration. Color is used as solid printed fields, with thin registration marks and restrained dot/noise texture.

### Typography

Bricolage Grotesque is the expressive display face; DM Sans is the readable UI/body face. Both are bundled locally. Headlines use sentence case, fluid editorial scales and tight tracking. Body measure stays below 75 characters. No all-caps eyebrow system, single-word italic accents or gratuitous monospace labels.

### Layout and principles

Desktop uses an asymmetric broadcast console: a large visual stage and a narrow, useful control column. Mobile becomes a single vertical stage with sticky primary actions. Cards have intentional alignment and only structural rules. Avatar/customization wraps below the stage on narrow screens.

The bold element is the mascot/transmission identity. Everything else is quiet, precise and legible. Motion concentrates in the initial recap reveal and user-triggered scene changes; reduced motion is respected.

### Brief review

The initial idea of a dark background, neon green accents and generic game cards was rejected because it would read as a template. Discord blurple gradients and identical stat cards were also rejected. The selected broadcast/field-transmission theme comes directly from chats as signals sent over time; butter/coral/ice and the radio creature make it specific to this product.

## Technical design

- React, TypeScript and Vite SPAs can be hosted statically or run locally.
- `@zip.js/zip.js` reads ZIP entries without a server; parsing runs in a Web Worker.
- Papa Parse handles legacy CSV quoting/multiline content.
- Pure, unit-tested aggregation functions produce the same result in demo and real imports.
- Imported content is aggregated in the worker and raw messages are not passed into components or persisted.
- Inline SVG renders the mascot and data illustrations. `html-to-image` renders local-only fixed-resolution PNG cards.
- `@zip.js/zip.js` also packages multi-card downloads.
- Vitest covers statistics, archetypes, parsing and privacy. React Testing Library covers flows; a Playwright smoke test verifies demo navigation and PNG downloads.

## Acceptance criteria

- Demo is fully usable without network access after the app assets load.
- JSON and CSV fixture packages produce equivalent aggregates.
- Invalid/empty packages produce actionable Slovak errors, not a blank screen.
- No export contains message contents, email addresses, tokens or remote resources.
- Missing analytics never produce voice/game estimates.
- The recap, mascot editor and studio work by keyboard and at mobile widths.
- Downloaded PNG dimensions are exactly 1080×1920, 1080×1350 or 1080×1080 according to format.
- Tests, typecheck and production build pass; visual checks cover desktop, mobile and every card template.

## Approaches considered

### Chosen: local SPA with worker analysis and fixed-resolution card renderer

Best balance of cinematic polish, privacy and portable deployment. Its cost is browser memory for very large packages; per-entry extraction, worker processing and only aggregate results limit that risk.

### Rejected: desktop application

Would make very large archives easier but violates the browser-first request and adds installation/distribution overhead.

### Rejected: upload plus server rendering

Would simplify heavyweight rendering but directly violates the core privacy requirement.
