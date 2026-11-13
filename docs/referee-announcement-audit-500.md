# Repeated 500-play referee audit — 2026-11-12

## Outcome

Seven fresh 500-play batches (3,500 sampled drills; 3,456 distinct variant fingerprints across the saved original batches), plus two 500-play same-seed reruns after the first fixes. The final two fresh batches, rounds 6 and 7, each have zero findings under the complete final check set. All seven seeds also pass the final regression suite, so earlier cases are rechecked after every correction. These results cover the inspected conditions; they are not a proof that every possible generated football scenario is correct.

91 sampled drills had a confirmed finding during this audit, with overlapping findings counted once per drill. Focused rule examples exposed additional edge cases listed separately below. An exploratory 500-play pass using the earlier audit harness preceded the controlled runs; it is not included in the totals above.

## Reproduction and coverage

Run `pnpm audit:referee -- 20261507 round-7`, or `node node_modules/tsx/dist/cli.mjs scripts/audit-referee-announcement.ts 20261507 round-7`. Each invocation generates 500 drills, writes a full temporary JSON snapshot under `tmp/referee-audits`, and exits nonzero on a finding. `tests/referee-announcement-audit.test.ts` runs all seven seeds. `tests/helpers/referee-audit.ts` contains the checks, separately from the production generator and enforcer.

The rotating matrix covers Traditional, Co-Rec and Unified; all supported actions including Before Snap; one through four fouls; and Random, Run Clock and Two-Minute Mechanics. Random clock mode includes overtime. Completed and incomplete passes, sacks, handoffs, fumbles, intercepted loose balls, punts and muffs, touchbacks, scores, safeties, and offset/declined/accepted/cancelled sanctions appear in the saved samples. Both the previous 100/200-drill audit tests and larger existing generator suites remain active.

Checked coordinates and event descriptions, return paths, intrinsic foul dependencies, incompatible foul pairs, down/line-to-gain bounds and direction, half-distance arithmetic, possession eligibility, no-snap behavior, PSK conditions, equipment timing, Unified no-run/flag-belt/interception restrictions, Co-Rec restrictions, attempt/scoring announcements, result/down signals and artwork, and late-clock mechanics. Reviewed rule-specific cases rather than relying on coordinate bounds alone.

## Round log

Counts below reflect retrospective application of the completed timing review to the saved original snapshots. Rounds 3–5 initially had no findings under the earlier checker; the later timing review identified the listed cases and expanded the checker. The final test suite regenerates every seed with the fixed code and requires zero findings.

| Round | Seed | Drills | Affected original drills | Evidence |
| --- | --- | --- | --- | --- |
| round-1 | 20261501 | 500 | 86 | [All 500 records](audits/referee-500/round-1.csv) |
| round-2 | 20261502 | 500 | 1 | [All 500 records](audits/referee-500/round-2.csv) |
| round-3 | 20261503 | 500 | 1 | [All 500 records](audits/referee-500/round-3.csv) |
| round-4 | 20261504 | 500 | 2 | [All 500 records](audits/referee-500/round-4.csv) |
| round-5 | 20261505 | 500 | 1 | [All 500 records](audits/referee-500/round-5.csv) |
| round-6 | 20261506 | 500 | 0 | [All 500 records](audits/referee-500/round-6.csv) |
| round-7 | 20261507 | 500 | 0 | [All 500 records](audits/referee-500/round-7.csv) |

The first and second same-seed reruns each generated 500 drills without findings from the checks available at that stage. Changed random-number consumption can alter later records, so deterministic focused tests reproduce the rule defects independently of a sample's later random sequence.

## Every sampled finding

- **first-down-signal** (75 findings): round-1 #1, round-1 #3, round-1 #5, round-1 #7, round-1 #8, round-1 #22, round-1 #26, round-1 #43, round-1 #44, round-1 #58, round-1 #61, round-1 #79, round-1 #80, round-1 #84, round-1 #96, round-1 #116, round-1 #120, round-1 #134, round-1 #151, round-1 #152, round-1 #162, round-1 #169, round-1 #170, round-1 #180, round-1 #182, round-1 #187, round-1 #188, round-1 #192, round-1 #197, round-1 #205, round-1 #206, round-1 #224, round-1 #233, round-1 #256, round-1 #259, round-1 #260, round-1 #277, round-1 #278, round-1 #287, round-1 #295, round-1 #296, round-1 #300, round-1 #310, round-1 #311, round-1 #313, round-1 #314, round-1 #315, round-1 #322, round-1 #331, round-1 #332, round-1 #349, round-1 #350, round-1 #367, round-1 #368, round-1 #382, round-1 #383, round-1 #385, round-1 #386, round-1 #390, round-1 #397, round-1 #402, round-1 #403, round-1 #404, round-1 #422, round-1 #433, round-1 #439, round-1 #440, round-1 #449, round-1 #457, round-1 #458, round-1 #473, round-1 #475, round-1 #476, round-1 #490, round-1 #495.
- **try-result-signal** (3 findings): round-1 #9, round-1 #153, round-1 #165.
- **touchdown-signal** (6 findings): round-1 #25, round-1 #41, round-1 #97, round-1 #199, round-1 #291, round-1 #306.
- **touchback-signal** (6 findings): round-1 #61, round-1 #134, round-1 #259, round-1 #278, round-1 #331, round-1 #439.
- **untimed-attempt-clock** (6 findings): round-1 #121, round-1 #388, round-3 #265, round-4 #281, round-4 #481, round-5 #212.
- **line-to-gain** (1 findings): round-2 #123.

### Missing or misplaced signals

The opening touchdown and touchback outcomes lacked their result signals, successful Try signals appeared after the foul reports, and earned first downs lacked S8 unless they were automatic. Result signals now accompany opening results (touchdown/successful Try S5, safety S6, touchback S7); ordinary earned first downs get S8 in the final down segment. Failed attempts retain the user's requested final no-good S10, with loss of down immediately before it when applicable. S6/S7/S8 labels identify their actual chart meanings. See the supplied NIRSA 2025–2026 rulebook signal chart, pp. 145–146, and final-announcement mechanics, pp. 113–114.

### Unified midfield award (round 2, play 123)

Previous state: first down at A-18, midfield target 20. A's illegal reception enforces five yards from the line of scrimmage to 13 and consumes the down. B's treated-dead illegal equipment then moves it to 23; B's after-play contact moves it to 28. The original code said second down toward target 20, already behind the ball. The corrected result is first down at coordinate 28 with goal-line target 40. Determine the earned series after all succeeding-spot enforcement, while preserving a turnover already established before dead-ball enforcement. References: Unified possessions/penalties, pp. 97; standard series and dead-ball enforcement principles.

### Untimed-attempt clock (six sampled plays)

Try/onside outcomes in the final two minutes could inherit a ready restart or illegal time-conservation intent from the ordinary-play grounding/backward-pass generator. The game clock is stopped for these attempts and restarts on the following scrimmage snap (3-2-7F, p. 36). Attempts now keep a snap restart, do not generate time-conservation intent, and explicitly announce “The Clock Will Start on the Next Scrimmage Snap.” Illegal grounding to avoid a yardage loss remains available. The known cases are indexed above, including those discovered while revisiting initially clean rounds.

## Additional confirmed edge cases fixed with direct regressions

- **Overtime touchdown:** enforcement could correctly preserve a score while Result omitted the touchdown and Down failed to announce the next Try, because both announcement branches only recognized Scrimmage. Overtime touchdowns now use the same result/next-Try announcement. References: overtime and touchdown provisions; final-announcement mechanics.
- **Nullified Co-Rec possession change:** a positive A run before an intercepted airborne fumble, followed by fouls that nullify the change, could leave a closed down closed. Such a down is open under 7-7-3E (p. 59). Added a mixed pre-/post-change foul regression; the generator need not routinely create that particular mixed-phase combination for the enforcer to handle it correctly.
- **Penalty enforced as a safety:** grounding from coordinate zero incorrectly announced “Half the Distance to the Goal” despite safety enforcement, and lacked the safety signal. It now omits impossible mark-off wording and signals the safety. References: 8-8-1C and 10-3-9.
- **Exactly 2:00:** clock restart logic included 120 seconds but announcement visibility required less than 120. The two-minute boundary now includes the clock statement. Reference: 3-2-6, p. 36.

## Checker correction (not an application defect)

The first checker incorrectly assumed a no-snap drill must always keep the same down number. A defensive dead-ball penalty can reach the line to gain and earn first down. Original round-1 “no-snap” flags at 96, 120, 180, 197, 233, 287, 300, 322 and 449 were false positives; the checker was corrected and those flags are excluded from defect counts. Their independently missing first-down signals remained real findings.

## Verification

63 referee tests pass, including seven independent 500-play seed regressions and focused edge cases. The expanded final checks report zero findings for all seven regenerated seeds. Svelte diagnostics: zero errors and warnings. Version remains in the pending 1.6.3 release; nothing was committed or published.
