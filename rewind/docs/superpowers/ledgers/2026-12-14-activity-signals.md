# SDD ledger — plan: docs/superpowers/plans/2026-12-14-activity-signals.md

Spec: docs/superpowers/specs/2026-12-14-activity-signals-design.md (extends 2026-12-09 spec)
Workspace: branch feat/activity-signals in /home/hyro/Workspace/discord-rewind (no separate worktree).
Ruling: execute on branch feat/activity-signals in the main checkout — repo is fresh, user-owned, no other sessions; a worktree adds nothing — cost if wrong: none, branch isolates work.
Models: implementers claude-agent/sonnet (UI tasks 8, 10: claude-agent/opus); task reviewers claude-agent/sonnet; final review claude-agent/fable.

## Pre-flight scan

| Pair / task | Produces vs consumes | Finding |
| --- | --- | --- |
| T1→T2..T6 | PackageLayout, parseJsonText | consistent |
| T2→T3 | FinishContext, people.split placeholder | consistent; T3 replaces sidekick/crews |
| T2→T5 | FinishContext.activity typed unknown until T5 | consistent; T5 retypes to ActivityYear |
| T3→T5 | buildPeople voiceMinutesByChannel null until T5 | consistent |
| T4→T5 | ActivityEvent, readActivityStream, seenTypes | consistent |
| T5→T6 | PrivateCounters, privateCounters() | consistent |
| T5/T6→demo.ts | AnalysisResult gains activityStream (T5), privateInsights (T6) as required fields | demo.ts must compile before T11 — see ruling R1 |
| T5,T2→T7 | activity null semantics, moments | consistent |
| T8→T9 | Recap onOpenPrivate needs a 'private' phase that T9 creates | see ruling R2 |
| T8→T11 | e2e scene loop uses rail count | consistent |
| T10→T11 | availableTemplates, on-air/crew PNG dimensions | consistent |
| T1 self | short ids c123 kept beside 16–32 digit shape | consistent with existing tests |
| T2 self | Step 7 fixes literal PeriodStats fixtures | consistent |
| T3 self | score example 100+30+12+40=182 matches formula | consistent |
| T5 self | EMPTY_PACKAGE only when neither messages nor activity | consistent with spec |
| T7 self | new rules first; demo stays Night Owl via T11 numbers | consistent |
| T8 self | sceneList tests vs scene components | consistent |
| T9..T12 self | consistent |

R1: Ruling: T5 sets demo `activityStream: null` and T6 sets demo `privateInsights` to an empty object (`years: {}`, `allTime: { spend: [], counters: null }`, other fields null) so every commit typechecks; T11 fills real demo values — required fields would otherwise break the build between tasks — cost if wrong: a small edit T11 overwrites.
R2: Ruling: T8 adds `'private'` to `AppPhase`, an `openPrivate` action in useRewind, and App renders the recap for phase 'private' until T9 adds the view — keeps T8 testable without T9 — cost if wrong: one intermediate commit where the button shows the recap.

## Progress
Task 1: dispatched (base 19eb39d, implementer ses_d89c1545cffeQg01mR90EQXYzv)
Task 1: complete (commits 19eb39d..3cf2c24, review clean; minors noted: channel folders need no messages parent, JSON wins over CSV for same channel)
Task 2: dispatched (base 3cf2c24, implementer ses_d89bf95afffewRnqIWDXL3z27h)
Task 2: minor (deferred): habits.ts tenor/giphy host check uses endsWith without dot (notenor.com matches)
Task 2: minor (deferred): habits.ts URL_PATTERN keeps trailing punctuation (example.com. splits domain; a.gif) misses gif)
Task 2: minor (deferred): EVERYONE_PATTERN matches mid-word foo@here
Task 2: fix round 1/5 (1 addressed, 0 open — peak hour same-day tie; commits 0b4c3fb..e0d8f23)
Task 2: complete (commits 3cf2c24..e0d8f23, review clean after 1 fix round)
Task 3: dispatched (base e0d8f23, implementer ses_d89bc884dffedu9yytNd5nNRZ5)
Task 3: complete (commits e0d8f23..c361da4, review clean)
Task 3: minor (deferred): people.ts topMention for non-member unnamed user falls back to "Member 1" (should be neutral)
Task 3: Ruling: people.ts:219 excludes groups with voice but no messages — becomes real once Task 5 supplies voice; carry into Task 5 dispatch (gate crews on messages + voice > 0) — cost if wrong: voice-only groups missing from crew
Task 3: minor (deferred): own-id mention exclusion untested at accumulator level
Task 3: note: Task 5 must supply FinishContext.activity.voiceMinutesByChannel (exact name)
Task 4: dispatched (base c361da4, implementer ses_d89ba5d48ffeUYFJc32QCZcLFv)
Task 4: complete (commits c361da4..85076da, review clean)
Task 4: ⚠️ zip.js getData(WritableStream) — checked: zip.js 2.27.0 index.d.ts:118 documents getData(stream.writable); Ruling: Task 11 adds an activity shard to the real-ZIP Playwright fixture so the browser path is exercised end to end.
Task 4: Ruling: an error while streaming optional activity must not fail the message recap — carry into Task 5 (catch non-PackageError during activity read, add a warning, continue with activityStream null) — cost if wrong: corrupt shard kills whole import.
Task 4: minor (deferred): TYPE_PATTERN could match event_type inside an earlier string field
Task 4: minor (deferred): no readActivityStream-level test for chunked BOM / JSON.parse-invalid count
Task 5: dispatched (base 85076da, implementer ses_d89b84717ffeWBO2dmDJLz1uUv)
Task 5: complete (commits 85076da..a8193df, review clean)
Task 5: minor (deferred): intervals.ts leave equal to join time skipped (spec says "at or after") — no equal-timestamp test
Task 5: minor (deferred): yearsSeen counts years with only unpaired edges / private-counter events → selectable year with nothing to show (Task 8 scene list must still render Opening/Archetype gracefully)
Task 5: minor (deferred): FinishContext.channels duplicates accumulator channels arg
Task 5: minor (deferred): privateCounters never returns null despite type
Task 5: minor (deferred): servers index / guild text() reads not guarded; optional data failure fails import
Task 6: dispatched (base a8193df, implementer ses_d89b45899ffeo6uijnHs7nwL5S)
Task 6: complete (commits a8193df..3b968aa, review clean)
Task 6: Ruling: ads-folder substring match (controller-mandated) also hits uploads/downloads/threads — tighten to a segment equal to "ads" (case-insensitive) in the final fix wave — cost if wrong: unrelated JSON string arrays shown as ad traits on the private screen
Task 6: minor (deferred): no test for "Payments could not be read." warning path; non-array payments.json silently falls back
Task 7: dispatched (base 3b968aa, implementer ses_d89b2cc3bffecGGOTms6n0kGFa)
Task 7: complete (commits 3b968aa..c189f60, review clean)
Task 7: minor (deferred): explainers not pluralised ("1 days with calls")
Task 8: dispatched (base c189f60, implementer ses_d89b16f04ffeq4pps5z3youFiu, opus)
Task 8: review approved; controller confirmed minors 1,2,7,4 as real gaps (null-vs-0 rule, People rule, a11y) → fix round 1 dispatched
Task 8: minor (deferred): OnAirScene parses formatDuration output by split(' ')
Task 8: minor (deferred): rounded split shares may total 99/101%
Task 8: minor (deferred): two different quiet copies (Achievements "This year is quiet so far." vs Opening "A quiet year on the air.")
Task 8: ⚠️ viewport fit verified only by implementer — Task 11 e2e enforces it on demo with activity
Task 8: fix round 1/5 (4 addressed, 0 open — devices zero vs unknown, null opens headline, voice-only People, aria-controls; commits 6afc19e..8816d2a)
Task 8: complete (commits c189f60..8816d2a, review clean after 1 fix round)
Task 8: minor (deferred): PeopleScene crew with 0 messages renders empty <p> and "0" rank rows
Task 9: dispatched (base 8816d2a, implementer ses_d89a6cb2dffe4ELuWrgdAXyhgt)
Task 9: complete (commits 8816d2a..2c6967c, review clean)
Task 9: ⚠️ age explanation wording — controller's dispatch text was "Label — explanation"; implementer repeats label in <dd>. Ruling: fix in final wave (dd shows only the explanation) — cost: cosmetic duplicate.
Task 9: ⚠️ activity-only year routing — checked: Task 5 creates an empty message accumulator for activity-only years, so years[year] exists (parsePackage test from Task 5).
Task 9: minor (deferred): age/account blocks lack "as of the package" snapshot note
Task 9: minor (deferred): loose substring assertions in PrivateInsightsView tests; no test for "—" fallback or CardStudio onOpenPrivate button
Task 9: minor (deferred): private.css hardcodes app bar height 85px
Task 10: dispatched (base 2c6967c, implementer ses_d89a46dc0ffewZLk9Y3SKmFpYu, opus)
Task 10: complete (commits 2c6967c..e1065e1, review clean)
Task 10: minor (deferred): private-value card test cannot fail as written (privateInsights never reaches cards structurally) — strengthen or rename
Task 10: minor (deferred): dead duplicate font-size in cards.css crew-alone rule; stale test title "four distinct compositions"
Task 10: minor (deferred): names-off copy "you mention Member most" reads like a bug; Field report Voice row can show "0 min"
Task 10: ⚠️ On air overflow in real browser unverified (demo had no voice) → carried into Task 11 e2e; one unexplained demo-journey e2e failure → Task 11 watches for flake
Task 11: dispatched (base e1065e1, implementer ses_d89947dafffeMTFcRDVGFyPsmE)
Task 11: review approved; controller confirmed minor 1 (demo sidekick decided by mentions, not group split) as a real gap vs spec demo intent → fix round 1 dispatched
Task 11: minor (deferred): 2024 private counters are zeros (types seen in 2025) while 2024 activity is null — consistent with the rule, check private screen copy
Task 11: fix round 1/5 (2 addressed, 0 open — group split decides demo sidekick, 2024 spend []; commits a3f1847..389c5d8)
Task 11: complete (commits e1065e1..389c5d8, review clean after 1 fix round)
Task 12: dispatched (base 389c5d8, implementer ses_d898e8ad3ffeiP4BBAuhfz3qEK)
Task 12: complete (commits 389c5d8..db1bf2a, review clean)
Task 12: minor (deferred): README:76 stale "Voice time ... never estimated" contradicts supported voice metric
Task 12: minor (deferred): scale test buffers 50k events before accumulator; chunks never split a line (split-line covered in Task 4 unit tests)
Final review: dispatched (7852614..db1bf2a, fable, ses_d898cca6dffeIse64Bi539Ej2s)
Final review: fable unavailable (usage credits) — Ruling: run final review on claude-agent/opus, the most capable available model — cost if wrong: none material. Re-dispatched ses_d898ca5afffepiQ94lu5LYQnsA
Final review: re-dispatched after provider limit reset (opus, ses_d800d3e9bffe86LaX5TjIv8W6K)
Final review: opus also rate-limited until 20:00 — Ruling: dispatch final review on e-infra_olda/kimi-k3.1-pro (available provider) — cost if wrong: a different reviewer's judgement, findings triaged by controller. ses_d800c688dffe118dm3WP4z4lkW
Final review: returned (kimi) — no Critical; 10 Important; fix wave dispatched (single fixer)
Final: Ruling: no separate "browser" device group — the os field cannot distinguish browser from desktop; spec line interpreted as 3 groups (desktop/mobile/other) as the plan stated — cost if wrong: browser sessions counted as desktop instead of their own group.
Final: Ruling: most-mentioned person goes into HabitStats and the Habits scene (spec lists it under habits); named through personNames with neutral fallback; anonymised as 'Someone'.
Final: Ruling: unlock hint gated on selected year's missing activity (not only package-wide stream) so demo 2024 shows it — cost if wrong: hint shown on a year with no activity inside an analytics package, which is the intent.
Final: Ruling: ignored-folder activity warning only when no recognised stream could be read (modeling/tns ignored silently otherwise) — cost if wrong: fewer warnings on healthy packages.
Final: deferred minors accepted as deferred per reviewer triage except A–G in final-fix-wave.md (age duplication, README voice sentence, ignored-folder warning, demo spend label, 2024 unlock hint, Member copy, duplicate CSS/stale title).
Final fix wave: dispatched (base db1bf2a, implementer ses_d7fce66e8ffeSPTq35f4mJlb6y, kimi)
Final fix wave: complete (commits db1bf2a..6b56fad, re-review all findings addressed, no new breakage; gate 232 tests, typecheck, build, 5 e2e, 0 vulnerabilities)
