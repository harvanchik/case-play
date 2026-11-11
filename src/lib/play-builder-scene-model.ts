/** Common scene primitives. Sport names, palettes, metadata, and rules belong to adapters. */
export type Point = { x: number; y: number };
export type ScenePaint<C extends string = string> = {
	animationColor?: string;
	colorFrom?: C;
	colorMix?: number;
	animationScale?: number;
	animationOpacity?: number;
};
export type SceneMarker<K extends string = string, C extends string = string, Extra extends object = {}> = Point &
	ScenePaint<C> & {
		id: number;
		kind: K;
		name?: string;
		label?: string;
		color?: C;
		animationShadow?: Point & { scale?: number };
		animationLabelOpacity?: number;
	} & Extra;
export type ScenePath<K extends string = string, C extends string = string> = ScenePaint<C> & {
	id: number;
	kind: K;
	start: Point;
	end: Point;
	color: C;
	style: 'solid' | 'dashed' | 'dotted';
	startMarkerId?: number;
	points?: Point[];
	animationReveal?: number;
};
export type SceneGuide<K extends string = string, C extends string = string, Extra extends object = {}> = ScenePaint<C> & {
	id: number;
	kind: K;
	x: number;
	color: C;
	style: 'solid' | 'dashed' | 'dotted';
	name?: string;
} & Extra;
export type SceneStroke<C extends string = string> = {
	id: number;
	color: C;
	points: Point[];
	width?: number;
	animationColor?: string;
	animationOpacity?: number;
};
export type SceneLayer = { type: 'guide' | 'path' | 'marker'; id: number };
export type BuilderScene<
	M extends SceneMarker = SceneMarker,
	P extends ScenePath = ScenePath,
	G extends SceneGuide = SceneGuide,
	S extends SceneStroke = SceneStroke
> = { markers: M[]; paths: P[]; guides: G[]; freeStrokes: S[]; layerOrder: SceneLayer[] };
