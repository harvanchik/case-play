# Referee Announcement audit — 2026-11-12

Sample: 100 reproducible generated drills, seed 20261112, rotating Traditional/Co-Rec/Unified, Pass/Run/Try/Punt/Onside conversion, and one to four fouls. Unsupported Unified actions use Pass. Coordinates below run from A's goal (0) to B's goal (80, or 40 for Unified).

## Rule references and scope

Reviewed the user-supplied 2025–2026 NIRSA rulebook: Try and subsequent possession (pp. 64–65), onside conversions (pp. 67–68), enforcement provisions and penalty summary (rules 10 and pp. 91–93), Unified differences (pp. 95–97), and final announcements (pp. 113–114). Reviewed the generated starting state, result, foul phases, enforcement bases, accepted/declined/offset decisions, and next-state announcements. Automated checks cover catch/dead-ball geometry, down bounds, forward line-to-gain markers, inactive penalty yardage, variant-specific down consequences, and announcement placement/ownership. This sample and the focused regressions provide evidence for these cases; they are not exhaustive proof of every possible rules situation.

## Findings and fixes

- Completed attempts placed their outcome in Down instead of Result. Moved completed Try and onside outcomes ahead of foul reports; the final segment now announces the next down. Replay situations remain in Down. Loss-of-down consequences remain explicit.
- First-down announcements used the prior Defense role for the next offense. Ordinary first downs omit team roles; possession-change plays identify Team A/B, and punts identify Kicking/Receiving Team.
- Original sample 46 generated a completed pass caught at coordinate 73 but downed at 72. Bounded the catch location by the actual dead-ball spot. The rerun no longer produces that impossible geometry.
- Original sample 51 awarded a new Unified series but retained target 20 after succeeding-spot enforcement put the ball at 29. Recalculate the new-series target after the succeeding-spot penalties; it is now 40.
- The supplied Unified screenshot is correct: an offensive post-snap foul uses the line of scrimmage and loss of down. A separate Traditional regression uses A-6, a foul at B-8, and 10-yard enforcement to A-coordinate 62, earning first down; its Unified counterpart enforces from A-6 to A-3 with fourth down.

## Verification

46 referee-announcement tests pass, including the reproducible 100-drill invariant audit and focused before/after regressions. Svelte diagnostics: zero errors and warnings. No additional violations of the checked conditions remain in the rerun. Future changes to this audit should retain the seed and distinguish rule interpretation from verified behavior.

## Rerun sample

| # | Variant | Action | Previous down, spot, target | Result | Foul decisions | Next owner, spot, down, target |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Traditional | Pass | 4, A 21, target 40 | illegal-forward | illegal-forward A: Accepted | B 20, down 1, target 0 |
| 2 | Co-Rec | Pass | 3, A 70, target 80 | touchdown | contact A: Offset; flag-removal B: Offset | A 70, down 3, target 80 |
| 3 | Unified | Pass | 3, A 18, target 20 | incomplete | participation A: Offset; unified-rush B: Offset; dpi B: Offset | A 18, down 3, target 20 |
| 4 | Traditional | Run | 2, A 14, target 20 | airborne-fumble | hurdle B: Offset; help B: Offset; flag-removal A: Offset; strip A: Offset | A 14, down 2, target 20 |
| 5 | Co-Rec | Run | 1, A 13, target 20 | fumble | unsportsmanlike A: Accepted | A 4.5, down 2, target 20 |
| 6 | Unified | Run | 1, A 28, target 40 | run | interlock A: Accepted; contact A: Declined | A 23, down 2, target 40 |
| 7 | Traditional | Try | 1, A 70, target 80 | run | flag-removal B: Offset; participation A: Offset; strip B: Offset | A 70, down 1, target 80 |
| 8 | Co-Rec | Try | 1, A 70, target 80 | complete | flag-guard A: Offset; help A: Offset; participation A: Offset; holding B: Offset | A 70, down 1, target 80 |
| 9 | Unified | Try | 1, A 28, target 40 | unified-backward | illegal-backward A: Accepted | B 35, down 1, target 20 |
| 10 | Traditional | Punt | 4, A 49, target 60 | punt-return-td | contact B: Accepted; strip A: Declined | B 23, down 1, target 20 |
| 11 | Co-Rec | Punt | 4, A 43, target 60 | punt-touchback | motion A: Offset; punt-procedure A: Offset; psk-holding B: Offset | A 43, down 4, target 60 |
| 12 | Unified | Pass | 4, A 7, target 20 | complete | interlock A: Offset; dpi B: Offset; hurdle A: Offset; unified-rush B: Offset | A 7, down 4, target 20 |
| 13 | Traditional | Onside conversion | 1, A 60, target 80 | spike | shift A: Accepted | B 30, down 1, target 20 |
| 14 | Co-Rec | Onside conversion | 1, A 60, target 80 | sack | participation A: Accepted; unsportsmanlike B: Accepted | B 40, down 1, target 20 |
| 15 | Unified | Pass | 1, A 28, target 40 | interception | shift A: Offset; unified-rush B: Offset; fighting A: Accepted | A 18, down 1, target 40 |
| 16 | Traditional | Pass | 2, A 9, target 20 | sack | holding A: Accepted; interlock A: Declined; contact A: Declined; participation A: Declined | A 4.5, down 2, target 20 |
| 17 | Co-Rec | Pass | 4, A 16, target 20 | sack | holding A: Accepted | A 8, down 4, target 20 |
| 18 | Unified | Pass | 3, A 5, target 20 | touchdown | contact A: Offset; flag-removal B: Offset | A 5, down 3, target 20 |
| 19 | Traditional | Run | 2, A 74, target 80 | run | flag-removal B: Offset; motion A: Offset; help A: Offset | A 74, down 2, target 80 |
| 20 | Co-Rec | Run | 3, A 45, target 60 | run | holding A: Offset; hurdle A: Offset; formation A: Offset; strip B: Offset | A 45, down 3, target 60 |
| 21 | Unified | Run | 3, A 34, target 40 | touchdown | unsportsmanlike B: Accepted | A 37, down 1, target 40 |
| 22 | Traditional | Try | 1, A 60, target 80 | touchdown | help A: Offset; holding B: Offset | A 60, down 1, target 80 |
| 23 | Co-Rec | Try | 1, A 60, target 80 | incomplete | roughing B: Offset; dpi B: Offset; participation A: Offset | A 60, down 1, target 80 |
| 24 | Unified | Try | 1, A 28, target 40 | incomplete | participation A: Offset; dpi B: Offset; roughing B: Offset; unified-rush B: Offset | A 28, down 1, target 40 |
| 25 | Traditional | Punt | 4, A 68, target 80 | punt-muff-k | formation A: Accepted | A 63, down 4, target 80 |
| 26 | Co-Rec | Punt | 4, A 68, target 80 | punt-return | kci A: Accepted; shift A: Declined | B 68, down 1, target 60 |
| 27 | Unified | Pass | 3, A 30, target 40 | unified-no-belt | unified-rush B: Offset; participation A: Offset; opi A: Offset | A 30, down 3, target 40 |
| 28 | Traditional | Onside conversion | 1, A 60, target 80 | complete | motion A: Offset; flag-guard A: Offset; interlock A: Offset; contact B: Offset | A 60, down 1, target 80 |
| 29 | Co-Rec | Onside conversion | 1, A 60, target 80 | illegal-forward | illegal-forward A: Accepted | B 30, down 1, target 20 |
| 30 | Unified | Pass | 3, A 8, target 20 | sack | shift A: Declined; holding A: Accepted | A 4, down 4, target 20 |
| 31 | Traditional | Pass | 3, A 20, target 40 | grounding | grounding A: Accepted; late-contact B: Accepted; illegal-equipment B: Accepted | A 29, down 4, target 40 |
| 32 | Co-Rec | Pass | 3, A 16, target 20 | interception | interlock B: Offset; contact A: Offset; strip A: Offset; holding A: Offset | A 16, down 3, target 20 |
| 33 | Unified | Pass | 1, A 31, target 40 | unified-short-catch | unified-reception A: Accepted | A 26, down 2, target 40 |
| 34 | Traditional | Run | 2, A 34, target 40 | airborne-fumble | flag-guard B: Accepted; holding B: Declined | B 66, down 1, target 60 |
| 35 | Co-Rec | Run | 2, A 40, target 60 | run | flag-removal B: Offset; holding A: Offset; contact B: Offset | A 40, down 2, target 60 |
| 36 | Unified | Run | 3, A 12, target 20 | touchdown | formation A: Offset; flag-removal B: Offset; strip B: Offset; holding B: Offset | A 12, down 3, target 20 |
| 37 | Traditional | Try | 1, A 60, target 80 | spike | formation A: Accepted | A 55, down 1, target 80 |
| 38 | Co-Rec | Try | 1, A 60, target 80 | incomplete | formation A: Offset; roughing B: Offset | A 60, down 1, target 80 |
| 39 | Unified | Try | 1, A 28, target 40 | run | diving A: Accepted; hurdle A: Declined; holding A: Declined | B 35, down 1, target 20 |
| 40 | Traditional | Punt | 4, A 59, target 60 | punt-return | motion A: Offset; punt-procedure A: Offset; psk-holding B: Offset; kci A: Offset | A 59, down 4, target 60 |
| 41 | Co-Rec | Punt | 4, A 7, target 20 | punt-return | fighting A: Accepted | B 6, down 1, target 0 |
| 42 | Unified | Pass | 1, A 11, target 20 | incomplete | participation A: Accepted; fighting A: Accepted | A 3, down 1, target 20 |
| 43 | Traditional | Onside conversion | 1, A 60, target 80 | incomplete | roughing B: Accepted; official-contact B: Cancelled; late-contact A: Cancelled | A 70, down 1, target 80 |
| 44 | Co-Rec | Onside conversion | 1, A 60, target 80 | run | help A: Offset; formation A: Offset; contact B: Offset; flag-removal B: Offset | A 60, down 1, target 80 |
| 45 | Unified | Pass | 3, A 19, target 20 | complete | unsportsmanlike B: Accepted | A 34.5, down 1, target 40 |
| 46 | Traditional | Pass | 4, A 76, target 80 | complete | shift A: Accepted; fighting B: Accepted | A 75.5, down 4, target 80 |
| 47 | Co-Rec | Pass | 1, A 3, target 20 | incomplete | roughing B: Offset; motion A: Offset; opi A: Offset | A 3, down 1, target 20 |
| 48 | Unified | Pass | 4, A 17, target 20 | touchdown | participation A: Offset; dpi B: Offset; diving B: Offset; unified-rush B: Offset | A 17, down 4, target 20 |
| 49 | Traditional | Run | 4, A 44, target 60 | illegal-kick | illegal-kick A: Accepted | A 29, down 4, target 60 |
| 50 | Co-Rec | Run | 4, A 54, target 60 | airborne-fumble | hurdle B: Accepted; contact B: Declined | B 57, down 1, target 40 |
| 51 | Unified | Run | 1, A 14, target 20 | unified-no-belt | shift A: Accepted; unsportsmanlike B: Accepted; illegal-equipment B: Accepted | A 29, down 1, target 40 |
| 52 | Traditional | Try | 1, A 77, target 80 | touchdown | flag-removal B: Offset; holding A: Offset; contact B: Offset; shift A: Offset | A 77, down 1, target 80 |
| 53 | Co-Rec | Try | 1, A 60, target 80 | complete | help A: Accepted | A 55, down 1, target 80 |
| 54 | Unified | Try | 1, A 34, target 40 | unified-no-belt | motion A: Offset; roughing B: Offset | A 34, down 1, target 40 |
| 55 | Traditional | Punt | 4, A 47, target 60 | punt-return | punt-procedure A: Declined; shift A: Declined; kci A: Accepted | B 65, down 1, target 60 |
| 56 | Co-Rec | Punt | 4, A 48, target 60 | punt-muff-ground | psk-holding B: Offset; formation A: Offset; punt-procedure A: Offset; kci A: Offset | A 48, down 4, target 60 |
| 57 | Unified | Pass | 2, A 10, target 20 | sack | contact A: Accepted | A 5, down 3, target 20 |
| 58 | Traditional | Onside conversion | 1, A 60, target 80 | complete | shift A: Accepted; holding A: Declined | B 30, down 1, target 20 |
| 59 | Co-Rec | Onside conversion | 1, A 60, target 80 | touchdown | holding A: Accepted; shift A: Declined; opi A: Declined | B 30, down 1, target 20 |
| 60 | Unified | Pass | 4, A 8, target 20 | touchdown | unified-reception A: Accepted; late-contact A: Accepted; late-contact B: Accepted; unsportsmanlike A: Accepted | B 25, down 1, target 20 |
| 61 | Traditional | Pass | 1, A 41, target 60 | incomplete | fighting A: Accepted | A 31, down 2, target 60 |
| 62 | Co-Rec | Pass | 2, A 75, target 80 | interception | shift A: Offset; dpi B: Offset | A 75, down 2, target 80 |
| 63 | Unified | Pass | 1, A 8, target 20 | complete | formation A: Offset; dpi B: Offset; unified-rush B: Offset | A 8, down 1, target 20 |
| 64 | Traditional | Run | 3, A 46, target 60 | run | equipment A: Accepted; unsportsmanlike B: Cancelled; illegal-equipment B: Accepted; late-contact A: Cancelled | A 59, down 4, target 60 |
| 65 | Co-Rec | Run | 2, A 44, target 60 | fumble | formation A: Accepted | A 39, down 2, target 60 |
| 66 | Unified | Run | 3, A 24, target 40 | touchdown | formation A: Declined; hurdle A: Accepted | A 19, down 4, target 40 |
| 67 | Traditional | Try | 1, A 60, target 80 | run | flag-removal B: Offset; contact A: Offset; formation A: Offset | A 60, down 1, target 80 |
| 68 | Co-Rec | Try | 1, A 70, target 80 | complete | interlock A: Offset; motion A: Offset; flag-removal B: Offset; holding A: Offset | A 70, down 1, target 80 |
| 69 | Unified | Try | 1, A 28, target 40 | unified-no-belt | shift A: Accepted | A 23, down 1, target 40 |
| 70 | Traditional | Punt | 4, A 10, target 20 | punt-return-td | contact A: Declined; interlock B: Accepted | B 28, down 1, target 20 |
| 71 | Co-Rec | Punt | 4, A 20, target 40 | punt-out | formation A: Offset; psk-holding B: Offset; punt-procedure A: Offset | A 20, down 4, target 40 |
| 72 | Unified | Pass | 1, A 28, target 40 | sack | flag-removal B: Offset; help A: Offset; motion A: Offset; diving B: Offset | A 28, down 1, target 40 |
| 73 | Traditional | Onside conversion | 1, A 60, target 80 | incomplete | formation A: Accepted | B 30, down 1, target 20 |
| 74 | Co-Rec | Onside conversion | 1, A 60, target 80 | complete | holding A: Accepted; formation A: Declined | B 30, down 1, target 20 |
| 75 | Unified | Pass | 4, A 33, target 40 | unified-no-belt | unified-rush B: Offset; motion A: Offset; opi A: Offset | A 33, down 4, target 40 |
| 76 | Traditional | Pass | 4, A 19, target 20 | touchdown | flag-removal B: Offset; strip B: Offset; shift A: Offset; contact B: Offset | A 19, down 4, target 20 |
| 77 | Co-Rec | Pass | 2, A 75, target 80 | touchdown | fighting B: Accepted | A 78.5, down 1, target 80 |
| 78 | Unified | Pass | 2, A 35, target 40 | interception | participation A: Offset; dpi B: Offset | A 35, down 2, target 40 |
| 79 | Traditional | Run | 2, A 33, target 40 | touchdown | hurdle A: Offset; flag-removal B: Offset; formation A: Offset | A 33, down 2, target 40 |
| 80 | Co-Rec | Run | 3, A 12, target 20 | touchdown | contact B: Offset; interlock A: Offset; strip B: Offset; formation A: Offset | A 12, down 3, target 20 |
| 81 | Unified | Run | 2, A 32, target 40 | run | holding B: Accepted | A 36, down 1, target 40 |
| 82 | Traditional | Try | 1, A 70, target 80 | touchdown | dpi B: Accepted; holding B: Declined | B 73, down 1, target 60 |
| 83 | Co-Rec | Try | 1, A 60, target 80 | incomplete | participation A: Offset; roughing B: Offset; opi A: Offset | A 60, down 1, target 80 |
| 84 | Unified | Try | 1, A 34, target 40 | unified-short-catch | unified-reception A: Accepted; unsportsmanlike B: Accepted; late-contact B: Accepted; illegal-equipment B: Accepted | B 39.375, down 1, target 20 |
| 85 | Traditional | Punt | 4, A 41, target 60 | punt-touchback | participation A: Accepted | A 31, down 4, target 60 |
| 86 | Co-Rec | Punt | 4, A 36, target 40 | punt-out | punt-procedure A: Declined; psk-holding B: Accepted | B 68, down 1, target 60 |
| 87 | Unified | Pass | 1, A 23, target 40 | interception | dpi B: Offset; unified-rush B: Offset; shift A: Offset | A 23, down 1, target 40 |
| 88 | Traditional | Onside conversion | 1, A 60, target 80 | sack | holding A: Offset; contact A: Offset; interlock A: Offset; flag-removal B: Offset | A 60, down 1, target 80 |
| 89 | Co-Rec | Onside conversion | 1, A 60, target 80 | touchdown | unsportsmanlike A: Accepted | A 20, down 1, target 40 |
| 90 | Unified | Pass | 3, A 24, target 40 | unified-no-belt | roughing B: Offset; participation A: Offset | A 24, down 3, target 40 |
| 91 | Traditional | Pass | 1, A 70, target 80 | touchdown | contact A: Accepted; help A: Declined; holding A: Declined | A 66, down 1, target 80 |
| 92 | Co-Rec | Pass | 4, A 33, target 40 | interception | holding B: Offset; contact B: Offset; flag-removal A: Offset; interlock B: Offset | A 33, down 4, target 40 |
| 93 | Unified | Pass | 1, A 22, target 40 | interception | roughing B: Accepted | A 27, down 1, target 40 |
| 94 | Traditional | Run | 3, A 21, target 40 | run | holding B: Offset; formation A: Offset | A 21, down 3, target 40 |
| 95 | Co-Rec | Run | 1, A 41, target 60 | run | holding A: Accepted; equipment A: Accepted; late-contact A: Accepted | A 29, down 1, target 60 |
| 96 | Unified | Run | 4, A 34, target 40 | run | help A: Offset; formation A: Offset; diving B: Offset; flag-removal B: Offset | A 34, down 4, target 40 |
| 97 | Traditional | Try | 1, A 77, target 80 | fumble | motion A: Accepted | A 72, down 1, target 80 |
| 98 | Co-Rec | Try | 1, A 77, target 80 | incomplete | motion A: Offset; dpi B: Offset | A 77, down 1, target 80 |
| 99 | Unified | Try | 1, A 34, target 40 | touchdown | help A: Accepted; interlock A: Declined; motion A: Declined | B 35, down 1, target 20 |
| 100 | Traditional | Punt | 4, A 30, target 40 | punt-return | contact A: Offset; interlock B: Offset; flag-removal A: Offset; help B: Offset | A 30, down 4, target 40 |
