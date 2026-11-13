# Possession-change fouls and report ordering — 2026-11-12

## Findings and corrections

| Finding | Correction |
| --- | --- |
| Reports were grouped by Accepted/Declined/Offset disposition. An offensive running foul could precede an offensive snap foul. | Live reports now list A/offense (K on punts), then B/defense (R on punts), in phase order within each team. Dead-ball reports follow in phase order. Same-phase reports retain their recorded order. Text, WHEN rows and signals use the same ordering. |
| Three selection paths rejected any mixture of Return and non-Return live fouls. | Removed that artificial restriction from ordinary, mixed/dead-ball and selected-penalty generation. |
| Clean-hands enforcement existed but the generator seldom supplied the necessary scenarios. | Added a sampling branch for eligible multi-foul Traditional/Co-Rec scrimmage plays, including interceptions, airborne-fumble possession changes and punts. It supplies an A/K foul before possession changes and a B/R return foul, or eligible PSK foul. |
| An older audit assumed every clean-hands opportunity must retain B possession. | Corrected the audit to allow the rulebook's offset alternative when accepting B's return foul would concede a safety. Added explicit checks for dirty hands, required declines and the chosen receiving-team penalty. |

## Rulebook verification

Source: supplied **2025–2026 NIRSA Flag & Touch Football**, `C:/Users/harvanchikj/Downloads/NIRSA FLAG RULES.pdf`.

- **10-3-3, p. 85:** A team last gaining possession may retain it only if it did not foul before the final change of possession and declines its opponents' live penalties. If it fouled before the turnover, or accepts the opponent penalty, the double foul offsets and the down is replayed.
- **10-3-3 exceptions 1–2, p. 85:** Clean hands excludes Try/overtime double fouls. Under the PSK exception, R must decline K's applicable fouls. Dead-ball, unsportsmanlike and nonplayer penalties keep their separate enforcement.
- **10-2-4 exception 2, pp. 83–84:** PSK requires an eligible receiving-team foul beyond the neutral zone during an eligible punt, with R next putting the ball in play. The end of the kick is the basic spot, subject to all-but-one enforcement.
- **10-3-3 example, pp. 85–86:** Interception in B's end zone, B flag guarding in that end zone and A holding on the return may offset. Declining A's foul to enforce B's would concede a safety. The existing enforcement retains this alternative; PSK has its own mandatory-decline exception.

The enforcement engine already implemented these clean-hands and PSK choices. This change makes the scenarios reachable and audits them, rather than substituting a blanket rule that possession must always be retained.

## Verification

A reproducible 10,000-play audit (seed 2026111271) checked all plays with the expanded geometry, rules, reporting-order and clean-hands checks:

| Generation mixture | Plays with both pre-COP and return fouls | PSK with opposing-team fouls | Clean-hands enforcements |
| --- | ---: | ---: | ---: |
| 5,000 default generator plays, Random rules | 475 (9.5%) | 107 | 567 |
| 5,000 UI all-selected combinations | 1,056 (21.12%) | 203 | 1,184 |

The before/after metric requires a real Return-phase foul and does not count PSK alone as an after-possession foul. Each mixture exceeds the requested 5%. Generation continues to honor filters: one-foul, pre-snap, simultaneous-snap, Unified, Try and overtime restrictions cannot be overridden to force a possession-change drill.

Added focused examples for snap-before-running reports, team grouping, both timing contexts, clean-hands retention, dirty-hands offsets, PSK's end-of-kick enforcement, and Try/overtime exclusions. The full 94-test suite passed, including existing seeded audits and the new frequency audit.
