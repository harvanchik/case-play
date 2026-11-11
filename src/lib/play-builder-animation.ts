import { flagFootballAnimationEngine } from './sports/flag-football/animation-adapter';
import type { AnimationPose as CorePose, AnimationStep as CoreStep, PlayAnimation as CoreAnimation } from './play-builder-animation-model';
import type { DownMarkerValue, GuideColor, PlayBuilderScene, Point } from './play-builder-scene';
export type { AnimationTarget, Motion, AnimationTransition } from './play-builder-animation-model';
import type { AnimationTarget, Motion } from './play-builder-animation-model';
export type AnimationPose = CorePose<GuideColor, { down?: DownMarkerValue }>;
export type AnimationStep = CoreStep<GuideColor, { down?: DownMarkerValue }>;
export type PlayAnimation = CoreAnimation<GuideColor, { down?: DownMarkerValue }>;
export const MAX_ANIMATION_SECONDS = 60,
	MAX_ANIMATION_STEPS = 61;
const engine = flagFootballAnimationEngine;
export const {
	MOTION_SPEEDS,
	motionArrival,
	retimeTransition,
	targetKey,
	sameTarget,
	animationDuration,
	stepTime,
	defaultMotion,
	relativePoint,
	motionPoints
} = engine;
export const cloneAnimation = (animation: PlayAnimation) => engine.cloneAnimation(animation) as PlayAnimation;
export const capturePoses = (scene: PlayBuilderScene) => engine.capturePoses(scene) as AnimationPose[];
export const animationTargetChanged = (animation: PlayAnimation, index: number, target: AnimationTarget) =>
	engine.animationTargetChanged(animation, index, target);
export const createAnimation = (scene: PlayBuilderScene) => engine.createAnimation(scene) as PlayAnimation;
export const rebuildTransitions = (animation: PlayAnimation) => engine.rebuildTransitions(animation) as PlayAnimation;
export const insertAnimationStep = (animation: PlayAnimation, index: number) => engine.insertAnimationStep(animation, index) as PlayAnimation;
export const appendAnimationStep = (animation: PlayAnimation) => engine.appendAnimationStep(animation) as PlayAnimation;
export const captureAnimationEdits = (base: PlayBuilderScene, live: PlayBuilderScene, animation: PlayAnimation, index: number) =>
	engine.captureAnimationEdits(base, live, animation, index) as { scene: PlayBuilderScene; animation: PlayAnimation };
export const applyAnimationStep = (scene: PlayBuilderScene, step: AnimationStep) => engine.applyAnimationStep(scene, step) as PlayBuilderScene;
export const evaluateAnimation = (play: { scene: PlayBuilderScene; animation?: PlayAnimation }, time: number) =>
	engine.evaluateAnimation(play, time) as PlayBuilderScene;
export const validateAnimation = (value: unknown, scene: PlayBuilderScene) => engine.validateAnimation(value, scene) as PlayAnimation;

export { passBallToElement, firstBallMovementTime } from './sports/flag-football/animation-rules';

export { evaluateAnimationClock, evaluateAnimationClockControl } from './play-builder-clock';
