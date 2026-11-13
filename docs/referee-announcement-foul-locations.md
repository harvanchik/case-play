# Foul locations and end-zone enforcement — 2026-11-12

## Rulebook review

Source: the supplied **2025–2026 NIRSA Flag & Touch Football** rulebook (`C:/Users/harvanchikj/Downloads/NIRSA FLAG RULES.pdf`). Relevant provisions: pass interference 7-10 (p. 62), punts/KCI 6-1 and 6-2 (pp. 51–52), flag removal and runner fouls 9-4 (pp. 75–76), basic spots/all-but-one enforcement 10-2 (pp. 80–84), goal-line and safety exceptions 10-3-4/9 (pp. 85–87), and Unified's LOS penalties (p. 97).

## What changed

Running foul candidates previously shared one sampled yard line. Interference always used the same offset from the line of scrimmage. Repeating a selected penalty copied its original location. Each candidate and each repeated selected report now samples its own valid location and recalculates its enforcement base. We do not force all spots to differ: two fouls can legitimately occur on one yard line, and snap-time fouls or sanctions for the same intentional interference still share their necessary context.

| Foul/context | Location constraints | Enforcement distinction |
| --- | --- | --- |
| DPI/OPI | Strictly beyond A's scrimmage line, with a legal pass crossing that line; sampled around the receiving area, including the receiving end zone | Previous spot, not a spot foul or automatic safety merely because it is in an end zone; scoring carryover exceptions remain |
| Roughing the passer | At/on or behind the legal passing line, including a passer in the offense's end zone | Previous spot or the completed-pass end-of-run exception |
| Flag guarding, helping, attempted stripping, tackling, diving and sampled hurdling | At a possible ball-carrier location; tackling at the actual end of the run | No carrier act after crossing the scoring goal line; standard basic-spot and own-end-zone rules apply |
| Blocking, general contact, illegal belt removal from a non-carrier | Independently sampled near the play, potentially away from the ball carrier's yard line | Their physical spot need not equal the runner's spot; all-but-one/previous-spot rules still determine the basic spot |
| PSK holding | On R's side of the neutral zone during an eligible kick, including R's own end zone | PSK spot or R's foul spot behind it; accepted own-end-zone offense foul can be a safety |
| KCI | At the live kick reception, beyond K's line and before the kick reaches the goal-line plane | Separate spot/previous-spot options; a punt crossing R's goal is already dead |
| Before/simultaneous with snap | The snap's context/previous spot | Not arbitrarily moved downfield |
| Dead-ball/treated-dead conduct | Independent physical locations near the play; linked intentional-PI sanctions stay linked | Actual mark-off still uses the succeeding spot and occurrence order, not the incidental location of the misconduct |

The extra five-yard corridor used for general off-ball sampling is a plausibility heuristic, not a rule limiting where an off-ball foul is legally possible. The audit no longer incorrectly requires every return foul to occur on the runner's path: that constraint belongs to carrier-related acts, not general contact, blocking or non-carrier flag removal.

## End-zone representation and cases

Foul coordinates 0 and field length represent goal-line/end-zone fouls for enforcement. The report displays these as the appropriate team's **End Zone**, rather than a fictitious zero-yard line. No fictitious numeric depth is assigned. Starting-ball and resulting enforcement spots remain ordinary field coordinates.

- A holding in A's own end zone: normalize the enforcement base to A's goal line and award B a safety when accepted. A K foul in its own end zone retains this safety treatment rather than being overwritten by the generic succeeding-spot punt option.
- DPI/OPI in B's end zone: keep previous-spot enforcement (or the appropriate scoring carryover); the physical foul location alone does not make it a safety.
- B intercepts in B's end zone and is downed there: allow applicable live fouls after the interception, before the touchback. Do not invent a return after a punt has become dead at the goal line, or after a Unified interception.
- In that touchback scenario, A contact in the end zone enforces from B's 14 to B's 24. B contact at B's 5 enforces half distance to B's 2.5. B flag guarding in its own end zone produces a safety for A.
- If B fouls while A's run ends in A's end zone, use the goal-line enforcement exception; do not incorrectly award the original safety when the accepted penalty removes it.
- Unified retains the supplied summary's LOS penalty rules instead of inheriting Traditional end-zone/spot rules indiscriminately.

Safety enforcement explicitly announces that the accepted foul produces a safety instead of suggesting an impossible half-distance mark-off from the goal line.

## Verification

- 500 reproducible four-holding drills (seed 2026111221): **499** contained different foul yard lines. The one shared-line drill is legal and remains possible.
- 1,000 selected PI drills: both sides of interference remain beyond the line, locations vary, and end-zone cases are covered.
- 300 PSK drills include accepted R end-zone fouls; 100 KCI drills retain the live reception spot.
- Direct rule examples cover the safety/touchback/goal-line distinctions above.
- The existing seven 500-play audit seeds plus a new seed **20261601** pass the expanded location checks. The fresh 500-play run reports no findings. Both default and selected-penalty generation paths are covered.

See `sampleFoulSpot`, `makeFoul`, `liveCandidates`, and `selectedFouls` in `src/lib/referee-announcement.ts`; `tests/referee-announcement.test.ts` and `tests/helpers/referee-audit.ts` provide the regression coverage. Pending release remains v1.7.0.
