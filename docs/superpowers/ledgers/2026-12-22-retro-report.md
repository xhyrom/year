# SDD ledger — plan: docs/superpowers/plans/2026-12-22-retro-report.md

Spec: docs/superpowers/specs/2026-12-22-retro-report-design.md (owner approved, free rein)
Workspace: branch feat/activity-signals in /home/hyro/Workspace/discord-rewind.
Models: implementers claude-agent/sonnet (UI-heavy 3,7,8: claude-agent/opus if quota allows, else kimi); reviewers sonnet; final review most capable available.

## Pre-flight scan

| Pair | Produces vs consumes | Finding |
| --- | --- | --- |
| T1→T3..T8 | retro primitives/tokens | consistent |
| T2→T3 | reportSections ids/titles; sceneList deleted in T3 after T2 uses it | consistent |
| T2→T4 | PeriodStats.daily | consistent |
| T3→T5,T6 | SectionProps and section file paths | consistent |
| T3 | deletes old Recap/scenes and their tests | old tests replaced in T3; e2e updated in T9 |
| T4→T5 | charts used by Volume/Habits/Rhythm | consistent |
| T7→T8 | private CSS vs card palettes | independent |
| T8→T9 | PNG sizes, anonymisation sweeps | consistent |
| All | privacy constraints unchanged | consistent |

No conflicts found.

## Progress
Task 1: dispatched (base 7dbddd1, implementer ses_d60f195c3ffeNG3nEb9sp1Z9ph)
Task 1: complete (commits 7dbddd1..4bf52cf, review clean)
Task 1: minor (deferred): KPI dd may wrap mid-number in narrow cells; grey block in incomplete KPI last row; RankedTable expanded state survives new rows; columns type not tied to 2 cells
Task 1: note: --display still Bricolage; later tasks must repoint and remove cobalt/butter
Task 2: dispatched (base 4bf52cf, implementer ses_d60ed1f40ffeyNc8a8h5FJ8evJ)
Task 2: complete (commits 4bf52cf..f16852d, review clean; note copy to be supplied by section tasks)
Task 3: dispatched (base f16852d, implementer ses_d60eaab6bffeOrO8rs7Qi7ivRn, opus)
Task 3: complete (commits f16852d..020b79c, review clean)
Task 3: minor (deferred): year change keeps scroll position (consider resetting to top); report-section:focus outline none (keyboard focus invisible); no test for tab bar scrolling into view; prune recap.css after Tasks 4-6
Task 4: dispatched (base 020b79c, implementer ses_d60e46f18ffeujvYYFuGqH0ulG)
Task 4: review needs fixes (heatmap level-1 contrast; role=img hides points; 366 tab stops; mobile heatmap unreadable)
Task 4: Ruling: adopt role=group and roving tabindex with arrow keys — spec's accessibility intent kept, tabIndex-0-per-day plan text overridden — cost if wrong: different keyboard model, tests assert it.
Task 4: fix round 1/5 (5 addressed, 0 open; commits 2d9061d..f160ee7)
Task 4: complete (commits 020b79c..f160ee7, review clean after 1 fix round)
Task 4: Ruling: arrow mapping left/right ±1 day, up/down ∓7 days stands (calendar semantics, not visual grid) — cost if wrong: arrow moves down instead of right, standard for calendars.
Task 4: minor (deferred): hovered ?? focused can mask keyboard tooltip while pointer rests on grid; unused onKeyDown type member; duplicate en-GB formatters elsewhere
Task 5: dispatched (base f160ee7, implementer ses_d60dbf360ffe5PyWyoK4Hb2abX, opus)
Task 5: complete (commits f160ee7..34aa7b6, review clean)
Task 5: Ruling: drop the duplicated split strips from Places (they stay in People) and use a neutral Opening lead when messageCount is 0 — final wave — cost: one small copy/layout edit.
Task 6: dispatched (base 34aa7b6, implementer ses_d60d5112affev72gk4yDRKEEdZ)
Task 6: fix round 1/5 + green detail fix (all addressed; commits 5ccf7b6..dcd720a)
Task 6: complete (commits 34aa7b6..dcd720a, review clean after fix rounds)
Task 6: minor (deferred): detail colour proxy accent===ink; green cap fill low contrast (outline visible)
Task 7: dispatched (base dcd720a, implementer ses_d60cdea0bffeeNaXOdt2mC1Aql, opus)
Task 7: complete (commits dcd720a..1289c3d, review clean)
Task 7: minor (deferred): progress CSS lives in landing.css; finished stage only colour; "Activity" shows done when no shards; index.html theme-color old; demo daily data too even (Task 9 must vary)
Task 8: dispatched (base 1289c3d, implementer ses_d60c80dbcffeJIcQDTnHzCgevw, opus)
Task 8: complete (commits 1289c3d..2bf8200, review clean)
Task 8: minor (deferred): crew name-m may split mid-word for 9-16 char names (check visually); orbit overlap not checked inside map; report-columns redundant auto-fit; duplicate longNames fixtures; "Show server names" label understates (should be "Show names")
Task 9: dispatched (base 2bf8200, implementer ses_d60baf115ffeoAyX8v8dTuWETV, opus)
Task 9: fix round 1/5 (4 addressed, 0 open; commits cc71056..4e34f13)
Task 9: complete (commits 2bf8200..4e34f13, review clean after 1 fix round)
Task 9: minor (deferred): wordFit capital weighting also shrinks other cards; story floor 40px may still split extreme words
Visual check by controller: landing, People, Rhythm, On air, Habits, Archetype, private, Crew/Frequency cards — looks coherent retro, no obvious defects at 1440x1000
Final review: 3 Important + 2 trivial → single fix wave dispatched
Final fix wave: complete (commits 4e34f13..72e5fbc, re-review all findings addressed; gate 417 unit, 14 e2e, 0 vulnerabilities)
