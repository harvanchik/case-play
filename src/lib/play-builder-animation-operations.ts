import type { AnimationTarget, AnimationTransition, AnimationStep, AnimationPose, Motion, PlayAnimation } from './play-builder-animation-model';
import type { Point } from './play-builder-scene-model';
const MAX_ANIMATION_STEPS = 61,
	MAX_ANIMATION_SECONDS = 60;
const newStepId = () => globalThis.crypto.randomUUID();
const MOTION_SPEEDS = [0.25, 0.5, 0.75, 1, 1.25, 1.5, 1.75, 2] as const;
const motionArrival = (motion: Motion) => Math.min(1, motion.start + (motion.end - motion.start) / (motion.speed ?? 1));
const cloneAnimation = (animation: PlayAnimation): PlayAnimation => structuredClone(animation);
/** Retime an already-cloned animation, preserving authored seconds for partial windows. */
function retimeTransition(animation: PlayAnimation, index: number, duration: number) {
	const transition = animation.transitions[index];
	const previous = transition.duration;
	const retime = (timing: { start: number; end: number; speed?: number; jumpDuration?: number }, jump = false) => {
		if (timing.jumpDuration !== undefined) timing.jumpDuration = Math.min(duration, timing.jumpDuration);
		if (timing.start === 0 && timing.end === 1 && (jump || (timing.speed ?? 1) === 1)) return;
		const minimum = 0.01 / duration;
		timing.end = jump ? 1 : Math.max(minimum, Math.min(1, (timing.end * previous) / duration));
		timing.start = Math.max(0, Math.min(timing.end - minimum, (timing.start * previous) / duration));
	};
	transition.motions.forEach((motion) => retime(motion, motion.path === 'jump'));
	animation.drawings
		?.filter((drawing) => drawing.stepId === transition.to || (drawing.stepId === animation.steps[0].id && transition.from === drawing.stepId))
		.forEach((drawing) => retime(drawing, drawing.mode === 'jump'));
	transition.duration = duration;
}
const targetKey = (target: { type: string; id: number }) => `${target.type}:${target.id}`;
const sameTarget = (a: AnimationTarget, b: AnimationTarget) => a.type === b.type && a.id === b.id;
const animationDuration = (animation?: PlayAnimation) => animation?.transitions.reduce((sum, item) => sum + item.duration, 0) ?? 0;
const stepTime = (animation: PlayAnimation, index: number) => animation.transitions.slice(0, index).reduce((sum, item) => sum + item.duration, 0);
const defaultMotion = (target: AnimationTarget): Motion => ({
	...target,
	path: 'straight',
	points: [],
	smooth: true,
	start: 0,
	end: 1,
	easing: 'linear'
});

/** Keep transition settings only when the same two neighboring steps remain adjacent. */
const rebuildTransitions = (animation: PlayAnimation): PlayAnimation => ({
	...animation,
	...(animation.drawings ? { drawings: animation.drawings.filter((item) => animation.steps.some((step) => step.id === item.stepId)) } : {}),
	steps: animation.steps,
	transitions: animation.steps.slice(1).map(
		(step, index) =>
			animation.transitions.find((item) => item.from === animation.steps[index].id && item.to === step.id) ?? {
				from: animation.steps[index].id,
				to: step.id,
				duration: 1,
				motions: []
			}
	)
});
const copyAnimationStep = (animation: PlayAnimation, index: number, insertAt: number): PlayAnimation => {
	if (animation.steps.length >= MAX_ANIMATION_STEPS) throw new Error('Animations can contain up to 61 steps and 60 seconds.');
	const next = cloneAnimation(animation);
	next.steps.splice(insertAt, 0, { ...structuredClone(next.steps[index]), id: newStepId(), name: `Step ${next.steps.length + 1}` });
	const rebuilt = rebuildTransitions(next);
	if (animationDuration(rebuilt) > MAX_ANIMATION_SECONDS) throw new Error('Animation exceeds 60 seconds.');
	return rebuilt;
};

/** Duplicate next to the selected step, retaining unaffected neighboring transitions. */
const insertAnimationStep = (animation: PlayAnimation, index: number) => copyAnimationStep(animation, index, index + 1);
/** Add a copy of the last pose at the end, leaving the existing step order intact. */
const appendAnimationStep = (animation: PlayAnimation) => copyAnimationStep(animation, animation.steps.length - 1, animation.steps.length);

const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const clamp = (value: number) => Math.max(0, Math.min(1, value));
const relativePoint = (point: Point, start: Point, end: Point): Point => {
	const dx = end.x - start.x || (end.y === start.y ? 1 : 0),
		dy = end.y - start.y;
	const length = Math.hypot(dx, dy) || 1;
	return {
		x: ((point.x - start.x) * dx + (point.y - start.y) * dy) / (length * length),
		y: ((point.y - start.y) * dx - (point.x - start.x) * dy) / length
	};
};
const absolutePoint = (point: Point, start: Point, end: Point): Point => {
	const dx = end.x - start.x || (end.y === start.y ? 1 : 0),
		dy = end.y - start.y,
		length = Math.hypot(dx, dy) || 1;
	return { x: start.x + point.x * dx - (point.y * dy) / length, y: start.y + point.x * dy + (point.y * dx) / length };
};
const motionPoints = (motion: Motion, start: Point, end: Point): Point[] => {
	if (motion.path === 'straight' || motion.path === 'jump' || motion.path === 'draw') return [{ ...start }, { ...end }];
	if (motion.path === 'curve') {
		const bend = absolutePoint(motion.points[0] ?? { x: 0.5, y: -35 }, start, end);
		return Array.from({ length: 65 }, (_, i) => {
			const t = i / 64,
				u = 1 - t;
			return { x: u * u * start.x + 2 * u * t * bend.x + t * t * end.x, y: u * u * start.y + 2 * u * t * bend.y + t * t * end.y };
		});
	}
	let points = [start, ...motion.points.map((point) => absolutePoint(point, start, end)), end].map((point) => ({ ...point }));
	if (motion.smooth)
		for (let pass = 0; pass < 2; pass++) {
			const result: Point[] = [points[0]];
			for (let i = 0; i < points.length - 1; i++)
				result.push(
					{ x: mix(points[i].x, points[i + 1].x, 0.25), y: mix(points[i].y, points[i + 1].y, 0.25) },
					{ x: mix(points[i].x, points[i + 1].x, 0.75), y: mix(points[i].y, points[i + 1].y, 0.75) }
				);
			points = [...result, points.at(-1)!];
		}
	return points;
};
const distancePoint = (points: Point[], progress: number): Point => {
	const lengths = points.slice(1).map((point, i) => Math.hypot(point.x - points[i].x, point.y - points[i].y));
	let remaining = lengths.reduce((sum, value) => sum + value, 0) * clamp(progress);
	for (let i = 0; i < lengths.length; i++) {
		if (remaining <= lengths[i] && lengths[i] > 0)
			return { x: mix(points[i].x, points[i + 1].x, remaining / lengths[i]), y: mix(points[i].y, points[i + 1].y, remaining / lengths[i]) };
		remaining -= lengths[i];
	}
	return { ...points.at(-1)! };
};
const ease = (value: number, easing: Motion['easing']) =>
	easing === 'in'
		? value * value
		: easing === 'out'
			? 1 - (1 - value) ** 2
			: easing === 'in-out'
				? value < 0.5
					? 2 * value * value
					: 1 - (-2 * value + 2) ** 2 / 2
				: value;

/** Pure, seekable evaluation. Ball endpoints are evaluated at release/catch time, not at step endpoints. */

export {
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
};
