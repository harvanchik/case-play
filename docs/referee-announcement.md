# Referee Announcement

## Current behavior

`/tools/referee-announcement` is a compact **play-component generator**, not a case-play reader. The previous narrative/family library and its finite outcome catalog were replaced on November 9, 2026 at the user's request.

The main screen shows quarter/half, clock, a simple down label (1st–4th Down, Try or Onside Conversion), ball position and line to gain/Co-Rec status. A prominent unpenalized Play Result precedes one to four horizontal penalty reports and a spoken announcement below. Each row uses the existing Play Builder penalty-flag image. The timing badge follows the foul name; the fields run Foul On, When, Spot of Foul, Yardage, Offending Team (status), Calling Official. Accepted is green, Declined is red and Offset is amber. Only disqualification/ejection fouls show a player number. The shared outcome below gives a spoken announcement in manual order and a compact resulting field state. Multiple-foul introductions give team counts. Declined and offset live penalties are read first, followed by accepted live penalties and then dead-ball penalties in occurrence order. Declined penalties omit yardage; accepted penalties add “That Penalty Is Accepted” before yardage or half the distance if any penalty was declined. Offset live fouls omit yardage. Live foul titles omit “Personal Foul”; dead-ball titles retain it when present. Offensive and defensive pass interference cannot share a generated play. After-play and during-down dead-ball groups each receive their proper opening context. Final sentences give down/attempt status and clock only in two-minute mechanics; internal enforcement-selection labels are not spoken. Enforcement can be hidden for announcement practice. The old history counter/dialog is removed. The uppercase centered title matches Play Builder and omits the NIRSA subtitle. Larger referee illustrations sit to the right of the yellow announcement and share its height. DQ appears in red beside yardage; report facts use larger type. There are no case-play paragraphs or written-answer fields.

The visual style follows the Case Plays page: stone background with a faint grid, white square cards, stone borders, the existing fonts, and yellow action accents. The reference image supplied by the user informed the information hierarchy, not a dark retheme. Shared `PublicSiteNav`, `PublicNavDropdown` and `PublicSiteFooter` remain in use. The footer version remains immediately after privacy choices. No builder controllers or saved builder documents changed.

## Component model

- `src/lib/referee-announcement-model.ts`: game state, result, foul and enforcement contracts, field geometry and the 1,000-entry limit.
- `src/lib/referee-announcement.ts`: constructs game/action/result components, selects compatible fouls, resolves penalties and calculates a variant fingerprint. No narrative text is parsed or summarized to populate the screen.
- Every result supplies actual phase facts: pass completion/crossing, catch spot, possession change, run end, kick end, score/safety and intrinsic violation when applicable.
- Fouls declare compatible contexts. False starts keep the ball dead; interference requires the proper airborne legal pass; grounded fumbles cannot be returned; return fouls require a real return; Try and overtime possession by B immediately ends the play; PSK requires its receiving-team/neutral-zone/possession conditions.
- Rules options are Random, Traditional, Co-Rec and Unified. Random chooses a supported ruleset for the selected action and identifies it in Play Result. Traditional/Co-Rec use the original 80-yard rules; Unified uses the supplied summary on pp. 95–97. Four-player flag and seven-player touch remain excluded. Every play includes a penalty. Random foul count is 60% one, 30% two, 10% three; four fouls remain an explicit choice only. A separate 5% play-level gate introduces disqualification fouls, independent of foul count.
- Three- and four-foul plays extend compatible one-/two-foul cores with sequential dead-ball fouls, including fouls during the down treated as dead-ball penalties. Multiple fouls are selected as compatible sequences, not unrestricted random lists: ordinary live doubles, one chosen penalty for a team's multiple live fouls, clean hands/PSK retention, live followed by dead fouls, cancelling opposing dead-ball penalties, and intentional interference with its additional unsportsmanlike penalty.
- Enforcement determines earned series and fourth-down turnovers before administering succeeding-spot fouls. Goal-line, half-distance, loss-of-down, automatic-first, scoring carryover, Try and onside rules apply to the actual components.
- Player numbers and exact clock values do not bypass repeat detection. The signature includes meaningful field, event, phase, choice, Co-Rec and clock-administration state.

Source: the user-supplied 2025–26 NIRSA Flag & Touch Football Rules Book & Officials' Manual, 22nd edition. Individual foul cards include rule references. Current signal panels come directly from the user's three supplied sheets. The earlier app's unused legacy signal assets retain their accompanying MIT license in `static/referee-signals/LICENSE.txt`. The rulebook itself is not shipped.

The engine is a constrained practice generator, not a claim that every conceivable sequence, institutional modification or discretionary ruling is modeled. It produces playable event combinations rather than a complete simulated game with persistent scores/team discipline totals. Captain's options are selected and labeled when they affect the shown enforcement. Eligible penalties randomly vary acceptance or declination; mandatory combinations and opposing offsets/cancellations are preserved. Declined penalties do not move the ball or impose down benefits/losses; disqualifications still apply. Declined appears immediately after yardage. Only disqualification/ejection fouls display player numbers.

## Navigation and screen fit

- Clock filters: Random, Run Clock (regulation outside final-two-minute mechanics), and 2-Minute Mechanics (2nd/4th, 0:01–1:59; onside conversions only 4th). Explicit clock filters exclude overtime.
- Next: Right arrow or Space. Previous: Left arrow or Backspace. Toggle enforcement: Enter.
- Keyboard input does not intercept text/select controls, or site navigation. Arrow shortcuts remain usable while the Previous/Next buttons have focus; Enter/Space preserve native button activation.
- Previous/Next traverses the current session. Changing filters makes the next action generate a matching play instead of replaying a stale forward-history item.
- Rules, play type and one-/two-/three-/four-foul controls remain compact. Penalty names use Title Case with minor words kept lowercase. The unpenalized result appears above the penalty reports; enforcement appears below them.
- Dashboard uses the available viewport beneath the shared nav, retaining the footer. One- through four-foul layouts reserve four equal row slots so a row stays the same height regardless of foul count at a given viewport. Portrait and short-landscape arrangements remain dedicated. No clipping or scrolling is used to conceal play facts. The last 1,000 variants are remembered silently; there is no history counter, import/export dialog or control on this screen.

## Latest 1,000 variants only

The limit applies to the in-memory Previous/Next list, browser dedupe history, pending offline keys, account reads, and **physical account rows**. Old variants are evicted and may recur. This supersedes the previous unlimited semantic-coverage history.

Browser history uses IndexedDB (version 2), with localStorage fallback. The new v3 payload contains only compact `p3:` variant IDs and pending sync IDs, capped at 1,000. The old case-play history is retired because it does not identify constructed plays; IndexedDB migration replaces legacy entries and legacy localStorage is cleaned up. The parser still validates retained payloads and keeps their newest 1,000 distinct IDs.

Signed-in account sync remains owner-scoped, authenticated and protected by origin/CSRF verification, input/rate limits and no-store responses. A claim is atomic and deduplicates connected devices. Every write trims excess rows transactionally; reads trim legacy/excess history too. Local libSQL requests serialize on the shared client, with bounded busy retries for external contention. Monotonic save times establish retention order. Already-synced stale browser entries are not continuously re-uploaded; only pending offline/new IDs are merged. Offline devices cannot know another device's unsynced work until connectivity returns.

Persistence paths: `src/lib/referee-announcement-progress.ts`, `src/lib/server/db/repositories/referee-practice.ts`, `/api/account/referee-progress`. Existing migration `0010_referee_practice_progress.sql` supplies the table; no new schema migration is required for the cap. Account deletion cascades to history. Privacy/cookie descriptions and pending v1.6.0 release notes reflect the current behavior.

## Verification

- 30,000 seeded generated plays exercise variant, phase, possession, field/down bounds, intrinsic-foul, dead-ball, Try/OT and no-return-after-grounding constraints.
- Direct enforcement regressions cover half distance, grounding on the last down, interference versus roughing, earned-series/dead-ball ordering, live offsets, opposing dead-ball tens cancelling in four-foul sequences with surviving DQ (five-yard penalties remain separate), PSK/clean hands, Try/OT endings and onside loss of down.
- Repository tests insert beyond 1,000 rows and verify physical eviction, ordered reads, concurrent claims, owner isolation and removal of retired history.
- Chrome tests cover horizontal report rows and shared outcome, loaded signal/flag images, shortcuts, simple down labels, consistent punt roles, enforcement reveal, silent-history reload eviction and private cross-device account history.
- Viewport checks measure main/card content and control/footer bounds for one through four fouls at 1440×900, 1366×768, 1024×768, 390×844, 360×740 and 844×390. Screenshots were visually reviewed.

Commands:

- `node node_modules/tsx/dist/cli.mjs --test tests/*.test.ts`
- `node node_modules/svelte-check/bin/svelte-check --tsconfig ./tsconfig.json`
- `node node_modules/@playwright/test/cli.js test --config=playwright.referee.config.ts --project=chrome`

No commits, tags, pushes or production database changes were made. The pending version remains v1.6.0 under the repository's pending-release policy. Production Vercel packaging previously hit a Windows symlink EPERM; this task's final verification is recorded in the handoff.

## Officials and penalty selection (November 10, 2026)

- Reviewed supplied manual pp. 111–114 (four Ws/reporting/announcement), 133–144 (four-person scrimmage, punt, reverse and Co-Rec mechanics), and rules 10-3-2/3/8 (dead, double and multiple fouls, pp. 84–87).
- The generator uses a four-person crew: Referee, Line Judge, Field Judge and Back Judge. R handles delay, roughing, grounding and Co-Rec illegal reception; R/LJ handle false starts, shifts and illegal forward passes; LJ handles snaps, neutral-zone/formation/motion and illegal advancement. Pass/run/punt foul assignments depend on depth and possession phase; reverse coverage applies on returns. This is a constrained assignment model without lateral player coordinates, rather than a simulation of officials' exact positions.
- Team roles stay tied to the original teams throughout a drill: Offense/Defense or Kicking Team/Receiving Team. Return fouls separately identify the possession change, avoiding a switch of team labels between rows.
- Same-team ordinary live fouls compare simulated actual enforcement choices. Ranking prioritizes scoring, possession, earning/preserving a series, down advantage and field position, in that order. Thus a nominal five-yard foul can be selected over ten yards if its enforcement spot produces the worse result for the offending team. Remaining live fouls are declined. Random declination remains for eligible single-live/dead fouls.
- True live-ball double fouls offset/replay; the rulebook clean-hands/PSK exception is retained and explicitly labeled as declining the opponent's foul to retain possession, rather than an offsetting double foul. Dead-ball fouls are administered separately, with opposing tens cancelling and DQs surviving.
- Reuses `/images/penalty-flag.webp` directly. No builder component/controller or saved-document behavior was changed.


## Result and announcement refinements

- Reviewed Rule 6-1-3/4 and the penalty summary: Illegal Procedure is a punt restriction, not a generic randomly assigned scrimmage foul. S19 also signals distinct procedure-related violations, which retain their specific names (illegal snap/formation/etc.). `punt-procedure` remains restricted to punts.
- Result headings show physical outcomes before applying penalty effects. Nullified touchdowns are still shown as touchdowns in Play Result, without “apparent.” Running/complete/incomplete, sack, loose ball, interception, safety, punt return/muff/touchback and Try/conversion results use compatible components. Added explicit passer-sacked outcomes.
- Spoken announcement formatting follows the manual pp. 113–114; existing four-person reporting/coverage rules remain. It is a concise suggested announcement, not audio. Punt displays and resulting field positions consistently use K/R instead of A/B.
- The title reuses Play Builder's existing Dokdo/uppercase/tracking/shadow classes; the builder was not edited.

Announcement text uses Title Case (minor words remain lowercase and ordinals retain “3rd”). Both interference definitions display “Pass Interference”; Offense/Defense is reported separately.

## Unified scope and current constraints

Unified drills use a 40-yard goal-to-goal playing field (60 including end zones), midfield/goal lines to gain, four-down series, no punts/onside conversions, one-/two-point Tries from six/twelve yards, direct-handoff runs outside no-run zones, legal completions beyond the line, athlete/partner passing combinations, no interception returns, and LOS-based five-yard fouls with offensive loss of down/defensive automatic first where applicable. Unsportsmanlike penalties remain ten yards. Unified-specific early-rush procedure, diving and partner-to-partner reception fouls are included. Possessions after unsuccessful series, Tries and safeties restart at the opponent's five. New series is determined before after-play penalties. Live penalties use the previous spot; dead-ball penalties use the succeeding spot, including scoring carryovers. Replayed first downs retain the original line to gain. Unified overtime drills and a full roster/meaningful-involvement simulation are not generated; this is a constrained practice subset of the supplied Unified summary, not every SONA scenario.

Announcement ordering and dead-ball enforcement distinguish before-snap, during-down treated-as-dead, and after-play phases. The first foul of each dead-ball phase introduces its timing. Cancellation and DQ retention remain independent of the new rarity gate.

Verification (November 10): 124 unit tests passed, one skipped; all four Chrome flows passed. Seeded samples verify 60/30/10 foul counts, no random fourth foul, and the five-percent DQ play gate. Unified constraints/enforcement, announcement ordering, K/R punt notation, DQ-only player numbers, constant row height, browser/account history, and matching side-by-side signal/announcement bounds were checked. Six viewport layouts passed; desktop, portrait and landscape screenshots were reviewed. Svelte reported zero errors and warnings.

False Start, Encroachment (including repeated), Delay of Game and Illegal Snap omit redundant “Before the Snap”/“Dead Ball” announcement wording. Other fouls retain their required timing context; after-play timing remains explicit.

Signal artwork now uses the three sheets supplied November 10. SVG viewports crop each panel at display time, preserving the original pixels and excluding captions; no generated illustrations are substituted. The strip no longer prints signal captions/numbers below the illustrations. Declined/offset/cancelled penalties retain their foul signals followed by S10; automatic-first/loss-of-down effects are omitted when not enforced, and DQ signals survive. Sequence ordering matches the announcement and repeated S10 signals are not deduplicated. When labels use Running and Loose Ball for running/passing phases.

Signal update verification: 126 unit tests passed, one skipped; all four Chrome flows passed, including decoded sheet assets, ordered declined signals, no printed captions, six viewport fits and storage/account isolation. Explicit SVG clip rectangles prevent neighboring captions from showing through letterboxed panels. Svelte reported zero errors and warnings.


## Compatibility and presentation refinements (November 10)

Snap-stopping penalties (false start, illegal snap, delay, encroachment/repeated encroachment, disconcerting act and pre-snap substitution) generate only as solitary no-snap drills. Counts are chosen before play type so the 60/30/10 random mix remains intact; multi-foul controls exclude Before Snap and the generation API rejects that incompatible explicit filter combination. Before Snap selected explicitly always produces one foul and no DQ gate. Delay is never appended after a play. The DQ gate for general random play selection remains five percent.

The pool excludes two at-snap fouls without distinct modeled player/event causes, Unified return fouls after a dead interception, and tackles before further advancement/scoring. Tackle spots match the end of non-scoring runs. Intentional pass interference's extra unsportsmanlike penalty is reported as during-down, treated as dead. These are conservative compatibility limits, not a statement that every excluded real-world sequence is forbidden.

Traditional games randomly carry a Men's or Women's division badge; the underlying rules remain Traditional. The leading result badge is light blue for Men's, yellow for Women's, green for Co-Rec, purple for Unified. Co-Rec Open is green and Closed is rose; quarter values use yellow. Midfield spots use A/K's yard designation rather than “the.” The enforcement toggle is an accessible eye icon immediately after Clock; Enter remains a keyboard shortcut without a printed key hint.

Each announcement section/penalty renders on its own line. Accepted loss-of-down penalties always prefix the down section, including when possession changes on the fourth down. The redundant resulting-next-play line and duplicate Declined text in the yardage column are removed.

Compatibility/presentation verification: 128 unit tests passed, one skipped; all four Chrome flows passed. Twenty thousand generated plays verify isolated snap-stopping fouls, single at-snap events, terminal tackle spots, no Unified returns, and both Traditional division badges. Accepted/declined loss-of-down announcements have regression coverage. Browser checks confirm the eye button, no duplicate Declined/next-state text, separate announcement paragraphs, and six one- through four-foul viewport layouts. Svelte reports zero errors and warnings.


## Announcement sections and practice visibility

The result row starts with its rules/division badge and keeps all items vertically centered. Announcements have Result (when a touchdown, safety or touchback survives enforcement), Preamble, numbered Foul sections, Down and Clock badges. The multiple-foul introduction uses “There Are Multiple Fouls on the Play, …”; normal yardage reads “5-/10-Yard Penalty”; DQ statements repeat the number. Font sizes increase ten percent, and the signal column is wider. The timing badges say Live/Dead, while at-snap reporting says Simultaneous w/ Snap. Declined is red and Offset remains amber.

In unrevealed mode the disposition column remains visible, yardage is concealed, and the existing signal panels remain mounted but blurred and hidden from assistive announcement labels/tooltips. The DQ fact stays visible in the yardage cell. The printed announcement is concealed until reveal. Explicit spacing separates Yards and + DQ.

Section/visibility verification: 130 unit tests passed, one skipped; the expanded result-prefix tests confirm accepted scoring-team fouls suppress Result while declined fouls preserve it. All four Chrome flows passed, including hidden-mode retained dispositions, concealed yardage, blurred mounted signals, leading rules badge, section labels, and six viewport layouts. Screenshots were reviewed at desktop, portrait and short-landscape sizes. Svelte reported zero errors and warnings.

Reporting spot display now uses a dedicated predicate: all dead-ball fouls and the listed administrative, procedure, reception/advancement, belt-tampering, fighting, sideline and nonplayer fouls show a dash instead of a yardline. Internal spots and enforcement calculations remain intact. Announcement section badges inherit the adjacent text size; numbered fouls progress through related blue shades, with separate colors for Result, Preamble, Down and Clock.

Spot/badge verification: all 27 generator tests and all four Chrome flows passed. Browser checks confirm badge/body font-size parity, omitted pre-snap spot yardlines, six one- through four-foul viewport fits, and preserved browser/account history behavior. Screenshots were reviewed; Svelte reports zero errors and warnings.

Announcement timing contexts now render in their own When row immediately before the associated Foul row. Spoken wording and visible sections share the same context calculation; implied timing on snap-stopping fouls remains omitted. Single-foul drills use Foul without a number, multiple-foul introductions use Preamble, and vertical row gaps are slightly increased.

Dense announcements fit their available panel by scaling the shared badge/body font together after text, font-loading or viewport changes. Foul row heights stay independent of the number of timing sections. In short landscape, crowded announcements use balanced columns and keep When with its following foul.

Timing-section verification: all 28 generator tests and all four Chrome flows passed. Checks cover timing-before-foul ordering, unnumbered single Foul labels, Preamble, omitted implied snap timing, badge/body font parity and six viewport fits. Dense announcements are measured against their panel after content/viewport changes; no section is clipped in the checked layouts. Svelte reports zero errors and warnings.


### November 10 Unified and clock audit

Clock overrides now prioritize accepted delay of game (snap), illegal conservation (ready for play), and illegal consumption (snap) ahead of ordinary clock mechanics. Time intent is explicit in the play report; late grounding and intentionally out-of-bounds backward passes conserve time, and selected late false starts consume time. Overtime remains untimed.

Unified adds end-zone interception touchbacks at the receiving team's five, illegal backward-pass, quarterback-advance and behind-LOS reception drills, and immediately-dead no-belt ball carriers. Legal runs use direct handoffs outside no-run zones; early-rush fouls occur before a pass without a handoff and carry an automatic first down. No interception returns or one-hand-touch continuations are generated. Post-play penalties use the succeeding spot, while live fouls use the previous spot; first-down replay fouls retain the established target. Try distances remain six/twelve yards. Diving to catch is not selected as a foul. Full roster/meaningful involvement, explicit no-run-zone violation drills and Unified overtime remain outside this generator's current subset.

Audit verification: 134 unit tests passed, one skipped; all four Chrome flows passed across six viewport sizes, and Svelte reported zero errors/warnings. Focused checks cover clock override priority, Unified handoff/rush compatibility, end-zone interceptions, illegal action dependencies, succeeding-spot dead-ball enforcement and retention of the line to gain on first-down replays.

Missing required equipment is always treated as dead (signal 7), including when discovered with the snap. Generated unsportsmanlike conduct and false starts are never declined. Same-team dead penalties accumulate independently of the single accepted live penalty. Intentional pass interference uses a linked Unsportsmanlike Conduct report without an intervening timing line or an “Additional” name. Loose-ball kick/bat summaries omit redundant action-and-spot details.

Offsetting live fouls and cancelling dead-ball yardage use separate Outcome rows after all foul reports and before Down/Clock. Individual cancelled/offset foul reports retain nominal yardage without saying penalty cancelled/offset. Dead-ball cancellation wording appears only when enforced opposing cancelled yardage balances; same-team dead fouls remain cumulative.

Generated reports all start accepted. Only competing live penalties produce declines during enforcement; every declined live foul accompanies an accepted live foul. Dead reports remain accepted unless opposing dead yardage is cancelled. Return-touchdown drills exclude pre-possession fouls whose score exception would require a lone decline. Explicit enforcement inputs can still represent other rulebook captain choices.

### November 11 foul mix

A play-level draw targets 20% of generations with one or more dead-ball fouls and 80% with live fouls only. The draw is retained across compatibility retries to prevent difficult combinations from skewing the mix. Explicit Before Snap practice remains dead-ball only. Live-only drills fill all requested slots with distinct compatible reports, retaining the one-at-snap and possession-phase limits; incompatible result components are redrawn instead of adding dead fouls. The existing random 60/30/10 foul counts and roughly 5% disqualification frequency remain. Seeded checks sample every foul-count filter across mixed rules, including three/four live-foul drills.

Announcement timing is compared with the immediately preceding reported foul: a When row appears only on a context change, including transitions before/after possession and during/after the down. Linked sanctions inherit their preceding context. Repeated timing is omitted from both the labeled display and spoken announcement.

Illegal Motion and Illegal Shift are explicitly mutually exclusive in both mixed/dead and live-only generation paths, independently of the existing one-at-snap-foul limit. Seeded regression checks cover every ruleset and foul-count filter while confirming both fouls still occur separately.

Try and Onside Conversion generation excludes interception and airborne-fumble interception outcomes. Grounded attempt loose balls remain dead without a touchback/possession-change result. These drills never report an in-play possession change, return foul, or before/after-change timing; failed onside announcements say the conversion is no good without possession-change wording. The next administrative possession in enforcement is separate from the attempt result.

Signal audit (2026-11-12): checked the supplied 2025–2026 NIRSA rulebook penalty summary (pp. 91–93), final-signal mechanics (pp. 113–114), and signal chart (pp. 145–146). Illegal player equipment uses S27, distinct from missing required equipment (S23). Interlocked blocking retains S38 and S44. Final announcement signals retain foul and DQ signals in report order, then loss of down or automatic first down; unsuccessful Try/onside conversions end with S10. Offset groups conclude with one S10. Regression coverage includes illegal kicking plus after-play illegal equipment on an unsuccessful onside conversion (31, 7, 27, 9, 10).

Enforcement and announcement audit (2026-11-12): 100 reproducible drills spanning Traditional, Co-Rec, Unified, passes, runs, punts and attempts are recorded in `docs/referee-announcement-audit.md`. Completed attempt outcomes are Result rows; the next Down row is First Down, with loss-of-down wording retained when required. Possession-change first downs use Team A/B; punt first downs use Kicking/Receiving Team; ordinary first downs omit team roles. Fixed completed-pass catch bounds and Unified new-series line-to-gain calculation after succeeding-spot penalties. Targeted tests preserve the Traditional spot-enforcement gain versus Unified LOS/loss-of-down distinction.

Second enforcement audit (2026-11-12): see `docs/referee-announcement-audit-200.md` for 200 new seeded drills, original affected play numbers and the rerun. Corrected blocked-punt catch coordinates, 3–4-foul clean hands, eligible K succeeding-spot enforcement, live missing-equipment timing, Unified treated-dead down effects, and Unified defensive belt-tampering eligibility. Missing equipment is not inherently dead-ball; this supersedes the earlier equipment-timing assumption. Focused tests and both seeded audit suites pass.

Repeated 500-play audit (2026-11-12): `docs/referee-announcement-audit-500.md` records seven fresh batches and two same-seed reruns, each with 500 plays, every finding and CSV evidence. Added a reusable audit CLI and seven deterministic batch regressions. Fixed result/first-down signal coverage, overtime touchdown announcements, Unified series awards after dead penalties cross midfield, Co-Rec status after a nullified possession change, safety wording/signals, the 2:00 clock boundary and untimed-attempt clock handling. Final two fresh batches have no findings under the completed checker; all prior seeds also pass. Failed-attempt S10 remains last as requested.

Practice filters (pending v1.7.0, 2026-11-12): Men’s/Women’s selects Traditional rules and randomizes the two divisions without generating Co-Rec. Down selects the starting down (1–4); attempts are available only for Random/first down, and punts can be practiced on a specified legal down. The Penalty checklist uses the existing foul catalog, supports multiple selections and an All Penalties reset, and disables/removes selections unavailable in the chosen rules. Unified supports grounding from its line of scrimmage, with the usual offensive post-snap loss of down. The catalog disables unsupported punt, Co-Rec-only and pass/kick scenarios for Unified rather than inventing those scenarios. Every report in a constrained drill must be selected, including intrinsic and DQ-related reports. Repeated holding/contact reports may represent distinct players. Incompatible combinations return a visible no-match message without replacing the current play or adding other penalties. All filters participate in the Previous/Next filter key. Turnovers now say “Loss of Down, Resulting in a Turnover on Downs” when applicable; announcement text never names Team A/B, while punt roles remain. Validation: combined-filter unit cases, all seven 500-play audit seeds, and desktop/mobile Chrome coverage of selection, disabled options and an incompatible hidden-answer drill.

Custom practice controls (pending v1.7.0, 2026-11-12): every filter uses `PracticeFilterDropdown.svelte`, with ARIA combobox/listbox semantics, active-option navigation, Tab, arrows, Home/End, type-ahead, Enter/Space, Escape and outside-pointer dismissal. Rules order is Random, Traditional, Men’s/Women’s, Co-Rec, Unified. Try and Onside Conversion are Down options; Pass/Run or Pre-Snap can be combined with them. Play now shows Pre-Snap and Simultaneous w/ Snap consecutively. Pre-snap and snap-only drills currently require one foul; incompatible counts are disabled in the menu and rejected by the generator. Snap-only generation accepts only At-the-snap foul reports and preserves numeric starting downs. Unified pre-snap Try enforcement keeps the Try available for replay. Penalty choices group internal team/rules variants under one base title, expand selected groups to only the IDs supported by the selected rules, and display muted catalog categories beside each title. Only Illegal Advancement and Illegal Reception carry a Co-Rec category; shared titles may list more than one category. Traditional categories remain available under Unified where the Unified adapter supports that base foul. All Penalties is a selectable checked option for unrestricted practice; multiple selections use square borders and green checks. Validation includes grouping and attempt/snap generation regressions, the seven 500-play audits (snap-only requests use one foul), and desktop/mobile browser checks for keyboard navigation, dismissal, selection styling and generation. Earlier native-select browser tests were migrated to the same custom controls.

Presentation alignment (pending v1.7.0, 2026-11-12): Referee Announcement release notes now have their own section in both the pending release and v1.6.0; Across the App is reserved for cross-tool/application-wide updates in the versioning guide and repository instructions. The title uses the flag football builder’s container-based font clamp, zero heading margins/padding, matching desktop top placement, and 8px header bottom padding. All six filter inputs have equal widths at each breakpoint; menus open at their input’s left edge and wrap within the remaining viewport width. Verified against actual builder title metrics and desktop/mobile dropdown bounds in browser regressions.

Independent foul locations (pending v1.7.0, 2026-11-12): reviewed NIRSA 7-10, 9-4, 10-2 and 10-3 goal-line/safety provisions. `docs/referee-announcement-foul-locations.md` records location constraints, the former shared-spot cause, the non-carrier versus runner distinction, end-zone representations and enforcement examples. Default candidates and repeated selected fouls now independently sample valid locations; PI is beyond the line, KCI remains at its live catch, and PSK stays beyond the neutral zone. Own-end-zone and interception-touchback fouls receive their correct basic spots and safety treatment, with Unified LOS rules kept separate. The display names end-zone foul locations explicitly. Regression coverage includes 499/500 varied four-holding drills, end-zone PI and PSK cases, direct safety/touchback examples, and eight 500-play audit seeds.

### 2026-11-12 — Compatible dropdown defaults

- Added a shared compatibility normalizer for Referee Announcement filters (`src/lib/referee-practice-filters.ts`). The newest choice is retained; the smallest set of conflicting controls resets to Random / Random Play / Random Down / All Penalties, leaving compatible choices alone.
- Rules changes reset unsupported plays, attempt types and penalty selections. Play, down, foul-count and penalty changes also resolve pre-snap, simultaneous-snap, punt/attempt, pass-only, kick-only and single-event restrictions in either direction.
- Removed cross-filter disabling of Play options so selecting a new play can reset its conflicting controls. Ruleset exclusions remain disabled.
- Verified six focused compatibility tests, three Chrome browser scenarios (including keyboard interaction and successful generation after a conflicting penalty change), and Svelte diagnostics with no errors or warnings.

### 2026-11-12 — Penalty select-all and exclusions

- All Penalties now checks every enabled penalty. Individual checks can be removed to exclude fouls, while unavailable ruleset options remain unchecked. Toggling All Penalties off clears every check.
- All penalties and no penalties now have distinct filter states. The empty selection displays No Penalties and prompts for at least one selection before generating another play.
- Verified select-all, exclusions, disabled options, clear-all, restoring all selections and existing combined filters in three Chrome tests; six compatibility tests pass, and Svelte reports no errors or warnings.

### 2026-11-12 — Hidden disqualification yardage

- Moved the foul-row DQ indicator inside the enforcement reveal condition. Hidden yardage consistently displays a dash; revealing enforcement restores yardage and DQ together.
- Verified a Fighting drill in Chrome through hide and reveal, including the yardage placeholder and restored DQ indicator.

### 2026-11-12 — Touchdown and Try announcement wording

- Standing touchdowns now include the offense’s elected point value in the Result row. The Down row announces “Try for 1/2/3” instead of “point Try next,” including overtime touchdowns.
- Live fouls on touchdown plays now receive a During the Play timing context when there was no possession change; possession-change and after-play timing retain their specific contexts. Consecutive reports sharing a timing context continue to share a When row.
- Verified all three Traditional Try values, live touchdown fouls, before/after possession-change fouls and after-play fouls. All 77 announcement tests and seeded audits pass.

### 2026-11-12 — Single-event foul repetitions

Rulebook review: supplied 2025–2026 NIRSA PDF, 7-7 (one legal forward pass), 9-3-2 (roughing the legal passer), 7-10 (interference during that pass), 6-1/6-2 (punt and protected catch), 4-1-2 (dead-ball conditions), and Unified early-rush restrictions. Existing pre-snap/snap-time and intrinsic-event limits remain in place.

The selected-penalty generator could fill multiple report slots with Roughing the Passer or other reports referring to the same modeled event. Added one-report limits for roughing, OPI/DPI, kick-catching interference, illegal punt procedure, Unified early rush and a terminal tackle. The model has one forward-pass opportunity, one protected kick reception and one terminal tackle; multiple participants in that same opportunity are not generated as independent repetitions. This is a generator representation limit, not a claim that separate participants can never commit separate acts under the rulebook. Separate ordinary live contact/holding acts and dead-ball conduct remain repeatable. Already-limited illegal passes/receptions, illegal kicks/bats, advancement, and belt tampering retain their limits.

Random foul count uses one report when the selection contains only single-event penalties. Explicit incompatible multi-foul filters reset through the existing dropdown compatibility behavior. Mixed selections can still generate multiple distinct compatible reports, without adding unselected fouls.

Verification: 85 tests passed, including 1,600 newly generated four-foul mixed-selection drills, single-penalty duplicate rejection, Random-count usability, repeatable four-report drills, filter resets and the existing seeded audits. The audit helper now flags repeated single-event penalties.

### 2026-11-12 — Filter reset, Try replay wording and readable foul facts

- Added a reset icon immediately before the enforcement eye button with matching button/icon dimensions. It restores all six dropdown defaults and clears filter messages without changing the current reveal state or play.
- Replayed Try announcements now say Replay Try for the elected point value (1, 2 or 3).
- Offense/kicking foul roles are red; defense/receiving roles are blue. Enlarged foul values to match title sizes and aligned their first lines on desktop. Enlarged and unified foul-fact, scoreboard and Announcement labels, with responsive sizes for smaller screens.
- Verified reset values, icon dimensions/order, reveal-state preservation, role colors, value alignment and matching label sizes in Chrome. Inspected desktop and 390px mobile screenshots. All 86 announcement/filter tests and seeded audits passed.

### 2026-11-12 — Scoreboard play context

- The top Down value shows Try for the elected point value, and 4th Down (Punt) for a fourth-down punt. Other downs and Onside Conversion retain their existing labels.
- Removed the redundant play-type text between the rules badge and green play result.
- Verified both scoreboard cases and result adjacency in Chrome, with the existing keyboard/dropdown scenario also passing. All 71 referee announcement tests pass.

### 2026-11-12 — Co-Rec status and pass participants

- Added a Status announcement directly after Down and before Clock: This Down Is Open/Closed, using the enforced next-down status. Other rulesets do not receive this row.
- Added explicit passer and receiver gender facts for Co-Rec forward and backward passes. Incomplete and intercepted passes identify the intended receiver; spikes and grounding identify the passer and explicitly say No intended receiver; sacks and pre-snap plays do not invent a thrown pass. Completed pairs remain consistent with man-to-man versus woman-involved enforcement.
- Replaced vague completion details with a compact labeled passer → receiver display: men in blue, women in yellow. Gender metadata is part of the generated variant key and does not consume or alter the enforcement random stream.
- Checked supplied rulebook 7-7-3B–I (pp. 59–60): man-to-man completions close the next completion, woman-involved positive gains open it, illegal receptions stay closed, and other fouls do not erase the completion’s status effect.
- Verified 1,500 Co-Rec pass drills, all four gender pairings, completion consistency, status placement and non-Co-Rec exclusion. All 80 referee tests/audits passed, Chrome checks passed, and Svelte diagnostics were clean.

### 2026-11-12 — Rules, Play and Fouls multi-selection

- Converted the three requested controls to the same square green checkbox multi-select used by Penalty. Random/Random Play selects all enabled choices; clearing it clears that control, and individual choices can be included or excluded. Clock and Down remain single-selection controls.
- Generation shuffles legal combinations of selected rules, plays and foul counts, tries only those combinations, and retains penalty/down/clock restrictions. Select-all includes simultaneous-snap practice and four-foul counts where legal. Empty selection prompts for a choice rather than silently broadening the drill.
- Adapted conflict resets, ruleset availability, penalty expansion, reset defaults and keyboard browser helpers to the multiple-choice state. Unsupported ruleset actions remain disabled. Also retained first-line foul-value alignment when a value wraps.
- Verification: the nine-test custom-filter Chrome suite passed, along with combined penalty/down and hidden-DQ checks. Ninety existing/new unit and audit tests passed, plus the additional select-all coverage test; final compatibility tests cover 120 generated selected-combination drills, resets and empty controls. Svelte diagnostics were clean.

### 2026-11-12 — Chronological reports and possession-change fouls

- Replaced disposition-first report sorting with offense/K live fouls followed by defense/R live fouls, chronological by phase within each group, then chronological dead-ball fouls. Snap fouls precede running fouls; shared ordering also drives timing contexts and signals.
- Removed return/pre-return exclusions from the three foul-selection paths and added recurring eligible clean-hands and PSK drills. All other filter and play restrictions remain enforced.
- Verified rulebook 10-3-3 clean hands and PSK exceptions, end-of-kick PSK enforcement and the return-foul safety alternative. Detailed findings, fixes, sources and measured frequencies are recorded in `docs/referee-announcement-cop-audit.md`.
- All 94 unit/audit tests passed, including 10,000 additional generated plays. Before/after-possession foul rates measured 9.5% for Random-rule generator defaults and 21.12% for the UI all-selected mixture.

### 2026-11-12 — Status signals, Down/Period multi-selects and compact controls

- Added the rulebook Open play (S40) / Closed play (S41) artwork as the final Co-Rec signal, following every foul, down and no-score signal. Confirmed both numbers against the existing supplied signal sheet 3 (rulebook p. 146).
- Down now uses checkbox multi-selection. Added a matching Period control with 1st–4th Quarter and Overtime, including select-all, clear-all, reset and compatibility handling.
- Period filters drive game creation directly: selected regulation quarters do not randomly become overtime; Overtime creates an untimed overtime possession. Unified, onside-conversion, attempt and clock restrictions are checked before generating a combination. Unsupported overtime and onside options remain disabled for Unified-only drills.
- The scoreboard spells out Overtime. All seven equal-width filter inputs plus reset and reveal buttons share a single responsive row; labels sit above inputs. Tightened the mobile Overtime value to fit its cell.
- Verified selected down/period combinations, overtime clock/stage, restrictions, conflict resets, final status artwork, keyboard behavior and one-row geometry at 1440, 1100, 768 and 390px. All 96 unit/audit tests passed; all ten custom-filter Chrome scenarios passed (the keyboard scenario reran after updating its multi-select setup); Svelte diagnostics were clean. Inspected desktop and mobile screenshots.
- The continuing 10,000-play possession-change audit remains above the requested frequency after adding down/period sampling: generator defaults 475/5000 (9.5%); UI all-selected mixture 714/5000 (14.28%).

### 2026-11-12 — Full-size scrolling footer

- Removed all Referee Announcement footer-size overrides, including mobile and short-screen reductions. The shared footer now uses the same typography, spacing and padding as Play Builder.
- The tool occupies the available viewport below navigation; the footer follows it in the page's scrollable content. Removed the page's forced vertical-scroll lock.
- Verified footer styling against Play Builder at 1440×1100 and 1200×800, tool navigation within the initial viewport, and scrolling to the complete footer/version link. Updated layout checks to allow the intentional footer scroll area.

- Follow-up verification: the one-to-four-foul layout audit now uses a reproducible browser random seed and passes at 1440×900, 1366×768, 1024×768, 390×844, 360×740 and 844×390. The navigation row sizes to its buttons; compact screens reserve sufficient space for foul rows and use tighter announcement spacing. The shared footer remains full size at every breakpoint.

### December 4 — Declined-first announcements

Declined fouls are announced before all remaining foul reports, in phase order across teams. Reports within the same phase retain their original order. Accepted reports retain their existing live-team and dead-phase ordering. Timing rows and signals follow the same spoken order. Hidden enforcement now uses the Accept / Decline heading and conceals Offset text while keeping Accepted and Declined visible.

Release verification (December 4): 202 unit tests passed, one skipped; all six Chrome flows passed across the initial run and corrected checks, including six viewport sizes. Svelte reported zero errors and warnings. Compact phones use smaller fact text and a balanced announcement area so four foul reports fit without clipping while preserving the centered title/icon alignment.
