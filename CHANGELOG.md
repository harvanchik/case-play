# Changelog

## v1.7.1 — 2026-12-04

### Referee Announcement

#### Fixed

- Announce declined penalties in occurrence order before accepted penalties, with timing labels and signals following the same order.
- Renamed the decision column to Accept / Decline and concealed Offset when enforcement is hidden, while keeping Accepted and Declined visible.
- Centered foul titles with their flag icons on desktop and mobile and improved LIVE/DEAD badge spacing.

## v1.7.0 — 2026-11-13

### Referee Announcement

#### Added

- Referee Announcement now offers Men’s/Women’s rules, down choices including Try and Onside Conversion, and Pre-Snap and Simultaneous w/ Snap practice.
- Customize drills with keyboard-accessible checkbox multi-selects for Rules, Play, Fouls, Down and Period, plus a penalty picker with unique foul titles, ruleset labels, square green checks and an All Penalties option that checks every enabled foul, supports individual exclusions, and clears all checks when unchecked. Every foul stays within the selected penalties, and unsupported choices are disabled.

#### Changed

- Changing a practice filter automatically resets conflicting selections to their defaults while preserving compatible choices.
- Matched the title styling to Play Builder, standardized filter widths and menu alignment, and added a reset button for all filters.
- Co-Rec announcements include the next down’s Open/Closed status after Down with its signal as the final image, and pass details name the passer and receiver with blue text for men and yellow text for women.
- The full-size footer now scrolls into view below the tool, matching Play Builder.
- The scoreboard spells out Overtime, and all filter inputs and both icon buttons share one row.
- The scoreboard now shows Try point values and identifies fourth-down punts; the result row places the play result directly beside the rules badge.
- Enlarged foul values and matching labels, aligned values with foul titles, and colored offense/kicking roles red and defense/receiving roles blue.

#### Fixed

- Foul reports now follow offensive live fouls, defensive live fouls and dead-ball fouls in phase order. Possession-change drills now regularly combine fouls before and after the turnover, including clean-hands and PSK enforcement.
- Prevented duplicate reports for a single pass, kick, early rush or terminal tackle while retaining repeatable fouls such as holding.
- Hiding enforcement also hides disqualification indicators in the penalty yardage.
- Replayed Tries announce “Replay Try for” the selected point value.
- Touchdown announcements state the offense’s chosen point value, announce “Try for” that value, and include foul timing before the reports.
- Completed Try and onside-conversion results appear before penalty reports, followed by the next down. First-down announcements omit team letters, and loss-of-down turnovers explicitly announce a turnover on downs.
- Corrected occasional completed-pass and blocked-punt catch locations, and Unified first-down awards and line-to-gain markers after multiple penalties.
- Fouls now occur at independently chosen locations that fit the play, including end zones, with the appropriate safety, touchback and previous-spot enforcement.
- Corrected clean-hands rulings with three or four fouls, receiving-team possession after eligible kicking-team fouls, and live equipment-foul enforcement.
- Unified dead-ball penalties no longer add down consequences, and defenders no longer receive flag-belt tampering drills.
- Referee Announcement now shows touchdown, touchback, safety and earned first-down signals in announcement order, keeps foul reports together, and finishes unsuccessful attempts with the no-score signal.
- Corrected overtime touchdown announcements, Co-Rec status after a nullified possession change, safety wording, and clock instructions during untimed attempts and at 2:00.
- Referee Announcement no longer pairs pass interference on both teams in one play.
- Offset live fouls omit yardage, and accepted penalties use acceptance wording before yardage whenever another penalty is declined.
- Foul titles omit “Personal Foul” except for dead-ball fouls whose titles include it.

## v1.6.2 — 2026-11-11

### Play Builder

#### Changed

- Connected the football editor to shared tool palettes, animation controls, and layout behavior while preserving its familiar appearance and saved-play format.

#### Fixed

- Tool buttons update immediately when preview eligibility or player labels change.
- Preserved animated draft restoration, save-as-copy fallback, color blending, and the editing state after cancelling an export.

## v1.6.1 — 2026-11-11

### Play Builder

#### Changed

- Consolidated animation, play management, saving, drafts, and export behavior to keep editing consistent while preserving existing saved football plays.

## v1.6.0 — 2026-11-11

### Referee Announcement

#### Added

- Open Referee Announcement from the shared Other Tools menu to practice quick penalty announcements in a single-screen layout matching Case Plays.
- Generate Traditional, Co-Rec, and Unified play outcomes with calling officials, penalty reports, referee signals, and announcements organized into timing, foul, outcome, down, and clock sections.
- Practice one to four fouls. Random drills use one foul 60% of the time, two 30%, and three 10%; about 80% contain only live-ball fouls and 20% include dead-ball fouls. Disqualification situations appear about 5% of the time.
- Use compatible foul combinations, select the most advantageous same-team live penalty, offset opposing live fouls, and enforce multiple dead-ball penalties with separate yardage-cancellation announcements. Try and Onside Conversion drills exclude interceptions and in-play possession changes.
- Choose running-clock or two-minute practice, with clock restarts for accepted delay of game and illegal time conservation or consumption. Unified drills include dead interceptions, end-zone touchbacks, illegal advances and passes, and no-belt stoppages.
- Hide announcement answers and yardage while keeping penalty decisions visible and signals blurred. Move between plays with buttons or keyboard shortcuts.
- Remember the latest 1,000 variants in browser and account history to reduce repeats without retaining an unlimited practice history.

## v1.5.0 — 2026-11-06

### Play Builder

#### Changed

- Hover over either clock to reveal its Run/Stop button. Matching square controls stay reachable and remain visible while editing.
- Clock tooltips clearly describe whether clicking will run or stop the clock.

#### Fixed

- Editing clocks or element text hides the placement ghost while keeping the crosshair visible.
- Clicking outside an editor ends editing without accidentally placing an element. Enter also finishes editing.

## v1.4.0 — 2026-11-06

### Play Builder

#### Added

- Start or stop the game clock and play clock at individual animation steps using compact controls shown while editing each clock.

#### Fixed

- Element labels stay visible consistently in exported videos and GIFs.

## v1.3.0 — 2026-11-06

### Play Builder

#### Added

- A play clock beside the L.O.S. yard marker, with inline editing and a visibility toggle. Starts at 25 seconds, or 40 for NFL Flag, and stops when the football first moves.
- Animation controls for drawings on the Start step.

#### Changed

- Loop playback holds the final frame for one second before restarting.

#### Fixed

- Labels no longer flash ahead of image artwork during Jump transitions.
- Deleted drawing ghosts can be selected and restored with Revert.
- Start drawings stay visible through their step instead of disappearing as playback begins.
- Revert to Defaults and Close have matching heights in field settings.

## v1.2.0 — 2026-11-06

### Play Builder

#### Added

- Lock the animation doc to remember its position and width in this browser.

#### Changed

- Video and GIF downloads hold the final frame for an extra second.
- A little more space beside the playback timeline makes the time easier to read.

#### Fixed

- Movement paths stay visible when switching between steps.

### Across the App

#### Added

- A What’s New page with brief updates grouped by area.
- Click the version number in any footer to read the latest changes.

#### Fixed

- Removed a thin background gap beneath the page header.

## v1.1.0 — 2026-11-05

Our first numbered release brings together the latest Play Builder improvements.

### Play Builder

#### Added

- Animate plays with steps, custom paths, and timing controls.
- Present plays in full screen with a laser pointer or spotlight.
- Signed-in users can download animations as videos or GIFs.

#### Changed

- Move, copy, delete, and restore groups of elements together.
- Smoother color changes and clearer playback controls.

#### Fixed

- More reliable step navigation, selection, and spotlight behavior.

### Case Plays

#### Fixed

- Case-play results fit better on smaller screens.

### Across the App

#### Added

- The app version appears beside Your Privacy Choices in the footer.
