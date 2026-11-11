import { flagFootballAnimationEngine as engine } from './animation-adapter';
import type { AnimationPose, AnimationStep, PlayAnimation, AnimationTarget } from '../../play-builder-animation';
import type { PlayBuilderScene } from '../../play-builder-scene';
const { defaultMotion, sameTarget, relativePoint, motionPoints } = engine;
const cloneAnimation = (animation: PlayAnimation) => engine.cloneAnimation(animation) as PlayAnimation;
const applyAnimationStep = (scene: PlayBuilderScene, step: AnimationStep) => engine.applyAnimationStep(scene, step) as PlayBuilderScene;
/** One-shot placement shortcut: no receiver/carrier reference survives the operation. */
export function passBallToElement(
	scene: PlayBuilderScene,
	animation: PlayAnimation,
	index: number,
	ballId: number,
	receiverId: number
): PlayAnimation {
	const next = cloneAnimation(animation);
	if (index < 1) return next;
	const current = applyAnimationStep(scene, next.steps[index]),
		previous = applyAnimationStep(scene, next.steps[index - 1]);
	const ball = current.markers.find((marker) => marker.id === ballId && marker.kind === 'ball'),
		receiver = current.markers.find((marker) => marker.id === receiverId && marker.kind !== 'event' && marker.id !== ballId);
	const pose = next.steps[index].poses.find((pose) => pose.type === 'marker' && pose.id === ballId);
	if (!ball || !receiver || !pose) return next;
	const start = previous.markers.find((marker) => marker.id === ballId) ?? ball,
		end = { x: receiver.x + 12, y: receiver.y + 10 };
	pose.x = end.x;
	pose.y = end.y;
	delete pose.carrierId;
	delete pose.offset;
	const lift = Math.max(12, Math.min(100, Math.hypot(end.x - start.x, end.y - start.y) * 0.3, (start.y + end.y) / 2 - 20));
	const control = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 - lift * 2 };
	const target = { type: 'marker' as const, id: ballId };
	const transition = next.transitions[index - 1],
		existing = transition.motions.find((item) => sameTarget(item, target));
	transition.motions = [
		...transition.motions.filter((item) => !sameTarget(item, target)),
		{ ...defaultMotion(target), ...existing, path: 'curve', points: [relativePoint(control, start, end)] }
	];
	return next;
}

/** First football movement, in authored seconds; independent of playback/scrubbing history. */
export function firstBallMovementTime(scene: PlayBuilderScene, animation?: PlayAnimation): number {
	if (!animation) return Infinity;
	let elapsed = 0;
	for (let index = 0; index < animation.transitions.length; index++) {
		const transition = animation.transitions[index],
			from = animation.steps[index],
			to = animation.steps[index + 1];
		let first = Infinity;
		for (const ball of scene.markers.filter((marker) => marker.kind === 'ball')) {
			const a = from.poses.find((p) => p.type === 'marker' && p.id === ball.id),
				b = to.poses.find((p) => p.type === 'marker' && p.id === ball.id);
			if (!a?.visible || !b?.visible) continue;
			const carried = a.carrierId !== undefined && a.carrierId === b.carrierId;
			const source = carried ? from.poses.find((p) => p.type === 'marker' && p.id === a.carrierId) : a;
			const destination = carried ? to.poses.find((p) => p.type === 'marker' && p.id === b.carrierId) : b;
			if (!source || !destination) continue;
			const motion = transition.motions.find((m) => sameTarget(m, source)) ?? defaultMotion(source);
			const resolve = (pose: AnimationPose, step: AnimationStep) => {
				const carrier = step.poses.find((p) => p.type === 'marker' && p.id === pose.carrierId);
				return carrier?.visible ? { x: carrier.x + (pose.offset?.x ?? 12), y: carrier.y + (pose.offset?.y ?? 8) } : pose;
			};
			const start = resolve(source, from),
				end = resolve(destination, to);
			const points = motion.path === 'jump' ? [start, end] : motionPoints(motion, start, end);
			if (points.some((point) => Math.hypot(point.x - start.x, point.y - start.y) > 0.000001))
				first = Math.min(first, elapsed + motion.start * transition.duration);
		}
		if (Number.isFinite(first)) return first;
		elapsed += transition.duration;
	}
	return Infinity;
}
