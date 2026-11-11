import type { Point } from './play-builder-scene-model';
import type { DrawingAnimation } from './play-builder-drawing-animation';
export type AnimationTarget = { type: 'marker' | 'guide' | 'path'; id: number };
export type AnimationPose<C extends string = string, Extra extends object = {}> = AnimationTarget &
	Point & {
		visible: boolean;
		color?: C;
		animationColor?: string;
		colorFrom?: C;
		colorMix?: number;
		end?: Point;
		points?: Point[];
		animationScale?: number;
		animationOpacity?: number;
		animationLabelOpacity?: number;
		animationReveal?: number;
		animationShadow?: Point & { scale?: number };
		label?: string | null;
		name?: string | null;
		carrierId?: number;
		offset?: Point;
	} & Extra;
export type AnimationStep<C extends string = string, Extra extends object = {}> = {
	id: string;
	name: string;
	poses: AnimationPose<C, Extra>[];
	clocks?: { game?: boolean; play?: boolean };
	strokeIds?: number[];
	strokeOffsets?: { id: number; x: number; y: number; color?: C }[];
};
export type Motion = AnimationTarget & {
	path: 'straight' | 'curve' | 'custom' | 'jump' | 'draw';
	speed?: number;
	jumpEffect?: 'cut' | 'fade' | 'shrink';
	jumpDuration?: number;
	/** Geometry is relative to the endpoints: x is progress, y is perpendicular field distance. */
	points: Point[];
	smooth: boolean;
	start: number;
	end: number;
	easing: 'linear' | 'in' | 'out' | 'in-out';
};

export type AnimationTransition = { from: string; to: string; duration: number; motions: Motion[] };
export type PlayAnimation<C extends string = string, Extra extends object = {}> = {
	drawings?: DrawingAnimation[];
	steps: AnimationStep<C, Extra>[];
	transitions: AnimationTransition[];
};
