# Shared play-builder controllers

For the living component inventory, future-sport UX parity requirements, remaining work, and running change log, read [Play-builder architecture](play-builder-architecture.md). Update that record whenever these contracts or shared behavior change.

The flag football builder uses the shared controllers and UI described below. The framework-independent controllers contain no sport definitions, field dimensions, artwork, or document-version assumptions. A sport supplies adapters; the existing flag football UI and document format remain intact.

## Saving, autosave, and local drafts

`src/lib/play-builder-persistence-controller.ts` exports `createPersistenceController<Document, Result>`. Flag football already uses it; new sports should provide adapters rather than copy its former save/draft code.

- `read`/`write` expose synchronous UI state. `key`/`savedKey` determine dirty state; `dirty` accepts explicit keys so reactive hosts can track them. Call `reconcileFeedback` when a previously Saved document becomes dirty. Feedback and restore flags remain bound to the host's existing UI.
- Supply `snapshot` as serializable authoring data and `key` as a stable encoding. The controller clones the submitted document and records only that snapshot's key on success, preserving edits made during a request.
- `persist` returns an opaque result; the shared `createBuilderDocumentService` now owns HTTP/update/copy/token/CSRF policy with an injected endpoint and token store. `onSaved` supplies navigation/messages; `onError` supplies the existing error presentation. `setSaving` maps the save lock to the host's action state. Explicit shared-link Duplicate remains a host action and must not be gated by dirty-state save rules.
- Default policy: 3-second autosave idle debounce, 15-second interval between attempted writes, 500ms local-draft debounce, and at least one second displaying Saving on success or failure. An injected clock supports deterministic tests. Pending autosave rechecks the current key, ownership, interaction, tutorial, restore, and busy gates before writing; manual retries bypass the autosave interval.
- Reactive hosts must trigger `scheduleAutoSave` and `scheduleDraft` when their existing keys/eligibility change; the controller does not subscribe to a framework store. Keep the existing visible interaction guards and preference behavior.
- `storage` is accessed lazily and may fail. Draft JSON retains `{document, updatedAt}`; supply `normalize` to validate and normalize old documents before offering restoration. `draftAllowed` governs background writes; `draftRestoreAllowed` separately preserves ownership/account-specific restoration rules. Browser-local storage keys are supplied by each host; future sports should use their own namespace while retaining flag football’s existing keys.
- `hydrateDraft` exposes a pending normalized draft and restoration flags. `restoreDraft` invokes `applyDraft` without marking the document saved; the adapter resets IDs/history and loads the selected play. `discardDraft`/`clearDraft` remove local data best-effort.
- `cancelDraft`/`cancelAutoSave` suspend scheduled work during temporary tutorials and exports. `dispose` cancels timers and prevents late async results from touching a removed UI, including releasing a pending minimum-display wait. Each builder has its own controller instance.

## Clipboard and history

`src/lib/play-builder-controller.ts` owns bounded Undo/Redo stacks and the internal element clipboard.

- Supply `snapshot` and `restore` for the complete authoring state. The default cloning uses `structuredClone`, so snapshots and clipboard payloads must be data, not DOM elements or functions.
- Call `checkpoint` before a normal edit. `mutate`, `cut`, and `paste` capture their pre-edit state automatically; do not checkpoint again inside their apply callbacks.
- Apply callbacks are synchronous. Returning `false` means nothing was changed. Keep validation/preparation before mutation.
- Copy an opaque sport-specific payload with its source play ID, surface rectangle, and selection bounds. The controller calculates successive same-play offsets and field-relative cross-play placement. The adapter allocates IDs, remaps links, and handles sport-specific uniqueness rules.
- `onChange` exposes `canUndo`, `canRedo`, and `hasClipboard` for reactive UI. Clearing history preserves the clipboard.
- `exportHistory` and `restoreHistory` preserve history around the temporary tutorial play. Fullscreen spotlight history uses a separate instance so it cannot undo authoring changes.

## Selection and movement

`src/lib/play-builder-interaction-controller.ts` owns selection gestures and shared movement calculations.

- Targets are opaque. Supply their stable keys, existence checks, bounds, selection getter/setter, and marquee hit tests. Field-wide guides can use different hit rules from ordinary objects.
- `select` preserves an existing group when directly clicking one of its members. `selectForDrag` defers Shift-deselection until a click finishes, allowing a selected group to be dragged while Shift is held.
- Marquee sessions match pointer IDs. Selection ordering, bounds unions, hit regions, group containment, and bounded translations are shared.
- Movement sessions retain their initial pointer/geometry payload. The engine handles the drag threshold, first-move checkpoint, pointer identity, Shift angle constraints, Ctrl/Cmd bypass, finish, and cancellation. The adapter applies the resulting displacement to its objects.
- Supply an alternate angle origin for movement constrained from a previous animation pose. Drawings use the same movement engine with their existing radial angle behavior.
- `angleConstrainedPoint` handles straight route/drawing placement within a supplied viewport. `constrainTranslation` handles group/path bounds without knowing the sport's dimensions.
- Native pointer capture, football guide snapping, attached-arrow updates, element-specific bounds, and editor controls remain in the flag football adapter.

## Animation authoring and playback

`src/lib/play-builder-animation-controller.ts` owns the animation lifecycle and frame scheduling.

- Supply synchronous `read` and `write` adapters for animation/UI state. A subsequent read must immediately reflect the preceding write.
- Supply pure scene/animation cloning, edit capture, step evaluation, arbitrary-time evaluation, durations, and step times. Rendering and document contents stay sport-specific.
- `content` captures authoring edits only at a selected step. Preview scenes are never captured back into authored poses.
- `replace` checkpoints a change and selects its resulting step without overwriting a new pose with the previous visible scene.
- Open/close, commit, step selection, exact-boundary seeking, preview, pause, restart, looping, elapsed-time playback, and temporary forward/reverse shuttling are shared.
- `onStep` is an optional scene-application override. If supplied, it must apply the scene itself; flag football also preserves valid selections there. `onPreview` and `onOpen` handle tool/editor UI cleanup.
- `editable` protects authoring operations while leaving shared-link playback available. The presentation shell controls whether its read-only dock is open.
- `shuttle(direction, speed = 2)` accepts authored seconds per real second, preserves playing/paused state, and restores the configured playback rate on release. Keyboard adapters pass the selected preview rate for plain arrows and 2 for Shift+arrows; transport buttons retain the default 2. The keyboard scrubber receives `rate` and `change` callbacks; held keys do not issue discrete seeks.
- The controller owns its animation-frame handle and cancels it on pause/disposal. An injectable clock makes timing deterministic in tests.

## Shell, plays, exports, and presentation

- `BuilderActionBar.svelte` owns the existing corner layout, scaling, and container breakpoints. Pass sport-specific actions as slot content; do not recreate button layouts in a new sport. `BuilderExportControls.svelte` owns the image/video dropdowns, progress/cancel states, Options and Go Full buttons. The adapter supplies export callbacks, counts of eligible plays, authentication decisions, and disabled states; exporting itself remains in the existing pipeline.
- `BuilderPlayTabs.svelte` renders the established tabs, selected style, Add button, overflow, and reorder animation. IDs are stable numbers and names are supplied by the host. Bind `strip` for hit testing/scrolling. The existing play-options menu is slot content inside the same positioned wrapper.
- `play-builder-reorder-controller.ts` owns the horizontal drag threshold, pointer identity, preview order, cancellation, and click suppression. Supply IDs, hit/capture/edge-scroll callbacks, and a commit callback. Only commit checkpoints history and persists the reordered plays; the preview must not mutate the document or switch the active play. Shared tabs apply a global grabbing cursor during the moved gesture and remove it on completion/cancellation/teardown.
- `BuilderPresentationControls.svelte` owns Laser/Clear/Exit Full; `BuilderPlaybackControls.svelte` owns viewer/presentation Start, Play/Restart, speed, loop, and the optional presentation timeline button. Supply state and callbacks. These components never edit scenes.
- `play-builder-presentation-controller.ts` owns the native fullscreen request/exit lifecycle. `prepare` synchronously captures opaque restoration state and enters the read-only UI; `failed` restores after a rejected request; `leave` restores after `fullscreenchange`. The sport adapter pauses playback, commits edits, clears tools/selections, and restores the selected step. Call `sync` from the fullscreen event.
- `BuilderAnimationDock.svelte` owns the fixed portal, stacking, visibility and bounds. Supply `fullscreenRoot` during presentation, otherwise it portals to `document.body`. Its child animation panel retains the existing drag/resize or read-only fixed presentation behavior.

## Laser, spotlight, and authored drawing tools

- `play-builder-annotations.ts` exports the shared transient types, stroke/trail geometry, fade visibility, and `createAnnotationController`. `read`/`write` expose the complete transient state synchronously, as with the animation controller. Keep these objects out of the sport document.
- The controller owns pointer-matched sampling, laser/spotlight stroke completion, clear/release fade behavior, and frame scheduling. Inject a clock plus native capture/release and layer-promotion callbacks. Dispose it on unmount. History checkpoints are tagged `laser` or `spotlight`; flag football routes spotlight checkpoints to its independent presentation history when fullscreen. Presentation laser marks do not checkpoint authoring history.
- `BuilderAnnotationOverlay.svelte` renders the shared laser, trail and spotlight masks with the existing export-exclusion markers. Supply surface `width`/`height`, palette paint functions, pointer/tool visibility, and transient state. It does not capture authoring poses or create animatable objects.
- The overlay raises its SVG layer after insertion/mode changes, so spotlight dimming covers all artwork immediately without requiring pointer motion. Shift+L explicitly activates the regular laser and exits spotlight mode; Ctrl/Cmd+Shift+L remains the spotlight toggle.
- `BuilderDrawingTools.svelte` owns the drawing shape, thickness, palette, Erase and Clear UI. Bind its selection values and supply a generic color palette, actual keycaps, color-navigation handler, and guarded clear callback. It preserves the compact-height layout.
- `play-builder-drawing-controller.ts` owns authored stroke sampling/completion, minimum straight-line length, and protection against stale pen-up coordinates. The host supplies the constrained pointer point and persists the completed stroke with its own IDs/color, history, layers, and animation pose. Existing shared movement/selection controllers handle moving drawings; football's drawing-animation evaluator still needs model adaptation for another sport.
- Its `crayonCursor(color)` creates the shared color-aware drawing cursor. Use the selected palette value; the wrapper uses that color and both tips use a pale overlay. All sports should reuse this artwork rather than introduce a different drawing cursor.
- Keep the annotation layer above artwork when reordering/restoring layers, including history restoration; do not place it back under selected ghost artwork. The overlay's state-driven raising also responds to spotlight-stroke changes.

## Element-editor framework

- Call `provideElementEditors()` once during builder initialization. Each editor component calls `useElementEditor()` during initialization and applies that action to its existing root. This shares viewport placement/dragging through `play-builder-popover.ts`, without adding a visual wrapper or changing sport-specific fields.
- Supply `close` and declared `capabilities` (`label`, `color`, `motion`, `remove`, `revert`). The per-builder coordinator closes the previous editor on activation. Its lease ensures an old editor's delayed destruction cannot unregister the new one. Separate builders have separate coordinators.
- For self-contained editors, `outside: true` adds shared outside-click/Escape dismissal; `ignore` supplies permitted targets such as drawings and tutorial popovers. Existing football inline editors retain their current host commit/outside behavior and use the shared action for dragging and exclusivity.
- `ElementNameInput.svelte` shares bound names/input references and keyboard forwarding; pass the existing name limits, labels, placeholder, and appearance. `ColorSwatchPalette`, `LineFormatControls`, and `ElementEditorModes` remain the common color/style and one-way Element/Animation controls.
- `ElementActionButton.svelte` owns Delete/Revert pointer handling, custom below-left tooltips, and hover inversion. The host supplies capability checks, position containers, labels, icons, and mutation callbacks. This preserves element and drawing variants without copying their behavior.
- Pass `onall` only when later poses exist to enable its compact split menu. The primary/current-only action invokes `onactivate`; the future-steps action invokes `onall`. The sport adapter owns the atomic history transaction, origin geometry and visibility updates. Menus close on outside clicks/Escape and portal into the active fullscreen surface or document body.
- Supply the total selected `count` for This/These menu wording. Shared action tooltips show DELETE/BACKSPACE keycaps. Escape dismisses the menu and clears the selected objects/drawings.
- Sport geometry, editable fields, valid animation types, and mutation/persistence remain adapter responsibilities. The existing football marker/guide/path and drawing-motion data models are not a generic basketball schema.

## Color and tooltip conventions

- `play-builder-color.ts` uses `perceptualColorTransition` to decode sRGB, linearly blend OKLab lightness/opponent coordinates, and convert back to sRGB with bounded display channels and exact endpoints. Use it in every sport evaluator and export renderer. Jump timing continues to choose endpoints rather than rotating through intermediate hues.
- `fabricTintMatrix` tints reference fabric artwork while preserving neutral outlines/highlights. Render one image, not source/destination opacity layers. The browser and server renderer use the same matrix.
- `HoverTooltip` has an optional `dismissOnClick` latch for dropdown triggers. Once clicked, its tooltip stays hidden until pointer exit/re-entry, including when the pointer moves within the trigger.

## Verification

Controller unit tests use opaque selection/state types and a fake playback clock. Browser regressions exercise the real flag football adapter: mixed groups and drawings, snapping modifiers, Undo/Redo, independent step destinations, tutorial restoration, shared links, saved reloads, and image/video exports.

Keep new shared behavior in the controllers and new sport rules in adapters. Adding another sport should not require copying the flag football component or importing its rules into these modules.


## Animation dock preferences and export holds

- `play-builder-dock-preference.ts` stores only locked dock geometry in browser storage (`caseplay-animation-dock-v1`). Invalid or unavailable storage falls back safely. This is UI state, excluded from documents, history, dirty state, and database persistence.
- `AnimationPanel` restores locked position/width, clamps to the viewport, and disables dragging, resizing, and automatic width growth until unlocked. Presentation mode remains fixed and does not overwrite the preference.
- `play-builder-video-timing.ts` adds one second of final-pose frames at the output frame rate. The browser exporter renders the exact endpoint once and reuses it for that hold, including batch exports. Authored duration and preview playback remain unchanged.
- `AnimationOverlay` tracks route/ghost artwork placements and repairs their destinations after SVG layer replacement. A component-local child-list observer disconnects when all placements are destroyed; detached or disposed homes cannot reinsert artwork.

- `MarkerArtwork` keeps attached image labels hidden until the SVG image loads; parent opacity/scale still controls the complete Jump transition. Keep marker instances keyed by stable IDs when their visibility changes between steps.

- The animation controller owns the one-second real-time loop endpoint hold. It is transient playback state, not an authored pause; pause/seek/shuttle cancel it. Reuse this controller for editor, shared viewing, and presentation playback.

- `PlayClockArtwork` is a reusable SVG clock square; the football adapter attaches it to the LOS label. `playBuilderPlayClockSeconds` owns field defaults and deterministic elapsed-time evaluation. The visibility toggle is document state; clock countdown is derived preview state, not a saved edit.

- Drawing tracks may target Start to author the first outgoing transition. Default Start artwork stays visible unless explicitly authored otherwise; a drawing absent from the destination is removed at that boundary rather than on the first playback tick. Ghost selection supplies previous-pose geometry to shared action controls.
- Play Clock visibility uses an opt-out setting bit for compatibility with older documents; optional initial seconds are validated integers from 0–99. Clock input event isolation must not open guide properties, and export output uses SVG text rather than the editing input.

- `firstBallMovementTime(scene, animation)` derives the play-clock stop time. Clamp clock elapsed time to this value in preview and exports; never modify authored clock settings or apply the stop to the game clock. The football adapter owns this sport-specific rule.

- Optional `AnimationStep.clocks` contains independent boolean game/play run commands, effective at that step marker and inherited until the next command. `evaluateAnimationClockControl` integrates elapsed running time and can insert the football snap stop; explicit later commands override it. Use the same result for preview, scrubbing, and video export. `ClockRunButton` is the shared compact edit-only control; clock commands never modify authored initial seconds.

- `MarkerArtwork` marks image-attached text with `data-marker-image-label`. Live readiness controls visibility, not label existence. `renderPlayBuilderCanvas` removes that visibility guard in the export clone because it awaits embedded artwork itself; preserve authored opacity/scale and never depend on live image-load timing for deterministic frames.

- `clockEditorRegion` shares hover/focus/open state for each clock and its reachable button bridge. `dismissClockEditors` clears active editing before an outside click; hosts consume that click and hide placement ghosts while controls are open. Regions unregister on destruction and keep preference/document state separate from interaction state.

- Placement protection includes all active text inputs, independent of animation mode. Hosts must commit/blur on outside dismissal, consume its pointer/click events, and hide placement artwork while editing. Enter ends text editing through the existing commit handlers and releases focus; textarea Enter retains normal multiline behavior.
- While placement is suppressed for text editing, retain the field’s native crosshair; do not reuse the hidden cursor used alongside marker-placement artwork.

## Neutral scene and animation engine (2026-11-08)

- `play-builder-scene-model.ts` defines stable-ID marker/path/guide/stroke primitives and `BuilderScene`; kinds and colors are generic strings, with typed extra metadata. `play-builder-animation-model.ts` defines complete step poses, motions, clocks and drawing tracks. Football specializes these in `play-builder-scene.ts` and its compatibility animation facade, preserving the v7 wire format and v1–v6 loading.
- `createSceneAnimationEngine(SceneAnimationAdapter)` owns capture, independent poses, deterministic evaluation, route geometry, OKLab colors, visibility/names, drawing tracks and validation. Adapters supply marker/color resolution, guide coordinates, capture/apply/compare metadata hooks, jump metadata, optional shadows and attachment/motion/pose validation. Callback reads must be pure. The evaluator never mutates authoring input.
- Shared `play-builder-animation-operations.ts` owns step insertion/appending/rebuild, timing/retiming, default motions, geometry and easing. Clock evaluation lives in `play-builder-clock.ts`; sport automatic-stop rules stay in adapters.
- `AnimationOverlay` takes `engine`, `surface`, color/dash resolution, `pathOptions`, `jumpOptions` and `marker`/`path` artwork slots. `AnimationPanel` receives `defaultNames`, `arrowRoute`, and `attachmentOffset`. `sports/flag-football/animation-presentation.ts` provides those existing defaults. No football artwork is imported by the shared animation UI.

## Tools, commands and placement

- `createToolController` consumes palette definitions and synchronous selection/preset state. Host callbacks preserve eligibility, editor commits, annotation cleanup and lesson completion. `activate` retains toggle-off/preset dismissal; `shortcut` ignores primary-modifier commands; held-key color chords retain tool-specific modifier requirements. `rapidClick` owns the rolling activation window used for rainbow laser.
- `createBuilderCommandController` dispatches clipboard and history commands at the host’s established priority. Pass explicit eligibility and native text-selection state. Selected text copy must not prevent the browser’s native copy; text-input and tutorial/viewer gates remain host responsibilities.
- `createPlacementController` supplies nearest-axis candidate selection and cancellable dwell/instant commit. Pass sport-generated candidates and an eligibility check that is rerun when the dwell expires. `clear` invalidates callbacks even if an old timer fires; dispose on unmount through the host’s existing placement cleanup.
- `BuilderToolPalette` renders the established toolbar structure, tooltip/keycaps, focus selectors, selected/disabled states, pointer/keyboard activation and right/double-click editing. Its artwork slot and `layout` function come from the sport. Pass explicit reactive `labels`, `shortcuts`, and `disabledTools` values, not closures over mutable host state; changing player letters, platform modifiers or preview eligibility must immediately update the palette. Keep sport creation rules out of this component.

## Play collections and document services

- `createPlayCollectionController<P>` owns unique names, default numbering, append, rename, duplicate, delete and reorder. `read` must see writes synchronously. It checkpoints before mutation and flushes the active play before structural edits. `clone` deep-copies the sport payload; `create` supplies defaults. `append` accepts an alternate factory for Create Play from Step. `load` resets/applies sport playback/editor state; reorder retains the active stable ID without reloading a scene. Invalid orders and final-play deletion are rejected without a history entry.
- `createEditTokenStore` takes lazy durable/session stores, a durable key and optional session prefix. Durable ownership is preferred; older session-only tokens migrate forward. Blocked/malformed storage fails closed.
- `createBuilderDocumentService<Document>` receives fetch, endpoint, CSRF getter and token store. Creation records returned browser tokens; update includes the token only when required. A 403 update falls back to creating a copy, while other failures retain the server message. Ownership flags, account claiming, route loading and sport document validation remain at the existing application boundary. No new endpoint or persisted format was added.

## Rendering and export orchestration

- `BuilderFrameRenderer<Snapshot,Frame>` exposes `render(snapshot,time,signal)`. Supply immutable authored snapshots and authored time, independent of preview speed. `createQueuedFrameRenderer` serializes `apply`/capture but lets completed captures rasterize concurrently. `capture` must synchronously isolate its source before returning; football’s existing rasterizer clones SVG before its first await. `idle` settles captures before restoring the visible field; queue failure does not poison later requests.
- `freezeBuilderSurface` overlays a noninteractive, ID-isolated copy while frames are captured. Always release it in `finally`, after restoring authoring state and a framework tick.
- `createBuilderExportController` shares sequential image capture/PDF frame collection and bounded parallel video encoding. It aggregates progress, checks aborts and settles siblings before the adapter restores its editor. Adapters supply renderer, encode, eligibility, auth gates, settings, PDF output and UI lifecycle.
- `selectExportIndexes` retains selected-play fallback to the first eligible animated play; `packageBuilderExports` returns a lone file or ordered ZIP with duplicate names safely suffixed. `exportFilename` preserves play-name and “Animation” conventions. Existing client encoders and final-frame holds are unchanged. The low-level SVG rasterizer still understands existing diagram DOM conventions; a new surface supplies appropriate SVG/options rather than copying the batch workflow.

## Builder shell and tutorial sessions

- `BuilderShell` owns the existing fieldset/section, save lock, mode classes, root focus target, responsive tool sizing, read-only/export/contrast and presentation behavior. Bind `element` for existing pointer/fullscreen/resize integration; supply label, modes and surface dimensions. Its slot retains the sport’s field/artwork/forms and the existing shared action bars/play tabs/dock. It adds no visual wrapper. `builder-shell.css` scopes shared rules beneath `[data-builder-shell]`.
- `createBuilderTutorialController<Snapshot>` captures opaque authoring/history/view/URL state before suspension. `begin` refuses reentry; `finish` restores exactly once and always runs cleanup. Suspension failure also restores/cleans up. Football creates the same default “Tutorial” play and uses the established shared driver UI/lesson hooks; normal completion, End and failed initialization restore the same state and resume draft scheduling.
- This is not permission to implement another sport. Follow the architecture inventory’s remaining codec/route/surface requirements when that work is authorized.
