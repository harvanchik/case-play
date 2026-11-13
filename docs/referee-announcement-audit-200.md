# Second referee-announcement audit — 2026-11-12

200 new seeded drills (seed 20261113), rotating Traditional/Co-Rec/Unified, Pass/Run/Try/Punt/Onside conversion, and one to four fouls. Unsupported Unified actions use Pass. The original sample and the post-fix rerun use the same seed and filter sequence. Corrections change random-number consumption, so rerun rows are a new deterministic sample rather than one-to-one replacements for original rows. Focused regressions separately reproduce each defect.

Coordinates increase from A's goal (0) to B's goal (80, or 40 for Unified). A score shown in the generated result is provisional; accepted scoring-team fouls may nullify it.

## Original findings

34 original drills had one or more of the following confirmed defects. Counts overlap.

- Unified treated-dead foul added down consequence: 3 drills (3, 39, 171).
- Blocked punt kept a phantom downfield catch: 3 drills (10, 26, 190).
- Three/four-foul clean-hands option omitted: 13 drills (11, 35, 40, 56, 71, 100, 116, 131, 155, 160, 175, 176, 191).
- Equipment missing at snap incorrectly treated as dead: 9 drills (23, 32, 37, 53, 59, 123, 125, 145, 179).
- K foul missing succeeding-spot option: 10 drills (40, 41, 70, 71, 85, 116, 130, 146, 175, 191).
- Unified defender given a flag-belt tampering foul: 1 drills (75).

| Original # | Variant, action, result | Defect | Original next state |
| --- | --- | --- | --- |
| 3 | Unified, Pass, complete | Unified treated-dead foul added down consequence | B at 35, down 1 |
| 10 | Traditional, Punt, punt-blocked | Blocked punt kept a phantom downfield catch | A at 15, down 4 |
| 11 | Co-Rec, Punt, punt-return | Three/four-foul clean-hands option omitted | A at 42, down 4 |
| 23 | Co-Rec, Try, sack | Equipment missing at snap incorrectly treated as dead | A at 35, down 1 |
| 26 | Co-Rec, Punt, punt-blocked | Blocked punt kept a phantom downfield catch | A at 17, down 4 |
| 32 | Co-Rec, Pass, complete | Equipment missing at snap incorrectly treated as dead | A at 70, down 1 |
| 35 | Co-Rec, Run, airborne-fumble | Three/four-foul clean-hands option omitted | A at 71, down 1 |
| 37 | Traditional, Try, touchdown | Equipment missing at snap incorrectly treated as dead | B at 61, down 1 |
| 39 | Unified, Try, incomplete | Unified treated-dead foul added down consequence | A at 24, down 2 |
| 40 | Traditional, Punt, punt-return | Three/four-foul clean-hands option omitted; K foul missing succeeding-spot option | A at 26, down 4 |
| 41 | Co-Rec, Punt, punt-return | K foul missing succeeding-spot option | A at 30, down 4 |
| 53 | Co-Rec, Try, fumble | Equipment missing at snap incorrectly treated as dead | B at 71, down 1 |
| 56 | Co-Rec, Punt, punt-return | Three/four-foul clean-hands option omitted | A at 63, down 4 |
| 59 | Co-Rec, Onside conversion, touchdown | Equipment missing at snap incorrectly treated as dead | A at 25, down 1 |
| 70 | Traditional, Punt, punt-muff-r | K foul missing succeeding-spot option | A at 16, down 4 |
| 71 | Co-Rec, Punt, punt-touchback | Three/four-foul clean-hands option omitted; K foul missing succeeding-spot option | A at 58, down 4 |
| 75 | Unified, Pass, incomplete | Unified defender given a flag-belt tampering foul | A at 17, down 1 |
| 85 | Traditional, Punt, punt-muff-r | K foul missing succeeding-spot option | A at 35, down 4 |
| 100 | Traditional, Punt, punt-return | Three/four-foul clean-hands option omitted | A at 37, down 4 |
| 116 | Co-Rec, Punt, punt-return | Three/four-foul clean-hands option omitted; K foul missing succeeding-spot option | A at 5, down 4 |
| 123 | Unified, Pass, interception | Equipment missing at snap incorrectly treated as dead | B at 9, down 1 |
| 125 | Co-Rec, Run, run | Equipment missing at snap incorrectly treated as dead | A at 10, down 4 |
| 130 | Traditional, Punt, punt-muff-r | K foul missing succeeding-spot option | B at 74, down 1 |
| 131 | Co-Rec, Punt, punt-return-td | Three/four-foul clean-hands option omitted | A at 46, down 4 |
| 145 | Traditional, Punt, punt-muff-ground | Equipment missing at snap incorrectly treated as dead | B at 62, down 1 |
| 146 | Co-Rec, Punt, punt-touchback | K foul missing succeeding-spot option | B at 61, down 1 |
| 155 | Co-Rec, Run, airborne-fumble | Three/four-foul clean-hands option omitted | A at 44, down 4 |
| 160 | Traditional, Punt, punt-return-td | Three/four-foul clean-hands option omitted | A at 59, down 4 |
| 171 | Unified, Run, touchdown | Unified treated-dead foul added down consequence | B at 25, down 1 |
| 175 | Traditional, Punt, punt-return | Three/four-foul clean-hands option omitted; K foul missing succeeding-spot option | A at 9, down 4 |
| 176 | Co-Rec, Punt, punt-return | Three/four-foul clean-hands option omitted | A at 39, down 4 |
| 179 | Co-Rec, Onside conversion, run | Equipment missing at snap incorrectly treated as dead | A at 72.5, down 1 |
| 190 | Traditional, Punt, punt-blocked | Blocked punt kept a phantom downfield catch | A at 6, down 4 |
| 191 | Co-Rec, Punt, punt-return | Three/four-foul clean-hands option omitted; K foul missing succeeding-spot option | A at 68, down 4 |

## Rule checks and corrections

- Blocked punt: set the kick-end and K catch to the behind-the-line dead-ball location rather than retaining the initial randomly generated downfield catch. Regression checks require the catch and kick end behind the previous spot.
- Clean hands (10-3-3, pp. 85–86): support all three/four-foul combinations, decline every opponent live foul, and let the opponent select the most advantageous of the retaining team's multiple fouls. Preserve the offset option if retention would concede a safety. The existing Try/overtime exclusion remains.
- K fouls (10-3-13, pp. 89–90, and the example on p. 81): when R will next put the ball in play, allow snap/procedure and other eligible K fouls to enforce from the succeeding spot while R keeps possession. Kick-catching interference retains its separate spot/previous-spot options. Return fouls retain their running-play enforcement.
- Missing required equipment (1-4-5, p. 21): distinguish live-ball equipment fouls from dead-ball equipment fouls. A foul present at the snap is live, with S23 and live enforcement; dead-ball equipment fouls retain S7/S23. This corrects earlier tests that incorrectly required every equipment foul to be dead.
- Unified treated-dead conduct: preserve separately enforced yardage while preventing an additional loss of down or automatic first down from a dead-ball sanction. In the original Try example 39 this removes the contradictory “Loss of Down, Replay the Try.” References: Unified summary p. 97 and standard treated-dead conduct provisions.
- Unified flag belts (summary p. 97): defenders do not have to wear belts. Restrict generated belt-tampering drills to the offensive team.
- Also corrected the generated endpoint event text to use the finalized result coordinate and supplied the accessible label for the successful-Try signal.

## Verification and limits

51 referee-announcement tests pass, including a new 200-drill deterministic audit and focused rule examples for these corrections. Checked field bounds, catch/dead-ball geometry, possession, down range, directional lines to gain, required intrinsic fouls, missing-equipment timing, Unified dead-ball down effects and flag-belt eligibility, eligible K succeeding-spot choices, and three/four-foul clean hands. No violations of those checks remain in the rerun. The previous 100-drill audit and larger existing generation suites also pass. This is evidence for the checked situations, not an exhaustive proof of every possible interpretation or generated play.

## Post-fix 200-play sample

| # | Variant | Action | Previous down/spot/target | Unpenalized result and coordinates | Foul decisions | Next state |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | Traditional | Pass | 2 at 77, target 80 | complete; end 73, catch 73 | participation A: Accepted | A at 67, down 2, target 80 |
| 2 | Co-Rec | Pass | 3 at 48, target 60 | complete; end 53, catch 47 | motion A: Declined; flag-guard A: Accepted | A at 39, down 3, target 60 |
| 3 | Unified | Pass | 4 at 8, target 20 | complete; end 23, catch 21 | motion A: Accepted; unsportsmanlike B: Accepted; late-contact B: Accepted | A at 19, down 4, target 20 |
| 4 | Traditional | Run | 3 at 70, target 80 | touchdown; end 80, catch 75 | holding A: Accepted; interlock A: Declined; formation A: Declined; hurdle A: Declined | A at 61, down 3, target 80 |
| 5 | Co-Rec | Run | 2 at 29, target 40 | fumble; end 30, catch 30 | motion A: Accepted | A at 24, down 2, target 40 |
| 6 | Unified | Run | 2 at 7, target 20 | run; end 4, catch 7 | holding B: Offset; formation A: Offset | A at 7, down 2, target 20 |
| 7 | Traditional | Try | 1 at 77, target 80 | sack; end 75, catch 77 | strip B: Accepted; unsportsmanlike B: Cancelled; official-contact A: Cancelled | A at 78.5, down 1, target 80 |
| 8 | Co-Rec | Try | 1 at 60, target 80 | sack; end 56, catch 60 | flag-removal B: Offset; formation A: Offset; strip B: Offset; help A: Offset | A at 60, down 1, target 80 |
| 9 | Unified | Try | 1 at 34, target 40 | touchdown; end 40, catch 39 | participation A: Accepted | A at 29, down 1, target 40 |
| 10 | Traditional | Punt | 4 at 35, target 40 | punt-return; end 45, catch 47 | motion A: Accepted; punt-procedure A: Declined | B at 40, down 1, target 20 |
| 11 | Co-Rec | Punt | 4 at 49, target 60 | punt-out; end 68, catch 68 | participation A: Declined; punt-procedure A: Declined; psk-holding B: Accepted | B at 74, down 1, target 60 |
| 12 | Unified | Pass | 3 at 18, target 20 | sack; end 14, catch 18 | diving A: Accepted; flag-guard A: Declined; contact A: Declined; motion A: Declined | A at 13, down 4, target 20 |
| 13 | Traditional | Onside conversion | 1 at 60, target 80 | complete; end 64, catch 57 | contact B: Accepted | A at 72, down 1, target 80 |
| 14 | Co-Rec | Onside conversion | 1 at 60, target 80 | spike; end 60, catch 60 | formation A: Offset; roughing B: Offset | A at 60, down 1, target 80 |
| 15 | Unified | Pass | 1 at 7, target 20 | complete; end 28, catch 27 | equipment A: Offset; interlock A: Offset; holding B: Offset | A at 7, down 1, target 20 |
| 16 | Traditional | Pass | 2 at 40, target 60 | complete; end 45, catch 41 | shift A: Offset; contact B: Offset; help A: Offset; roughing B: Offset | A at 40, down 2, target 60 |
| 17 | Co-Rec | Pass | 3 at 72, target 80 | incomplete; end 72, catch 72 | participation A: Accepted | A at 62, down 3, target 80 |
| 18 | Unified | Pass | 2 at 10, target 20 | complete; end 15, catch 12 | shift A: Declined; opi A: Accepted | A at 5, down 3, target 20 |
| 19 | Traditional | Run | 1 at 68, target 80 | airborne-fumble; end 71, catch 76 | interlock B: Accepted; strip A: Declined; flag-guard B: Declined | B at 77, down 1, target 60 |
| 20 | Co-Rec | Run | 2 at 70, target 80 | touchdown; end 80, catch 75 | holding B: Offset; strip B: Offset; contact A: Offset; participation A: Offset | A at 70, down 2, target 80 |
| 21 | Unified | Run | 1 at 7, target 20 | run; end 20, catch 7 | interlock A: Accepted | A at 3.5, down 2, target 20 |
| 22 | Traditional | Try | 1 at 77, target 80 | grounding; end 73, catch 73 | grounding A: Accepted; late-contact A: Accepted | B at 56, down 1, target 40 |
| 23 | Co-Rec | Try | 1 at 77, target 80 | spike; end 77, catch 77 | formation A: Offset; roughing B: Offset; illegal-equipment B: Accepted | A at 78.5, down 1, target 80 |
| 24 | Unified | Try | 1 at 34, target 40 | touchdown; end 40, catch 39 | unsportsmanlike A: Accepted; late-contact B: Accepted; late-contact A: Accepted; late-contact B: Accepted | B at 30, down 1, target 20 |
| 25 | Traditional | Punt | 4 at 28, target 40 | punt-out; end 43, catch 43 | participation A: Accepted | B at 33, down 1, target 20 |
| 26 | Co-Rec | Punt | 4 at 76, target 80 | punt-return; end 78, catch 79 | strip A: Accepted; fighting B: Accepted | B at 74, down 1, target 60 |
| 27 | Unified | Pass | 2 at 5, target 20 | touchdown; end 40, catch 10 | flag-removal B: Accepted; fighting A: Cancelled; unsportsmanlike B: Cancelled | A at 33, down 1, target 40 |
| 28 | Traditional | Onside conversion | 1 at 60, target 80 | touchdown; end 80, catch 65 | holding B: Offset; equipment A: Offset; help A: Offset; roughing B: Offset | A at 60, down 1, target 80 |
| 29 | Co-Rec | Onside conversion | 1 at 60, target 80 | run; end 74, catch 60 | unsportsmanlike A: Accepted | B at 20, down 1, target 0 |
| 30 | Unified | Pass | 4 at 19, target 20 | unified-no-belt; end 20, catch 20 | motion A: Offset; unified-rush B: Offset | A at 19, down 4, target 20 |
| 31 | Traditional | Pass | 2 at 18, target 20 | sack; end 15, catch 18 | contact B: Offset; interlock A: Offset; flag-guard A: Offset | A at 18, down 2, target 20 |
| 32 | Co-Rec | Pass | 3 at 22, target 40 | interception; end 45, catch 67 | interlock B: Accepted; contact A: Declined; holding A: Declined; flag-removal A: Declined | B at 63, down 1, target 60 |
| 33 | Unified | Pass | 1 at 14, target 20 | complete; end 16, catch 15 | unified-reception A: Accepted | A at 9, down 2, target 20 |
| 34 | Traditional | Run | 2 at 28, target 40 | airborne-fumble; end 0, catch 53 | contact B: Accepted; flag-guard B: Declined | B at 23, down 1, target 20 |
| 35 | Co-Rec | Run | 2 at 61, target 80 | run; end 74, catch 61 | hurdle A: Offset; flag-guard A: Offset; flag-removal B: Offset | A at 61, down 2, target 80 |
| 36 | Unified | Run | 3 at 30, target 40 | run; end 27, catch 30 | diving A: Offset; equipment A: Offset; help A: Offset; contact B: Offset | A at 30, down 3, target 40 |
| 37 | Traditional | Try | 1 at 60, target 80 | complete; end 67, catch 63 | interlock A: Accepted | A at 55, down 1, target 80 |
| 38 | Co-Rec | Try | 1 at 60, target 80 | touchdown; end 80, catch 65 | opi A: Accepted; hurdle A: Declined | A at 50, down 1, target 80 |
| 39 | Unified | Try | 1 at 28, target 40 | run; end 31, catch 28 | strip B: Offset; participation A: Offset; hurdle A: Offset | A at 28, down 1, target 40 |
| 40 | Traditional | Punt | 4 at 14, target 20 | punt-muff-r; end 5, catch 21 | participation A: Declined; psk-holding B: Accepted; punt-procedure A: Declined; kci A: Declined | B at 61, down 1, target 60 |
| 41 | Co-Rec | Punt | 4 at 57, target 60 | punt-out; end 64, catch 64 | punt-procedure A: Accepted | B at 59, down 1, target 40 |
| 42 | Unified | Pass | 3 at 29, target 40 | sack; end 28, catch 29 | holding B: Offset; participation A: Offset | A at 29, down 3, target 40 |
| 43 | Traditional | Onside conversion | 1 at 60, target 80 | run; end 70, catch 60 | holding A: Accepted; illegal-equipment B: Accepted; late-contact B: Accepted | B at 50, down 1, target 40 |
| 44 | Co-Rec | Onside conversion | 1 at 60, target 80 | complete; end 74, catch 64 | strip B: Offset; flag-removal B: Offset; shift A: Offset; holding A: Offset | A at 60, down 1, target 80 |
| 45 | Unified | Pass | 4 at 5, target 20 | unified-short-catch; end 4, catch 4 | unified-reception A: Accepted | B at 35, down 1, target 20 |
| 46 | Traditional | Pass | 2 at 54, target 60 | spike; end 54, catch 54 | motion A: Offset; roughing B: Offset | A at 54, down 2, target 60 |
| 47 | Co-Rec | Pass | 4 at 63, target 80 | touchdown; end 80, catch 68 | dpi B: Offset; strip B: Offset; contact A: Offset | A at 63, down 4, target 80 |
| 48 | Unified | Pass | 2 at 20, target 40 | unified-no-belt; end 21, catch 21 | motion A: Offset; unified-rush B: Offset; roughing B: Offset; dpi B: Offset | A at 20, down 2, target 40 |
| 49 | Traditional | Run | 4 at 4, target 20 | airborne-fumble; end 11, catch 30 | participation A: Accepted | A at 2, down 4, target 20 |
| 50 | Co-Rec | Run | 4 at 70, target 80 | run; end 69, catch 70 | holding A: Offset; contact B: Offset | A at 70, down 4, target 80 |
| 51 | Unified | Run | 3 at 14, target 20 | run; end 22, catch 14 | motion A: Offset; interlock A: Offset; contact B: Offset | A at 14, down 3, target 20 |
| 52 | Traditional | Try | 1 at 77, target 80 | complete; end 78, catch 78 | equipment A: Accepted; late-contact B: Accepted; unsportsmanlike B: Cancelled; illegal-equipment A: Cancelled | A at 76, down 1, target 80 |
| 53 | Co-Rec | Try | 1 at 70, target 80 | incomplete; end 70, catch 70 | unsportsmanlike A: Accepted | B at 56, down 1, target 40 |
| 54 | Unified | Try | 1 at 28, target 40 | run; end 35, catch 28 | interlock A: Accepted; flag-guard A: Declined | B at 35, down 1, target 20 |
| 55 | Traditional | Punt | 4 at 71, target 80 | punt-out; end 74, catch 74 | motion A: Declined; punt-procedure A: Declined; psk-holding B: Accepted | B at 77, down 1, target 60 |
| 56 | Co-Rec | Punt | 4 at 49, target 60 | punt-return; end 52, catch 52 | holding B: Accepted; flag-guard B: Declined; contact B: Declined; strip A: Declined | B at 62, down 1, target 60 |
| 57 | Unified | Pass | 4 at 36, target 40 | touchdown; end 40, catch 40 | unified-reception A: Accepted | B at 35, down 1, target 20 |
| 58 | Traditional | Onside conversion | 1 at 60, target 80 | spike; end 60, catch 60 | equipment A: Offset; roughing B: Offset | A at 60, down 1, target 80 |
| 59 | Co-Rec | Onside conversion | 1 at 60, target 80 | touchdown; end 80, catch 65 | flag-guard A: Accepted; motion A: Declined; interlock A: Declined | B at 30, down 1, target 20 |
| 60 | Unified | Pass | 4 at 31, target 40 | unified-short-catch; end 30, catch 30 | unified-reception A: Accepted; late-contact A: Accepted; unsportsmanlike B: Cancelled; illegal-equipment A: Cancelled | B at 30, down 1, target 20 |
| 61 | Traditional | Pass | 2 at 43, target 60 | interception; end 0, catch 67 | help B: Accepted | B at 15, down 1, target 0 |
| 62 | Co-Rec | Pass | 4 at 39, target 40 | sack; end 37, catch 39 | shift A: Accepted; unsportsmanlike A: Accepted | A at 24, down 4, target 40 |
| 63 | Unified | Pass | 4 at 18, target 20 | complete; end 19, catch 19 | roughing B: Offset; participation A: Offset; dpi B: Offset | A at 18, down 4, target 20 |
| 64 | Traditional | Run | 3 at 47, target 60 | touchdown; end 80, catch 52 | hurdle A: Offset; flag-guard A: Offset; flag-removal B: Offset; holding A: Offset | A at 47, down 3, target 60 |
| 65 | Co-Rec | Run | 4 at 37, target 40 | touchdown; end 80, catch 42 | unsportsmanlike A: Accepted | A at 50, down 1, target 80 |
| 66 | Unified | Run | 1 at 7, target 20 | unified-no-belt; end 6, catch 6 | motion A: Accepted; official-contact B: Accepted | A at 13.5, down 1, target 20 |
| 67 | Traditional | Try | 1 at 70, target 80 | run; end 77, catch 70 | holding A: Declined; hurdle A: Declined; equipment A: Accepted | A at 65, down 1, target 80 |
| 68 | Co-Rec | Try | 1 at 77, target 80 | run; end 79, catch 77 | motion A: Offset; flag-removal B: Offset; help A: Offset; holding A: Offset | A at 77, down 1, target 80 |
| 69 | Unified | Try | 1 at 28, target 40 | run; end 27, catch 28 | help A: Accepted | B at 35, down 1, target 20 |
| 70 | Traditional | Punt | 4 at 13, target 20 | punt-return; end 9, catch 20 | kci A: Declined; equipment A: Accepted | B at 4.5, down 1, target 0 |
| 71 | Co-Rec | Punt | 4 at 24, target 40 | punt-return-td; end 0, catch 67 | flag-removal A: Accepted; strip A: Declined; contact A: Declined | B at 5, down 1, target 0 |
| 72 | Unified | Pass | 3 at 5, target 20 | incomplete; end 5, catch 5 | roughing B: Offset; dpi B: Offset; unified-rush B: Offset; motion A: Offset | A at 5, down 3, target 20 |
| 73 | Traditional | Onside conversion | 1 at 60, target 80 | illegal-forward; end 61, catch 61 | illegal-forward A: Accepted | B at 30, down 1, target 20 |
| 74 | Co-Rec | Onside conversion | 1 at 60, target 80 | run; end 73, catch 60 | formation A: Accepted; help A: Declined | B at 30, down 1, target 20 |
| 75 | Unified | Pass | 3 at 24, target 40 | unified-no-belt; end 25, catch 25 | roughing B: Offset; shift A: Offset; unified-rush B: Offset | A at 24, down 3, target 40 |
| 76 | Traditional | Pass | 4 at 66, target 80 | complete; end 76, catch 64 | shift A: Offset; roughing B: Offset; hurdle A: Offset; strip B: Offset | A at 66, down 4, target 80 |
| 77 | Co-Rec | Pass | 1 at 43, target 60 | incomplete; end 43, catch 43 | fighting A: Accepted | A at 33, down 2, target 60 |
| 78 | Unified | Pass | 1 at 27, target 40 | interception; end 30, catch 30 | roughing B: Accepted; fighting B: Accepted | A at 36, down 1, target 40 |
| 79 | Traditional | Run | 3 at 48, target 60 | run; end 65, catch 48 | strip B: Offset; shift A: Offset; flag-guard A: Offset | A at 48, down 3, target 60 |
| 80 | Co-Rec | Run | 4 at 3, target 20 | touchdown; end 80, catch 8 | contact B: Accepted; illegal-equipment A: Cancelled; late-contact A: Accepted; late-contact B: Cancelled | A at 65, down 1, target 80 |
| 81 | Unified | Run | 2 at 27, target 40 | unified-no-belt; end 26, catch 26 | equipment A: Accepted | A at 22, down 2, target 40 |
| 82 | Traditional | Try | 1 at 60, target 80 | complete; end 65, catch 58 | roughing B: Offset; equipment A: Offset | A at 60, down 1, target 80 |
| 83 | Co-Rec | Try | 1 at 77, target 80 | run; end 73, catch 77 | formation A: Offset; strip B: Offset; hurdle A: Offset | A at 77, down 1, target 80 |
| 84 | Unified | Try | 1 at 34, target 40 | run; end 29, catch 34 | interlock A: Offset; formation A: Offset; strip B: Offset; diving B: Offset | A at 34, down 1, target 40 |
| 85 | Traditional | Punt | 4 at 59, target 60 | punt-out; end 66, catch 66 | psk-holding B: Accepted | B at 75, down 1, target 60 |
| 86 | Co-Rec | Punt | 4 at 34, target 40 | punt-out; end 74, catch 74 | motion A: Declined; psk-holding B: Accepted | B at 77, down 1, target 60 |
| 87 | Unified | Pass | 2 at 35, target 40 | sack; end 34, catch 35 | strip B: Offset; shift A: Offset; flag-removal B: Offset | A at 35, down 2, target 40 |
| 88 | Traditional | Onside conversion | 1 at 60, target 80 | touchdown; end 80, catch 65 | strip B: Offset; formation A: Offset; holding B: Offset; interlock A: Offset | A at 60, down 1, target 80 |
| 89 | Co-Rec | Onside conversion | 1 at 60, target 80 | run; end 61, catch 60 | participation A: Accepted | B at 30, down 1, target 20 |
| 90 | Unified | Pass | 1 at 36, target 40 | incomplete; end 36, catch 36 | opi A: Accepted; motion A: Declined | A at 31, down 2, target 40 |
| 91 | Traditional | Pass | 2 at 12, target 20 | touchdown; end 80, catch 17 | motion A: Accepted; contact A: Declined; interlock A: Declined | A at 7, down 2, target 20 |
| 92 | Co-Rec | Pass | 4 at 70, target 80 | incomplete; end 70, catch 70 | participation A: Accepted; illegal-equipment A: Accepted; unsportsmanlike A: Accepted; fighting A: Accepted | A at 30, down 4, target 80 |
| 93 | Unified | Pass | 1 at 8, target 20 | unified-short-catch; end 7, catch 7 | unified-reception A: Accepted | A at 4, down 2, target 20 |
| 94 | Traditional | Run | 2 at 46, target 60 | touchdown; end 80, catch 51 | help A: Declined; hurdle A: Accepted | A at 64, down 1, target 80 |
| 95 | Co-Rec | Run | 1 at 8, target 20 | touchdown; end 80, catch 13 | hurdle A: Accepted; flag-guard A: Declined; late-contact B: Accepted | A at 36, down 1, target 40 |
| 96 | Unified | Run | 4 at 14, target 20 | run; end 15, catch 14 | flag-guard A: Offset; motion A: Offset; strip B: Offset; diving A: Offset | A at 14, down 4, target 20 |
| 97 | Traditional | Try | 1 at 60, target 80 | complete; end 59, catch 59 | shift A: Accepted | A at 55, down 1, target 80 |
| 98 | Co-Rec | Try | 1 at 77, target 80 | touchdown; end 80, catch 80 | roughing B: Offset; equipment A: Offset | A at 77, down 1, target 80 |
| 99 | Unified | Try | 1 at 28, target 40 | touchdown; end 40, catch 33 | roughing B: Offset; participation A: Offset; contact A: Offset | A at 28, down 1, target 40 |
| 100 | Traditional | Punt | 4 at 76, target 80 | punt-muff-ground; end 78, catch 78 | equipment A: Declined; psk-holding B: Accepted; kci A: Declined; punt-procedure A: Declined | B at 79.5, down 1, target 60 |
| 101 | Co-Rec | Punt | 4 at 22, target 40 | punt-return-td; end 0, catch 33 | contact A: Accepted | B at 10, down 1, target 0 |
| 102 | Unified | Pass | 4 at 33, target 40 | unified-no-belt; end 34, catch 34 | motion A: Offset; unified-rush B: Offset | A at 33, down 4, target 40 |
| 103 | Traditional | Onside conversion | 1 at 60, target 80 | incomplete; end 60, catch 60 | roughing B: Offset; equipment A: Offset; dpi B: Offset | A at 60, down 1, target 80 |
| 104 | Co-Rec | Onside conversion | 1 at 60, target 80 | touchdown; end 80, catch 65 | opi A: Offset; formation A: Offset; strip B: Offset; contact B: Offset | A at 60, down 1, target 80 |
| 105 | Unified | Pass | 3 at 19, target 20 | complete; end 20, catch 20 | dpi B: Accepted | A at 24, down 1, target 40 |
| 106 | Traditional | Pass | 3 at 75, target 80 | sack; end 67, catch 75 | holding B: Accepted; strip B: Declined | A at 77.5, down 3, target 80 |
| 107 | Co-Rec | Pass | 1 at 19, target 20 | interception; end 19, catch 34 | participation A: Offset; dpi B: Offset; roughing B: Offset | A at 19, down 1, target 20 |
| 108 | Unified | Pass | 4 at 35, target 40 | complete; end 38, catch 37 | holding A: Offset; strip B: Offset; hurdle A: Offset; dpi B: Offset | A at 35, down 4, target 40 |
| 109 | Traditional | Run | 1 at 22, target 40 | illegal-kick; end 20, catch 20 | illegal-kick A: Accepted | A at 10, down 1, target 40 |
| 110 | Co-Rec | Run | 3 at 9, target 20 | run; end 33, catch 9 | motion A: Accepted; contact A: Declined | A at 4.5, down 3, target 20 |
| 111 | Unified | Run | 3 at 14, target 20 | touchdown; end 40, catch 19 | contact B: Offset; flag-removal B: Offset; diving A: Offset | A at 14, down 3, target 20 |
| 112 | Traditional | Try | 1 at 60, target 80 | sack; end 57, catch 60 | strip B: Offset; participation A: Offset; holding A: Offset; contact A: Offset | A at 60, down 1, target 80 |
| 113 | Co-Rec | Try | 1 at 60, target 80 | run; end 68, catch 60 | flag-removal B: Accepted | A at 74, down 1, target 80 |
| 114 | Unified | Try | 1 at 28, target 40 | run; end 24, catch 28 | contact A: Accepted; hurdle A: Declined | B at 35, down 1, target 20 |
| 115 | Traditional | Punt | 4 at 14, target 20 | punt-muff-ground; end 49, catch 49 | punt-procedure A: Declined; formation A: Declined; psk-holding B: Accepted | B at 59, down 1, target 40 |
| 116 | Co-Rec | Punt | 4 at 9, target 20 | punt-return; end 63, catch 68 | help B: Declined; contact A: Declined; hurdle B: Accepted; strip A: Declined | B at 73, down 1, target 60 |
| 117 | Unified | Pass | 2 at 22, target 40 | touchdown; end 40, catch 27 | contact B: Accepted | A at 37, down 1, target 40 |
| 118 | Traditional | Onside conversion | 1 at 60, target 80 | complete; end 74, catch 60 | strip B: Offset; help A: Offset | A at 60, down 1, target 80 |
| 119 | Co-Rec | Onside conversion | 1 at 60, target 80 | touchdown; end 80, catch 65 | dpi B: Offset; holding B: Offset; equipment A: Offset | A at 60, down 1, target 80 |
| 120 | Unified | Pass | 3 at 4, target 20 | complete; end 5, catch 5 | motion A: Offset; unified-rush B: Offset; roughing B: Offset; opi A: Offset | A at 4, down 3, target 20 |
| 121 | Traditional | Pass | 4 at 70, target 80 | complete; end 68, catch 67 | interlock A: Accepted | A at 60, down 4, target 80 |
| 122 | Co-Rec | Pass | 2 at 67, target 80 | complete; end 62, catch 62 | shift A: Offset; roughing B: Offset | A at 67, down 2, target 80 |
| 123 | Unified | Pass | 1 at 14, target 20 | complete; end 20, catch 20 | unified-rush B: Offset; participation A: Offset; dpi B: Offset | A at 14, down 1, target 20 |
| 124 | Traditional | Run | 2 at 10, target 20 | run; end 13, catch 10 | contact B: Offset; strip B: Offset; hurdle A: Offset; participation A: Offset | A at 10, down 2, target 20 |
| 125 | Co-Rec | Run | 4 at 48, target 60 | fumble; end 55, catch 55 | unsportsmanlike B: Accepted | B at 65, down 1, target 60 |
| 126 | Unified | Run | 1 at 34, target 40 | run; end 33, catch 34 | strip B: Offset; formation A: Offset | A at 34, down 1, target 40 |
| 127 | Traditional | Try | 1 at 60, target 80 | sack; end 51, catch 60 | contact A: Offset; tackle B: Offset; official-contact A: Accepted | A at 50, down 1, target 80 |
| 128 | Co-Rec | Try | 1 at 60, target 80 | touchdown; end 80, catch 65 | help A: Offset; flag-removal B: Offset; strip B: Offset; equipment A: Offset | A at 60, down 1, target 80 |
| 129 | Unified | Try | 1 at 34, target 40 | unified-no-belt; end 35, catch 35 | dpi B: Accepted | A at 37, down 1, target 40 |
| 130 | Traditional | Punt | 4 at 75, target 80 | punt-muff-r; end 72, catch 77 | holding B: Accepted; strip A: Declined | B at 76.5, down 1, target 60 |
| 131 | Co-Rec | Punt | 4 at 10, target 20 | punt-muff-ground; end 33, catch 33 | punt-procedure A: Accepted; kci A: Declined; late-contact B: Accepted | B at 38, down 1, target 20 |
| 132 | Unified | Pass | 3 at 8, target 20 | sack; end 1, catch 8 | shift A: Offset; diving A: Offset; unified-rush B: Offset; holding A: Offset | A at 8, down 3, target 20 |
| 133 | Traditional | Onside conversion | 1 at 60, target 80 | spike; end 60, catch 60 | formation A: Accepted | B at 30, down 1, target 20 |
| 134 | Co-Rec | Onside conversion | 1 at 60, target 80 | run; end 55, catch 60 | contact B: Offset; formation A: Offset | A at 60, down 1, target 80 |
| 135 | Unified | Pass | 2 at 24, target 40 | sack; end 23, catch 24 | flag-guard A: Offset; motion A: Offset; flag-removal B: Offset | A at 24, down 2, target 40 |
| 136 | Traditional | Pass | 1 at 65, target 80 | complete; end 65, catch 63 | unsportsmanlike A: Accepted; fighting B: Cancelled; illegal-equipment A: Cancelled; fighting A: Accepted | A at 45, down 2, target 80 |
| 137 | Co-Rec | Pass | 4 at 31, target 40 | incomplete; end 31, catch 31 | fighting B: Accepted | B at 41, down 1, target 40 |
| 138 | Unified | Pass | 1 at 21, target 40 | touchdown; end 40, catch 26 | hurdle A: Accepted; fighting B: Accepted | A at 26, down 2, target 40 |
| 139 | Traditional | Run | 3 at 13, target 20 | airborne-fumble; end 63, catch 68 | interlock B: Accepted; help B: Declined; contact B: Declined | B at 73, down 1, target 60 |
| 140 | Co-Rec | Run | 2 at 19, target 20 | run; end 31, catch 19 | interlock A: Offset; shift A: Offset; strip B: Offset; contact B: Offset | A at 19, down 2, target 20 |
| 141 | Unified | Run | 4 at 34, target 40 | touchdown; end 40, catch 39 | holding A: Accepted | B at 35, down 1, target 20 |
| 142 | Traditional | Try | 1 at 60, target 80 | complete; end 55, catch 55 | formation A: Offset; roughing B: Offset | A at 60, down 1, target 80 |
| 143 | Co-Rec | Try | 1 at 77, target 80 | incomplete; end 77, catch 77 | equipment A: Offset; dpi B: Offset; roughing B: Offset | A at 77, down 1, target 80 |
| 144 | Unified | Try | 1 at 28, target 40 | touchdown; end 40, catch 33 | equipment A: Offset; strip B: Offset; hurdle A: Offset; interlock A: Offset | A at 28, down 1, target 40 |
| 145 | Traditional | Punt | 4 at 15, target 20 | punt-out; end 64, catch 64 | equipment A: Accepted | B at 59, down 1, target 40 |
| 146 | Co-Rec | Punt | 4 at 45, target 60 | punt-muff-ground; end 49, catch 49 | kci A: Accepted; fighting A: Accepted | B at 29, down 1, target 20 |
| 147 | Unified | Pass | 2 at 21, target 40 | unified-no-belt; end 22, catch 22 | formation A: Offset; unified-rush B: Offset; roughing B: Offset | A at 21, down 2, target 40 |
| 148 | Traditional | Onside conversion | 1 at 60, target 80 | run; end 70, catch 60 | motion A: Offset; flag-guard A: Offset; holding B: Offset; hurdle A: Offset | A at 60, down 1, target 80 |
| 149 | Co-Rec | Onside conversion | 1 at 60, target 80 | sack; end 59, catch 60 | interlock A: Accepted | B at 30, down 1, target 20 |
| 150 | Unified | Pass | 2 at 13, target 20 | sack; end 11, catch 13 | diving B: Offset; shift A: Offset | A at 13, down 2, target 20 |
| 151 | Traditional | Pass | 1 at 76, target 80 | touchdown; end 80, catch 80 | dpi B: Offset; formation A: Offset; roughing B: Offset | A at 76, down 1, target 80 |
| 152 | Co-Rec | Pass | 4 at 33, target 40 | interception; end 29, catch 42 | hurdle B: Accepted; holding B: Declined; flag-removal A: Declined; help B: Declined | B at 50, down 1, target 40 |
| 153 | Unified | Pass | 1 at 34, target 40 | sack; end 31, catch 34 | contact B: Accepted | A at 37, down 1, target 40 |
| 154 | Traditional | Run | 2 at 51, target 60 | run; end 67, catch 51 | hurdle A: Accepted; holding A: Declined | A at 48, down 2, target 60 |
| 155 | Co-Rec | Run | 4 at 76, target 80 | run; end 71, catch 76 | contact A: Accepted; motion A: Declined; interlock A: Declined | A at 66, down 4, target 80 |
| 156 | Unified | Run | 1 at 13, target 20 | touchdown; end 40, catch 18 | strip B: Offset; diving A: Offset; flag-removal B: Offset; flag-guard A: Offset | A at 13, down 1, target 20 |
| 157 | Traditional | Try | 1 at 77, target 80 | illegal-bat; end 77, catch 73 | illegal-bat A: Accepted | A at 63, down 1, target 80 |
| 158 | Co-Rec | Try | 1 at 60, target 80 | sack; end 59, catch 60 | interlock A: Offset; flag-removal B: Offset | A at 60, down 1, target 80 |
| 159 | Unified | Try | 1 at 28, target 40 | complete; end 31, catch 30 | dpi B: Offset; unified-rush B: Offset; hurdle A: Offset | A at 28, down 1, target 40 |
| 160 | Traditional | Punt | 4 at 75, target 80 | punt-muff-r; end 75, catch 79 | kci A: Accepted; equipment A: Declined; unsportsmanlike B: Accepted; unsportsmanlike B: Accepted | B at 77.25, down 1, target 60 |
| 161 | Co-Rec | Punt | 4 at 4, target 20 | punt-return; end 46, catch 74 | unsportsmanlike B: Accepted | B at 56, down 1, target 40 |
| 162 | Unified | Pass | 4 at 35, target 40 | incomplete; end 35, catch 35 | motion A: Offset; unified-rush B: Offset | A at 35, down 4, target 40 |
| 163 | Traditional | Onside conversion | 1 at 60, target 80 | run; end 76, catch 60 | hurdle A: Accepted; participation A: Declined; contact A: Declined | B at 30, down 1, target 20 |
| 164 | Co-Rec | Onside conversion | 1 at 60, target 80 | sack; end 55, catch 60 | help A: Accepted; contact A: Declined; participation A: Declined; flag-guard A: Declined | B at 30, down 1, target 20 |
| 165 | Unified | Pass | 4 at 32, target 40 | unified-no-belt; end 33, catch 33 | dpi B: Accepted | A at 36, down 1, target 40 |
| 166 | Traditional | Pass | 2 at 43, target 60 | complete; end 50, catch 45 | participation A: Offset; holding B: Offset | A at 43, down 2, target 60 |
| 167 | Co-Rec | Pass | 2 at 54, target 60 | sack; end 51, catch 54 | participation A: Offset; flag-removal B: Offset; contact A: Offset | A at 54, down 2, target 60 |
| 168 | Unified | Pass | 1 at 7, target 20 | sack; end 1, catch 7 | interlock A: Offset; participation A: Offset; holding A: Offset; diving B: Offset | A at 7, down 1, target 20 |
| 169 | Traditional | Run | 3 at 7, target 20 | safety; end 0, catch 7 | motion A: Accepted | A at 3.5, down 3, target 20 |
| 170 | Co-Rec | Run | 3 at 22, target 40 | illegal-kick; end 21, catch 21 | illegal-kick A: Accepted; late-contact A: Accepted | A at 5.5, down 3, target 40 |
| 171 | Unified | Run | 4 at 14, target 20 | touchdown; end 40, catch 19 | hurdle A: Accepted; help A: Declined; participation A: Declined | B at 35, down 1, target 20 |
| 172 | Traditional | Try | 1 at 60, target 80 | sack; end 55, catch 60 | interlock A: Offset; flag-guard A: Offset; hurdle A: Offset; flag-removal B: Offset | A at 60, down 1, target 80 |
| 173 | Co-Rec | Try | 1 at 60, target 80 | run; end 58, catch 60 | contact A: Accepted | A at 50, down 1, target 80 |
| 174 | Unified | Try | 1 at 34, target 40 | complete; end 35, catch 35 | equipment A: Offset; dpi B: Offset | A at 34, down 1, target 40 |
| 175 | Traditional | Punt | 4 at 21, target 40 | punt-muff-k; end 61, catch 61 | unsportsmanlike B: Cancelled; fighting A: Cancelled; official-contact B: Accepted | A at 70.5, down 1, target 80 |
| 176 | Co-Rec | Punt | 4 at 37, target 40 | punt-return; end 24, catch 43 | motion A: Declined; punt-procedure A: Declined; psk-holding B: Accepted; kci A: Declined | B at 77, down 1, target 60 |
| 177 | Unified | Pass | 3 at 24, target 40 | sack; end 23, catch 24 | unsportsmanlike A: Accepted | A at 13, down 4, target 40 |
| 178 | Traditional | Onside conversion | 1 at 60, target 80 | complete; end 58, catch 58 | formation A: Offset; roughing B: Offset | A at 60, down 1, target 80 |
| 179 | Co-Rec | Onside conversion | 1 at 60, target 80 | run; end 69, catch 60 | equipment A: Accepted; illegal-equipment A: Accepted; illegal-equipment A: Accepted | B at 10, down 1, target 0 |
| 180 | Unified | Pass | 4 at 16, target 20 | touchdown; end 40, catch 21 | help A: Accepted; opi A: Declined; contact A: Declined; equipment A: Declined | B at 35, down 1, target 20 |
| 181 | Traditional | Pass | 1 at 70, target 80 | sack; end 68, catch 70 | hurdle A: Accepted | A at 60, down 1, target 80 |
| 182 | Co-Rec | Pass | 3 at 51, target 60 | incomplete; end 51, catch 51 | motion A: Offset; roughing B: Offset | A at 51, down 3, target 60 |
| 183 | Unified | Pass | 1 at 29, target 40 | unified-short-catch; end 28, catch 28 | unified-reception A: Accepted; illegal-equipment A: Accepted; unsportsmanlike A: Accepted | A at 7, down 2, target 40 |
| 184 | Traditional | Run | 2 at 71, target 80 | airborne-fumble; end 56, catch 79 | holding A: Declined; contact B: Accepted; flag-guard B: Declined; flag-removal A: Declined | B at 72, down 1, target 60 |
| 185 | Co-Rec | Run | 4 at 8, target 20 | fumble; end 11, catch 16 | participation A: Accepted | A at 4, down 4, target 20 |
| 186 | Unified | Run | 4 at 22, target 40 | touchdown; end 40, catch 27 | interlock A: Accepted; flag-guard A: Declined | B at 35, down 1, target 20 |
| 187 | Traditional | Try | 1 at 77, target 80 | touchdown; end 80, catch 80 | roughing B: Offset; participation A: Offset; dpi B: Offset | A at 77, down 1, target 80 |
| 188 | Co-Rec | Try | 1 at 70, target 80 | run; end 66, catch 70 | participation A: Offset; holding B: Offset; hurdle A: Offset; help A: Offset | A at 70, down 1, target 80 |
| 189 | Unified | Try | 1 at 34, target 40 | touchdown; end 40, catch 39 | holding A: Accepted | B at 35, down 1, target 20 |
| 190 | Traditional | Punt | 4 at 31, target 40 | punt-return; end 33, catch 55 | flag-guard B: Accepted; holding A: Declined | B at 50, down 1, target 40 |
| 191 | Co-Rec | Punt | 4 at 54, target 60 | punt-muff-k; end 72, catch 72 | punt-procedure A: Declined; shift A: Declined; kci A: Accepted | A at 44, down 4, target 60 |
| 192 | Unified | Pass | 3 at 7, target 20 | unified-no-belt; end 8, catch 8 | participation A: Offset; opi A: Offset; unified-rush B: Offset; roughing B: Offset | A at 7, down 3, target 20 |
| 193 | Traditional | Onside conversion | 1 at 60, target 80 | backward; end 61, catch 61 | unsportsmanlike B: Accepted | B at 40, down 1, target 20 |
| 194 | Co-Rec | Onside conversion | 1 at 60, target 80 | touchdown; end 80, catch 65 | interlock A: Accepted; participation A: Declined | B at 30, down 1, target 20 |
| 195 | Unified | Pass | 4 at 28, target 40 | complete; end 29, catch 29 | participation A: Offset; roughing B: Offset; unified-rush B: Offset | A at 28, down 4, target 40 |
| 196 | Traditional | Pass | 2 at 70, target 80 | complete; end 75, catch 71 | holding A: Offset; opi A: Offset; participation A: Offset; contact B: Offset | A at 70, down 2, target 80 |
| 197 | Co-Rec | Pass | 4 at 4, target 20 | spike; end 4, catch 4 | fighting B: Accepted | B at 14, down 1, target 0 |
| 198 | Unified | Pass | 3 at 9, target 20 | interception; end 31, catch 31 | motion A: Offset; dpi B: Offset | A at 9, down 3, target 20 |
| 199 | Traditional | Run | 3 at 68, target 80 | run; end 77, catch 68 | strip B: Offset; participation A: Offset; contact B: Offset | A at 68, down 3, target 80 |
| 200 | Co-Rec | Run | 2 at 31, target 40 | run; end 47, catch 31 | strip B: Offset; help A: Offset; formation A: Offset; contact B: Offset | A at 31, down 2, target 40 |
