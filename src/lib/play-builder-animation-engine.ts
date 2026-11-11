import {
	MOTION_SPEEDS,
	motionArrival,
	cloneAnimation,
	retimeTransition,
	targetKey,
	sameTarget,
	animationDuration,
	stepTime,
	defaultMotion,
	rebuildTransitions,
	insertAnimationStep,
	appendAnimationStep,
	relativePoint,
	motionPoints,
	mix,
	clamp,
	distancePoint,
	ease,
	newStepId
} from './play-builder-animation-operations';
import { perceptualColorTransition } from './play-builder-color';
import { defaultDrawingAnimation, evaluateDrawings } from './play-builder-drawing-animation';
import type { BuilderScene as PlayBuilderScene, SceneMarker as FieldMarker, SceneGuide, Point } from './play-builder-scene-model';
import type { AnimationPose, AnimationStep, AnimationTarget, AnimationTransition, Motion, PlayAnimation } from './play-builder-animation-model';
export type SceneAnimationAdapter = {
	attachmentOffset: Point;
	markerColor: (marker: FieldMarker) => string;
	guideY: (scene: PlayBuilderScene) => number;
	captureGuide?: (guide: SceneGuide) => object;
	applyGuide?: (guide: SceneGuide, pose: AnimationPose) => object;
	initializePose?: (pose: AnimationPose, scene: PlayBuilderScene) => object | undefined;
	captureCurrent?: (pose: AnimationPose) => object;
	changedState?: (pose: AnimationPose) => unknown;
	jumpState?: (from: AnimationPose, to: AnimationPose, fraction: number) => object;
	motionShadow?: (
		scene: PlayBuilderScene,
		target: AnimationTarget,
		motion: Motion,
		start: Point,
		end: Point,
		position: Point,
		fraction: number
	) => (Point & { scale?: number }) | undefined;
	drawingColor?: (color: string) => string;
	color: (color: string) => string;
	validColor: (color: string) => boolean;
	validDrawingColor: (color: string) => boolean;
	validAttachment: (pose: AnimationPose, scene: PlayBuilderScene) => boolean;
	validMotion: (motion: Motion, scene: PlayBuilderScene) => boolean;
	validPose?: (pose: AnimationPose, scene: PlayBuilderScene) => boolean;
	clockKeys: readonly string[];
};
/** Deterministic shared authoring/evaluation; adapters supply only sport metadata/rules. */
export function createSceneAnimationEngine(adapter: SceneAnimationAdapter) {
	const MAX_ANIMATION_SECONDS = 60,
		MAX_ANIMATION_STEPS = 61;
	const markerPoseColor = adapter.markerColor;
	const capturePoses = (scene: PlayBuilderScene): AnimationPose[] => [
		...scene.markers.map((marker) => ({
			color: markerPoseColor(marker),
			label: marker.label ?? null,
			name: marker.name ?? null,
			type: 'marker' as const,
			id: marker.id,
			x: marker.x,
			y: marker.y,
			visible: true
		})),
		...scene.paths.map((path) => {
			const anchor = path.startMarkerId === undefined ? undefined : scene.markers.find((marker) => marker.id === path.startMarkerId);
			const start = anchor ?? path.start;
			const first = path.points?.[0] ?? path.start;
			return {
				color: path.color,
				type: 'path' as const,
				id: path.id,
				x: start.x,
				y: start.y,
				end: { ...path.end },
				...(path.points ? { points: path.points.map((point) => ({ x: point.x + start.x - first.x, y: point.y + start.y - first.y })) } : {}),
				visible: true
			};
		}),
		...scene.guides.map((guide) => ({
			...adapter.captureGuide?.(guide),
			color: guide.color,
			name: guide.name ?? null,
			type: 'guide' as const,
			id: guide.id,
			x: guide.x,
			y: adapter.guideY(scene),
			visible: true
		}))
	];
	/** Compare authored step state, excluding playback-only paint/opacity values. */
	function animationTargetChanged(animation: PlayAnimation, index: number, target: AnimationTarget): boolean {
		if (index < 1) return false;
		if (target.type === 'path' && animation.transitions[index - 1]?.motions.some((item) => sameTarget(item, target) && item.path === 'draw'))
			return true;
		const before = animation.steps[index - 1]?.poses.find((pose) => sameTarget(pose, target));
		const after = animation.steps[index]?.poses.find((pose) => sameTarget(pose, target));
		if (!before || !after) return false;
		const state = (pose: AnimationPose) => [
			pose.visible,
			pose.x,
			pose.y,
			pose.end,
			pose.points,
			pose.color,
			pose.label ?? null,
			pose.name ?? null,
			adapter.changedState?.(pose),
			pose.carrierId,
			pose.offset
		];
		return JSON.stringify(state(before)) !== JSON.stringify(state(after));
	}

	const createAnimation = (scene: PlayBuilderScene): PlayAnimation => ({
		steps: [{ id: newStepId(), name: 'Start', poses: capturePoses(scene), strokeIds: scene.freeStrokes.map((stroke) => stroke.id) }],
		transitions: []
	});

	/** Merge current edits into just one pose; preserve the complete object registry for other steps. */
	const captureAnimationEdits = (base: PlayBuilderScene, live: PlayBuilderScene, animation: PlayAnimation, index: number) => {
		const next = cloneAnimation(animation);
		const basePoses = capturePoses(base);
		const basePoseMap = new Map(basePoses.map((pose) => [targetKey(pose), pose]));
		// Older animation documents did not store arrows in their step poses.
		const basePaths = basePoses.filter((pose) => pose.type === 'path');
		for (const frame of next.steps)
			for (const pose of basePaths) if (!frame.poses.some((item) => sameTarget(item, pose))) frame.poses.push(structuredClone(pose));
		for (const frame of next.steps)
			for (const pose of frame.poses) {
				const object = basePoseMap.get(targetKey(pose));
				if (pose.color === undefined) pose.color = object?.color;
				if (pose.name === undefined) pose.name = object?.name ?? null;
				Object.assign(pose, adapter.initializePose?.(pose, base));
				if (pose.type === 'marker' && pose.label === undefined) pose.label = base.markers.find((item) => item.id === pose.id)?.label ?? null;
			}
		const step = next.steps[index];
		if (!step) return { scene: structuredClone(base), animation: next };
		const baseDrawingIds = new Set(base.freeStrokes.map((stroke) => stroke.id));
		for (const frame of next.steps) {
			frame.strokeIds ??= [...baseDrawingIds];
			frame.strokeOffsets ??= [];
			for (const stroke of base.freeStrokes) {
				const offset = frame.strokeOffsets.find((item) => item.id === stroke.id);
				if (offset) offset.color ??= stroke.color;
				else frame.strokeOffsets.push({ id: stroke.id, x: 0, y: 0, color: stroke.color });
			}
		}
		step.strokeOffsets = live.freeStrokes.map((stroke) => {
			const original = base.freeStrokes.find((item) => item.id === stroke.id)?.points[0] ?? stroke.points[0];
			return { id: stroke.id, x: stroke.points[0].x - original.x, y: stroke.points[0].y - original.y, color: stroke.color };
		});
		const removedDrawings = (step.strokeIds ?? [...baseDrawingIds]).filter((id) => !live.freeStrokes.some((stroke) => stroke.id === id));
		for (let later = index + 1; later < next.steps.length; later++)
			next.steps[later].strokeIds = next.steps[later].strokeIds!.filter((id) => !removedDrawings.includes(id));
		step.strokeIds = live.freeStrokes.map((stroke) => stroke.id);
		if (index > 0)
			for (const stroke of live.freeStrokes)
				if (!baseDrawingIds.has(stroke.id)) {
					next.drawings ??= [];
					next.drawings.push(defaultDrawingAnimation(stroke.id, step.id));
				}
		const livePoses = capturePoses(live);
		const liveKeys = new Set(livePoses.map(targetKey));
		const knownKeys = new Set(capturePoses(base).map(targetKey));
		for (const pose of livePoses) {
			if (!knownKeys.has(targetKey(pose))) {
				for (let i = 0; i < next.steps.length; i++) next.steps[i].poses.push({ ...pose, visible: i === index });
			}
		}
		step.poses = step.poses.map((pose) => {
			const current = livePoses.find((item) => sameTarget(item, pose));
			if (current)
				return {
					...pose,
					x: current.x,
					y: current.y,
					color: current.color,
					...(pose.type === 'path' ? { end: current.end, points: current.points } : {}),
					name: current.name,
					...(pose.type === 'marker' ? { label: current.label } : (adapter.captureCurrent?.(current) ?? {})),
					visible: true
				};
			// Previously hidden objects must stay hidden when another object is edited.
			if (pose.visible && !liveKeys.has(targetKey(pose))) {
				if (index > 0 && next.steps[index - 1].poses.some((item) => sameTarget(item, pose) && item.visible)) {
					const transition = next.transitions[index - 1];
					transition.motions = [
						...transition.motions.filter((item) => !sameTarget(item, pose)),
						{ ...defaultMotion(pose), path: 'jump', jumpEffect: 'cut' }
					];
				}
				for (let i = index + 1; i < next.steps.length; i++) {
					const later = next.steps[i].poses.find((item) => sameTarget(item, pose));
					if (later) later.visible = false;
				}
			}
			return { ...pose, visible: false };
		});
		for (const currentStep of next.steps)
			for (const pose of currentStep.poses) {
				if (pose.carrierId === undefined) continue;
				const carrier = currentStep.poses.find((item) => item.type === 'marker' && item.id === pose.carrierId && item.visible);
				if (!carrier) {
					const previousCarrier = currentStep.poses.find((item) => item.type === 'marker' && item.id === pose.carrierId);
					if (previousCarrier) {
						pose.x = previousCarrier.x + (pose.offset?.x ?? adapter.attachmentOffset.x);
						pose.y = previousCarrier.y + (pose.offset?.y ?? adapter.attachmentOffset.y);
					}
					delete pose.carrierId;
					delete pose.offset;
				}
			}
		const merge = <T extends { id: number }>(old: T[], current: T[]) => [
			...old.map((item) => current.find((value) => value.id === item.id) ?? item),
			...current.filter((item) => !old.some((value) => value.id === item.id))
		];
		const scene: PlayBuilderScene = {
			...structuredClone(live),
			markers: merge(base.markers, live.markers),
			guides: merge(base.guides, live.guides),
			paths: merge(base.paths, live.paths),
			freeStrokes: merge(base.freeStrokes, live.freeStrokes).map((stroke) => ({
				...stroke,
				color: base.freeStrokes.find((item) => item.id === stroke.id)?.color ?? stroke.color,
				points: base.freeStrokes.find((item) => item.id === stroke.id)?.points ?? stroke.points
			}))
		};
		const layerKeys = new Set(scene.layerOrder.map(targetKey));
		for (const layer of base.layerOrder) if (!layerKeys.has(targetKey(layer))) scene.layerOrder.push({ ...layer });
		const initial = next.steps[0];
		scene.markers = scene.markers.map((marker) => {
			const pose = initial.poses.find((item) => item.type === 'marker' && item.id === marker.id);
			return pose
				? {
						...marker,
						color: pose.color ?? marker.color,
						x: pose.x,
						y: pose.y,
						label: pose.label === undefined ? marker.label : (pose.label ?? undefined),
						name: pose.name === undefined ? marker.name : (pose.name ?? undefined)
					}
				: marker;
		});
		scene.guides = scene.guides.map((guide) => {
			const pose = initial.poses.find((item) => item.type === 'guide' && item.id === guide.id);
			return pose
				? {
						...guide,
						color: pose.color ?? guide.color,
						animationColor: pose.animationColor,
						...adapter.applyGuide?.(guide, pose),
						animationScale: pose.animationScale,
						animationOpacity: pose.animationOpacity,
						x: pose.x,
						name: pose.name === undefined ? guide.name : (pose.name ?? undefined)
					}
				: guide;
		});
		scene.paths = scene.paths.map((path) => {
			const pose = initial.poses.find((item) => item.type === 'path' && item.id === path.id);
			return pose
				? {
						...path,
						start: { x: pose.x, y: pose.y },
						end: pose.end ?? path.end,
						points: pose.points,
						color: pose.color ?? path.color,
						startMarkerId: undefined
					}
				: path;
		});
		return { scene, animation: next };
	};

	const applyAnimationStep = (scene: PlayBuilderScene, step: AnimationStep): PlayBuilderScene => {
		const poses = new Map(step.poses.map((pose) => [targetKey(pose), pose]));
		const markerAt = (marker: FieldMarker): FieldMarker | null => {
			const pose = poses.get(`marker:${marker.id}`);
			if (!pose?.visible) return null;
			const carrier = pose.carrierId === undefined ? undefined : poses.get(`marker:${pose.carrierId}`);
			const position = carrier?.visible
				? { x: carrier.x + (pose.offset?.x ?? adapter.attachmentOffset.x), y: carrier.y + (pose.offset?.y ?? adapter.attachmentOffset.y) }
				: pose;
			return {
				...marker,
				color: pose.color ?? marker.color,
				animationLabelOpacity: pose.animationLabelOpacity,
				animationShadow: pose.animationShadow,
				animationColor: pose.animationColor,
				colorFrom: pose.colorFrom,
				colorMix: pose.colorMix,
				animationScale: pose.animationScale,
				animationOpacity: pose.animationOpacity,
				x: position.x,
				y: position.y,
				label: pose.label === undefined ? marker.label : (pose.label ?? undefined),
				name: pose.name === undefined ? marker.name : (pose.name ?? undefined)
			};
		};
		return {
			...scene,
			freeStrokes: scene.freeStrokes
				.filter((stroke) => step.strokeIds?.includes(stroke.id) ?? true)
				.map((stroke) => {
					const offset = step.strokeOffsets?.find((item) => item.id === stroke.id);
					return offset
						? {
								...stroke,
								color: offset.color ?? stroke.color,
								points: stroke.points.map((point) => ({ x: point.x + offset.x, y: point.y + offset.y }))
							}
						: stroke;
				}),
			paths: scene.paths.flatMap((path) => {
				const pose = poses.get(`path:${path.id}`);
				return !pose
					? [path]
					: !pose.visible
						? []
						: [
								{
									...path,
									color: pose.color ?? path.color,
									animationColor: pose.animationColor,
									start: { x: pose.x, y: pose.y },
									end: pose.end ?? path.end,
									points: pose.points,
									startMarkerId: undefined,
									animationOpacity: pose.animationOpacity,
									animationScale: pose.animationScale,
									animationReveal: pose.animationReveal
								}
							];
			}),
			markers: scene.markers.map(markerAt).filter((item): item is FieldMarker => item !== null),
			guides: scene.guides.flatMap((guide) => {
				const pose = poses.get(`guide:${guide.id}`);
				return pose?.visible
					? [
							{
								...guide,
								color: pose.color ?? guide.color,
								animationColor: pose.animationColor,
								...adapter.applyGuide?.(guide, pose),
								animationScale: pose.animationScale,
								animationOpacity: pose.animationOpacity,
								x: pose.x,
								name: pose.name === undefined ? guide.name : (pose.name ?? undefined)
							}
						]
					: [];
			})
		};
	};

	const evaluateAnimation = (play: { scene: PlayBuilderScene; animation?: PlayAnimation }, time: number): PlayBuilderScene => {
		const { scene, animation } = play;
		if (!animation) return scene;
		const staticScene = {
			...scene,
			paths: scene.paths.map((path) => {
				const anchor = path.startMarkerId === undefined ? undefined : scene.markers.find((marker) => marker.id === path.startMarkerId);
				return anchor ? { ...path, start: { x: anchor.x, y: anchor.y }, startMarkerId: undefined } : path;
			})
		};
		if (time < 0 || !animation.transitions.length) return applyAnimationStep(staticScene, animation.steps[0]);
		let elapsed = 0,
			index = 0;
		while (index < animation.transitions.length - 1 && time >= elapsed + animation.transitions[index].duration)
			elapsed += animation.transitions[index++].duration;
		const transition = animation.transitions[index];
		const t = clamp((time - elapsed) / transition.duration);
		const from = animation.steps[index],
			to = animation.steps[index + 1];
		const poseAt = (target: AnimationTarget, progress: number, attached = true): AnimationPose | undefined => {
			const a = from.poses.find((pose) => sameTarget(pose, target)),
				b = to.poses.find((pose) => sameTarget(pose, target));
			if (!a || !b) return undefined;
			if (progress >= 1) return resolveAttachment(b, 1);
			if (!a.visible && !(target.type === 'path' && transition.motions.some((item) => sameTarget(item, target) && item.path === 'draw'))) {
				if (!b.visible) return { ...a };
				const appearance = transition.motions.find((item) => sameTarget(item, target));
				const start = appearance?.start ?? 0;
				const elapsed = (progress - start) * transition.duration;
				const effect = appearance?.path === 'jump' ? (appearance.jumpEffect ?? 'cut') : 'cut';
				const length = Math.min(appearance?.jumpDuration ?? 0.25, (1 - start) * transition.duration);
				const fraction = effect === 'cut' ? (elapsed >= 0 ? 1 : 0) : clamp(elapsed / Math.max(0.000001, length));
				return {
					...resolveAttachment(b, progress),
					visible: elapsed >= 0,
					animationOpacity: effect === 'fade' ? fraction : 1,
					animationScale: effect === 'shrink' ? fraction : 1
				};
			}
			if (!b.visible) {
				const removal = transition.motions.find((item) => sameTarget(item, target));
				if (removal?.path !== 'jump') return { ...b };
				const elapsed = (progress - removal.start) * transition.duration;
				const length = Math.min(removal.jumpDuration ?? 0.25, (1 - removal.start) * transition.duration);
				const fraction = clamp(elapsed / Math.max(0.000001, length));
				const effect = removal.jumpEffect ?? 'cut';
				return {
					...resolveAttachment(a, progress),
					visible: elapsed < 0 || (effect !== 'cut' && fraction < 1),
					animationOpacity: effect === 'fade' ? 1 - fraction : 1,
					animationScale: effect === 'shrink' ? 1 - fraction : 1
				};
			}
			const authored = transition.motions.find((item) => sameTarget(item, target)) ?? defaultMotion(target);
			const motion =
				target.type === 'path' && authored.path !== 'jump' && authored.path !== 'draw'
					? { ...authored, path: 'straight' as const, points: [] }
					: authored;
			if (target.type === 'path' && motion.path === 'draw') {
				const fraction = ease(clamp((progress - motion.start) / Math.max(0.000001, motionArrival(motion) - motion.start)), motion.easing);
				return { ...b, visible: b.visible, animationReveal: fraction };
			}
			if (motion.path === 'jump') {
				const start = motion.start * transition.duration;
				const elapsed = progress * transition.duration - start;
				const length = Math.min(motion.jumpDuration ?? 0.25 / (motion.speed ?? 1), transition.duration - start);
				const effect = motion.jumpEffect ?? 'fade';
				const fraction = effect === 'cut' ? (elapsed >= 0 ? 1 : 0) : clamp(elapsed / length);
				const atDestination = effect === 'cut' ? elapsed >= 0 : fraction >= 0.5;
				const visibility = elapsed < 0 || effect === 'cut' ? 1 : Math.abs(2 * fraction - 1);
				return {
					...resolveAttachment(atDestination ? b : a, progress),
					label: a.label,
					name: a.name,
					...adapter.jumpState?.(a, b, fraction),
					animationOpacity: effect === 'fade' ? visibility : 1,
					animationScale: effect === 'shrink' ? visibility : 1
				};
			}
			const carrierA = attached && a.carrierId !== undefined ? a.carrierId : undefined;
			const carrierB = attached && b.carrierId !== undefined ? b.carrierId : undefined;
			if (carrierA !== undefined && carrierA === carrierB) return resolveAttachment(a, progress);
			if (progress <= motion.start) return resolveAttachment(a, progress);
			if (progress >= motionArrival(motion)) return { ...resolveAttachment(b, progress), label: a.label, name: a.name };
			const start = resolveAttachment(a, motion.start),
				end = resolveAttachment(b, motionArrival(motion));
			const fraction = ease(clamp((progress - motion.start) / (motionArrival(motion) - motion.start)), motion.easing);
			const position = distancePoint(motionPoints(motion, start, end), fraction);
			if (a.type === 'path') {
				const endpoint = (first: Point, last: Point) => ({
					x: position.x + mix(first.x - a.x, last.x - b.x, fraction),
					y: position.y + mix(first.y - a.y, last.y - b.y, fraction)
				});
				return {
					...a,
					...position,
					end: endpoint(a.end ?? a, b.end ?? b),
					points:
						a.points?.length === b.points?.length
							? a.points?.map((point, index) => endpoint(point, b.points![index]))
							: (fraction < 1 ? a.points : b.points)?.map((point) => ({
									x: point.x + position.x - (fraction < 1 ? a.x : b.x),
									y: point.y + position.y - (fraction < 1 ? a.y : b.y)
								}))
				};
			}
			const shadow = adapter.motionShadow?.(scene, target, motion, start, end, position, fraction);
			return { ...a, ...position, animationShadow: shadow, carrierId: undefined, offset: undefined };
		};
		const resolveAttachment = (pose: AnimationPose, progress: number): AnimationPose => {
			if (pose.carrierId === undefined) return { ...pose };
			const carrier = poseAt({ type: 'marker', id: pose.carrierId }, progress, false);
			if (!carrier?.visible) return { ...pose, carrierId: undefined, offset: undefined };
			return {
				...pose,
				x: carrier.x + (pose.offset?.x ?? adapter.attachmentOffset.x),
				y: carrier.y + (pose.offset?.y ?? adapter.attachmentOffset.y),
				carrierId: undefined,
				offset: undefined
			};
		};
		const poses = from.poses
			.map((pose) => {
				let result = poseAt(pose, t);
				const destination = to.poses.find((item) => sameTarget(item, pose));
				if (result && destination && t < 1) {
					const timing = transition.motions.find((item) => sameTarget(item, pose)) ?? defaultMotion(pose);
					const elapsed = (t - timing.start) * transition.duration;
					const jumpLength = Math.min(timing.jumpDuration ?? 0.25 / (timing.speed ?? 1), (1 - timing.start) * transition.duration);
					const jumpAtDestination = elapsed >= ((timing.jumpEffect ?? 'fade') === 'cut' ? 0 : jumpLength / 2);
					for (const key of ['label', 'name'] as const) {
						const a = pose[key],
							b = destination[key];
						if (a === undefined && b === undefined) continue;
						if (timing.path === 'jump') result = { ...result, [key]: (jumpAtDestination ? b : a) ?? null };
						else if (Boolean(a) !== Boolean(b)) {
							const fade = clamp((t - timing.start) / Math.max(0.000001, (motionArrival(timing) - timing.start) / 4));
							result = { ...result, [key]: (b || a) ?? null, ...(key === 'label' ? { animationLabelOpacity: b ? fade : 1 - fade } : {}) };
						}
					}
				}
				if (!result || !destination || !pose.color || !destination.color || pose.color === destination.color) return result;
				const motion = transition.motions.find((item) => sameTarget(item, pose)) ?? defaultMotion(pose);
				const start = motion.start * transition.duration;
				const length = Math.min(motion.jumpDuration ?? 0.25, transition.duration - start);
				const fraction =
					motion.path === 'jump'
						? t * transition.duration - start >= ((motion.jumpEffect ?? 'fade') === 'cut' ? 0 : length / 2)
							? 1
							: 0
						: ease(clamp((t - motion.start) / Math.max(0.000001, motionArrival(motion) - motion.start)), motion.easing);
				const a = adapter.color(pose.color),
					b = adapter.color(destination.color);
				const animationColor = perceptualColorTransition(a, b, fraction);
				return { ...result, color: destination.color, colorFrom: pose.color, colorMix: fraction, animationColor };
			})
			.filter((pose): pose is AnimationPose => Boolean(pose));
		return {
			...applyAnimationStep(staticScene, { id: 'preview', name: '', poses }),
			freeStrokes: evaluateDrawings(scene.freeStrokes, animation, index, t, adapter.drawingColor)
		};
	};

	const validateAnimation = (value: unknown, scene: PlayBuilderScene): PlayAnimation => {
		const invalid = () => {
			throw new Error('Invalid animation. Check its steps, motion paths, and timing.');
		};
		if (!value || typeof value !== 'object') return invalid();
		const animation = value as PlayAnimation;
		if (
			!Array.isArray(animation.steps) ||
			animation.steps.length < 1 ||
			animation.steps.length > MAX_ANIMATION_STEPS ||
			!Array.isArray(animation.transitions) ||
			animation.transitions.length !== animation.steps.length - 1
		)
			return invalid();
		const registry = new Set(capturePoses(scene).map(targetKey)),
			ids = new Set<string>();
		if (registry.size !== scene.markers.length + scene.guides.length + scene.paths.length) return invalid();
		const finite = (n: unknown) => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 100_000;
		for (const step of animation.steps) {
			if (
				!step ||
				typeof step.id !== 'string' ||
				step.id.length > 64 ||
				!step.id ||
				ids.has(step.id) ||
				typeof step.name !== 'string' ||
				!step.name.trim() ||
				step.name.length > 64 ||
				!Array.isArray(step.poses) ||
				step.poses.length > registry.size ||
				step.poses.filter((pose) => pose?.type !== 'path').length !== scene.markers.length + scene.guides.length
			)
				return invalid();
			if (
				step.clocks !== undefined &&
				(!step.clocks ||
					typeof step.clocks !== 'object' ||
					Array.isArray(step.clocks) ||
					Object.entries(step.clocks).some(([key, value]) => !adapter.clockKeys.includes(key) || typeof value !== 'boolean'))
			)
				return invalid();
			if (
				step.strokeOffsets !== undefined &&
				(!Array.isArray(step.strokeOffsets) ||
					step.strokeOffsets.length > scene.freeStrokes.length ||
					new Set(step.strokeOffsets.map((item) => item?.id)).size !== step.strokeOffsets.length ||
					!step.strokeOffsets.every(
						(item) =>
							item &&
							scene.freeStrokes.some((stroke) => stroke.id === item.id) &&
							finite(item.x) &&
							finite(item.y) &&
							(item.color === undefined || adapter.validDrawingColor(item.color))
					))
			)
				return invalid();
			if (
				step.strokeIds !== undefined &&
				(!Array.isArray(step.strokeIds) ||
					step.strokeIds.length > scene.freeStrokes.length ||
					new Set(step.strokeIds).size !== step.strokeIds.length ||
					!step.strokeIds.every((id) => scene.freeStrokes.some((stroke) => stroke.id === id)))
			)
				return invalid();
			ids.add(step.id);
			const poseKeys = new Set<string>();
			for (const pose of step.poses) {
				if (
					!pose ||
					!['marker', 'guide', 'path'].includes(pose.type) ||
					!registry.has(targetKey(pose)) ||
					poseKeys.has(targetKey(pose)) ||
					!finite(pose.x) ||
					!finite(pose.y) ||
					typeof pose.visible !== 'boolean'
				)
					return invalid();
				if (
					pose.type === 'path' &&
					(!pose.end ||
						!finite(pose.end.x) ||
						!finite(pose.end.y) ||
						(pose.points !== undefined &&
							(!Array.isArray(pose.points) ||
								pose.points.length > 4096 ||
								!pose.points.every((point) => point && finite(point.x) && finite(point.y)))))
				)
					return invalid();
				if (
					pose.animationShadow !== undefined ||
					pose.animationReveal !== undefined ||
					pose.animationLabelOpacity !== undefined ||
					pose.animationColor !== undefined ||
					pose.colorFrom !== undefined ||
					pose.colorMix !== undefined
				)
					return invalid();
				if (pose.color !== undefined && !adapter.validColor(pose.color)) return invalid();
				if ([pose.label, pose.name].some((value) => value !== undefined && value !== null && (typeof value !== 'string' || value.length > 64)))
					return invalid();
				if (adapter.validPose && !adapter.validPose(pose, scene)) return invalid();
				poseKeys.add(targetKey(pose));
				if (pose.carrierId !== undefined) {
					if (!adapter.validAttachment(pose, scene) || pose.id === pose.carrierId || !pose.offset || !finite(pose.offset.x) || !finite(pose.offset.y))
						return invalid();
				}
			}
		}
		for (let i = 0; i < animation.transitions.length; i++) {
			const item = animation.transitions[i];
			if (
				!item ||
				item.from !== animation.steps[i].id ||
				item.to !== animation.steps[i + 1].id ||
				!finite(item.duration) ||
				item.duration < 0.1 ||
				item.duration > 60 ||
				!Array.isArray(item.motions) ||
				item.motions.length > registry.size
			)
				return invalid();
			const keys = new Set<string>();
			for (const motion of item.motions) {
				if (
					!motion ||
					!registry.has(targetKey(motion)) ||
					keys.has(targetKey(motion)) ||
					!['straight', 'curve', 'custom', 'jump', 'draw'].includes(motion.path) ||
					!adapter.validMotion(motion, scene) ||
					(motion.type === 'guide' && !['straight', 'jump'].includes(motion.path)) ||
					!Array.isArray(motion.points) ||
					motion.points.length > 256 ||
					!motion.points.every((p) => p && finite(p.x) && finite(p.y)) ||
					typeof motion.smooth !== 'boolean' ||
					!['linear', 'in', 'out', 'in-out'].includes(motion.easing) ||
					!finite(motion.start) ||
					!finite(motion.end) ||
					motion.start < 0 ||
					motion.end > 1 ||
					motion.start >= motion.end
				)
					return invalid();
				if (motion.speed !== undefined && !MOTION_SPEEDS.includes(motion.speed as (typeof MOTION_SPEEDS)[number])) return invalid();
				if (motion.jumpDuration !== undefined && (!finite(motion.jumpDuration) || motion.jumpDuration < 0.01 || motion.jumpDuration > item.duration))
					return invalid();
				if (motion.jumpEffect !== undefined && !['cut', 'fade', 'shrink'].includes(motion.jumpEffect)) return invalid();
				keys.add(targetKey(motion));
			}
		}
		if (animation.drawings !== undefined) {
			if (!Array.isArray(animation.drawings) || animation.drawings.length > scene.freeStrokes.length * animation.steps.length) return invalid();
			const keys = new Set<string>();
			for (const drawing of animation.drawings) {
				if (
					!drawing ||
					!scene.freeStrokes.some((stroke) => stroke.id === drawing.id) ||
					!animation.steps.some((step) => step.id === drawing.stepId) ||
					!['draw', 'instant', 'linear', 'jump'].includes(drawing.mode) ||
					!['linear', 'in', 'out', 'in-out'].includes(drawing.easing) ||
					!finite(drawing.start) ||
					!finite(drawing.end) ||
					drawing.start < 0 ||
					drawing.end > 1 ||
					drawing.start >= drawing.end ||
					(drawing.speed !== undefined && !MOTION_SPEEDS.includes(drawing.speed as (typeof MOTION_SPEEDS)[number])) ||
					(drawing.jumpEffect !== undefined && !['cut', 'fade'].includes(drawing.jumpEffect)) ||
					(drawing.jumpDuration !== undefined &&
						(!finite(drawing.jumpDuration) ||
							drawing.jumpDuration < 0.01 ||
							drawing.jumpDuration >
								(animation.transitions.find((item) => item.to === drawing.stepId || item.from === drawing.stepId)?.duration ?? 1)))
				)
					return invalid();
				const key = `${drawing.stepId}:${drawing.id}`;
				if (keys.has(key)) return invalid();
				keys.add(key);
			}
		}
		if (animationDuration(animation) > MAX_ANIMATION_SECONDS + 0.000001) return invalid();
		return cloneAnimation(animation);
	};

	return {
		MOTION_SPEEDS,
		motionArrival,
		cloneAnimation,
		retimeTransition,
		targetKey,
		sameTarget,
		animationDuration,
		stepTime,
		defaultMotion,
		capturePoses,
		animationTargetChanged,
		createAnimation,
		rebuildTransitions,
		insertAnimationStep,
		appendAnimationStep,
		captureAnimationEdits,
		applyAnimationStep,
		relativePoint,
		motionPoints,
		evaluateAnimation,
		validateAnimation
	};
}
