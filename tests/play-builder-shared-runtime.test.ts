import test from 'node:test';
import assert from 'node:assert/strict';
import { createSceneAnimationEngine } from '../src/lib/play-builder-animation-engine';
import type { BuilderScene } from '../src/lib/play-builder-scene-model';
import { createToolController, createBuilderCommandController } from '../src/lib/play-builder-tool-controller';
import { createPlayCollectionController } from '../src/lib/play-builder-play-controller';
import { createBuilderDocumentService, createEditTokenStore } from '../src/lib/play-builder-document-service';
import { createQueuedFrameRenderer } from '../src/lib/play-builder-renderer';
import { createBuilderExportController, selectExportIndexes, packageBuilderExports, exportFilename } from '../src/lib/play-builder-export-controller';
import { createBuilderTutorialController } from '../src/lib/play-builder-tutorial-controller';
import { createPlacementController } from '../src/lib/play-builder-placement-controller';

test('placement dwell cancels stale candidates and rechecks host eligibility', () => {
	let current: number | null = null,
		callback = () => {},
		eligible = true;
	const placement = createPlacementController({
		threshold: 10,
		delay: 1000,
		write: (value) => (current = value),
		clock: {
			set: (next) => {
				callback = next;
				return 1;
			},
			clear: () => {}
		}
	});
	assert.equal(placement.nearest([30, 80], 36), 30);
	assert.equal(placement.nearest([30, 80], 50), null);
	placement.schedule(30, () => eligible);
	const stale = callback;
	placement.clear();
	stale();
	assert.equal(current, null);
	placement.schedule(80, () => eligible);
	eligible = false;
	callback();
	assert.equal(current, null);
	eligible = true;
	placement.schedule(30, () => eligible, true);
	assert.equal(current, 30);
	placement.dispose();
	assert.equal(current, null);
});

test('neutral animation engine uses adapter colors, metadata and coordinates without football kinds', () => {
	const engine = createSceneAnimationEngine({
		attachmentOffset: { x: 2, y: 3 },
		markerColor: (marker) => marker.color ?? 'ink',
		guideY: () => 27,
		color: () => '#123456',
		validColor: (color) => color === 'ink',
		validDrawingColor: () => true,
		validAttachment: () => true,
		validMotion: () => true,
		clockKeys: ['game']
	});
	const scene: BuilderScene = {
		markers: [{ id: 1, kind: 'participant', x: 10, y: 20, color: 'ink' }],
		guides: [{ id: 2, kind: 'axis', x: 5, color: 'ink', style: 'solid' }],
		paths: [],
		freeStrokes: [],
		layerOrder: []
	};
	const animation = engine.appendAnimationStep(engine.createAnimation(scene));
	animation.steps[1].poses[0].x = 110;
	const snapshot = structuredClone({ scene, animation });
	const middle = engine.evaluateAnimation({ scene, animation }, 0.5);
	assert.equal(middle.markers[0].x, 60);
	assert.equal(middle.guides[0].x, 5);
	assert.equal(animation.steps[0].poses[1].y, 27);
	assert.deepEqual({ scene, animation }, snapshot);
	assert.ok(engine.validateAnimation(animation, scene));
	const changed = engine.captureAnimationEdits(scene, { ...scene, markers: [{ ...scene.markers[0], x: 40 }] }, animation, 0);
	assert.equal(changed.animation.steps[1].poses[0].x, 110);
});

test('shared tools preserve preset toggle policy, chords and modifier conflicts', () => {
	type Tool = 'select' | 'ink';
	let state: { selected: Tool; preset: Tool | null } = { selected: 'select', preset: null },
		allowed = true;
	const events: string[] = [];
	const tools = createToolController<Tool, string>({
		tools: () => [{ id: 'ink', label: 'Ink', symbol: '', shortcut: 'shift+i', shortcutKeys: ['Shift', 'I'] }],
		read: () => state,
		write: (patch) => (state = { ...state, ...patch }),
		allowed: () => allowed,
		beforeSelect: (_, previous) => events.push(previous),
		afterSelect: () => {},
		toggleOff: (tool) => (tool === 'ink' ? 'select' : undefined),
		colors: () => ['red', 'blue']
	});
	tools.activate('ink');
	assert.equal(state.selected, 'ink');
	tools.activate('ink');
	assert.equal(state.selected, 'select');
	allowed = false;
	tools.select('ink');
	assert.equal(state.selected, 'select');
	assert.deepEqual(events, ['select', 'ink']);
	const event = { key: '2', code: 'Digit2', shiftKey: true, altKey: false, ctrlKey: false, metaKey: false };
	tools.hold('KeyI');
	assert.equal(tools.colorChord(event)?.color, 'blue');
	assert.equal(tools.colorChord({ ...event, ctrlKey: true }), null);
	tools.release('KeyI');
	assert.equal(tools.colorChord(event), null);
});

test('native selected text copy is not prevented and clipboard commands retain guards', () => {
	const calls: string[] = [];
	const commands = createBuilderCommandController({
		selectAll: () => calls.push('all'),
		copy: () => {
			calls.push('copy');
		},
		cut: () => {},
		paste: () => {},
		undo: () => {},
		redo: () => {},
		canUndo: () => false,
		canRedo: () => false
	});
	const event = {
		key: 'c',
		ctrlKey: true,
		metaKey: false,
		shiftKey: false,
		altKey: false,
		preventDefault: () => calls.push('prevent'),
		stopImmediatePropagation: () => calls.push('stop')
	} as unknown as KeyboardEvent;
	assert.equal(commands.clipboard(event, true, true), true);
	assert.deepEqual(calls, []);
	assert.equal(commands.clipboard(event, false, false), false);
	commands.clipboard({ ...event, key: 'a' } as KeyboardEvent, true, false);
	assert.deepEqual(calls, ['prevent', 'stop', 'all']);
});

test('play collection clones independent content and retains active identity on reorder/delete', () => {
	type Play = { id: number; name: string; content: { value: number } };
	let plays: Play[] = [{ id: 1, name: 'Play 1', content: { value: 1 } }],
		activeIndex = 0,
		id = 2,
		checkpoints = 0,
		flushes = 0;
	const collection = createPlayCollectionController<Play>({
		read: () => ({ plays, activeIndex }),
		write: (next, index) => {
			plays = next;
			activeIndex = index;
		},
		checkpoint: () => checkpoints++,
		flush: () => {
			flushes++;
		},
		load: () => {},
		allocateId: () => id++,
		clone: structuredClone,
		create: (id, name) => ({ id, name, content: { value: 0 } }),
		maxPlays: 4,
		maxNameLength: 64,
		fallbackName: () => 'Play'
	});
	collection.duplicate(1);
	plays[1].content.value = 9;
	assert.equal(plays[0].content.value, 1);
	collection.append();
	assert.equal(plays[2].name, 'Play 2');
	const active = plays[activeIndex].id;
	collection.reorder([3, 1, 2]);
	assert.equal(plays[activeIndex].id, active);
	assert.equal(collection.reorder([1, 1, 2]), false);
	collection.remove(2);
	assert.equal(plays[activeIndex].id, active);
	collection.rename(active, '  Renamed  ');
	assert.equal(plays[activeIndex].name, 'Renamed');
	assert.equal(checkpoints, 5);
	assert.equal(flushes, 4);
});

test('document service preserves forbidden-update copy fallback, csrf and anonymous token migration', async () => {
	const durable = new Map<string, string>(),
		session = new Map([['play-builder-edit:old', 'token']]);
	const storage = (map: Map<string, string>) => ({
		getItem: (key: string) => map.get(key) ?? null,
		setItem: (key: string, value: string) => {
			map.set(key, value);
		}
	});
	const tokens = createEditTokenStore({ durable: () => storage(durable), session: () => storage(session), key: 'tokens' });
	assert.equal(tokens.get('old'), 'token');
	session.clear();
	assert.equal(tokens.get('old'), 'token');
	const requests: RequestInit[] = [];
	const service = createBuilderDocumentService({
		endpoint: '/api/example',
		csrf: () => 'csrf',
		tokens,
		fetch: (async (_url, init) => {
			requests.push(init!);
			return requests.length === 1 ? new Response('{}', { status: 403 }) : Response.json({ id: 'copy', editToken: 'new-token' });
		}) as typeof fetch
	});
	assert.deepEqual(await service.save({ value: 1 }, 'old', false), { created: true, id: 'copy' });
	assert.equal(tokens.get('copy'), 'new-token');
	assert.equal((requests[0].headers as Record<string, string>)['x-caseplay-csrf'], 'csrf');
	assert.equal(JSON.parse(requests[0].body as string).editToken, 'token');
});

test('queued renderer serializes capture but permits independent rasterization and recovers failures', async () => {
	let live = '',
		release!: () => void;
	const gate = new Promise<void>((resolve) => (release = resolve));
	const captures: string[] = [];
	const renderer = createQueuedFrameRenderer<string, string, string>({
		apply: async (value, time) => {
			live = value + time;
		},
		capture: () => {
			captures.push(live);
			return live;
		},
		rasterize: async (value) => {
			if (value === 'a0') await gate;
			return value;
		}
	});
	const signal = new AbortController().signal,
		first = renderer.render('a', 0, signal),
		second = renderer.render('b', 1, signal);
	assert.equal(await second, 'b1');
	release();
	assert.equal(await first, 'a0');
	assert.deepEqual(captures, ['a0', 'b1']);
	const abort = new AbortController();
	abort.abort();
	await assert.rejects(renderer.render('c', 2, abort.signal));
	assert.equal(await renderer.render('d', 3, signal), 'd3');
	await renderer.idle();
});

test('shared exports filter eligibility, deduplicate zip names and retain batch order', async () => {
	assert.deepEqual(selectExportIndexes(3, 0, false, [1]), [1]);
	assert.deepEqual(selectExportIndexes(3, 0, true, [1, 2]), [1, 2]);
	assert.deepEqual(selectExportIndexes(2, 0, false, []), []);
	assert.equal(exportFilename('A/B', 'mp4', true), 'AB Animation.mp4');
	const result = await packageBuilderExports(
		[
			{ name: 'Play.png', blob: new Blob(['one']) },
			{ name: 'Play.png', blob: new Blob(['two']) }
		],
		'plays.zip'
	);
	const { unzipSync } = await import('fflate');
	assert.deepEqual(Object.keys(unzipSync(new Uint8Array(await result.blob.arrayBuffer()))), ['Play.png', 'Play (2).png']);
	const control = createBuilderExportController(),
		signal = new AbortController().signal;
	const output = await control.videos({
		jobs: [1, 2],
		parallelism: 2,
		renderer: { render: async (job, time) => job + time },
		signal,
		abort: () => {},
		progress: () => {},
		encode: async (job, draw, progress) => {
			progress(100);
			return { name: String(job), blob: new Blob([String(await draw(10))]) };
		}
	});
	assert.deepEqual(await Promise.all(output.map((file) => file.blob.text())), ['11', '12']);
});

test('tutorial lifecycle restores state once and cleans up on startup failure', () => {
	let value = 4,
		restores = 0,
		cleanups = 0;
	const session = createBuilderTutorialController({
		capture: () => value,
		suspend: () => {
			value = 0;
		},
		restore: (snapshot) => {
			value = snapshot;
			restores++;
		},
		cleanup: () => {
			cleanups++;
		}
	});
	assert.equal(session.begin(), true);
	assert.equal(session.begin(), false);
	value = 9;
	session.finish();
	session.finish();
	assert.equal(value, 4);
	assert.equal(restores, 1);
	assert.equal(cleanups, 1);
	const failed = createBuilderTutorialController({
		capture: () => value,
		suspend: () => {
			throw new Error('setup failed');
		},
		restore: (snapshot) => {
			value = snapshot;
		},
		cleanup: () => {
			cleanups++;
		}
	});
	assert.throws(() => failed.begin(), /setup failed/);
	assert.equal(failed.active(), false);
	assert.equal(cleanups, 2);
});
