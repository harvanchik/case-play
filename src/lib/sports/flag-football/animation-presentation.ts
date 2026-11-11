import { flagFootballAnimationEngine, flagFootballAnimationAdapter } from './animation-adapter';
import { playBuilderAirbornePoint, playBuilderGuideColor, playBuilderGuideDash } from '../../play-builder-rendering';
import type { AnimationTarget, Motion } from '../../play-builder-animation-model';
import type { BuilderScene, ScenePath } from '../../play-builder-scene-model';
import type { GuideColor } from '../../play-builder-scene';
const defaultNames = {
	'official-r': 'Referee',
	'official-l': 'Line Judge',
	'official-f': 'Field Judge',
	'official-b': 'Back Judge',
	ball: 'Football',
	flag: 'Penalty Flag',
	'bean-bag': 'Bean Bag',
	deflag: 'Flag Belt',
	event: 'Event Marker',
	'team-a': 'Team A Player',
	'team-b': 'Team B Player',
	'team-k': 'Team K Player',
	'team-r': 'Team R Player',
	'line-of-scrimmage': 'Line of Scrimmage',
	'line-to-gain': 'Line to Gain',
	custom: 'Guide Line'
};
export const flagFootballAnimationPresentation = {
	panel: {
		defaultNames,
		attachmentOffset: flagFootballAnimationAdapter.attachmentOffset,
		arrowRoute: (arrow: ScenePath) =>
			arrow.points ??
			(arrow.kind === 'pass' || arrow.kind === 'kick'
				? Array.from({ length: 33 }, (_, i) => playBuilderAirbornePoint(arrow.kind as 'pass' | 'kick', arrow.start, arrow.end, i / 32, 50))
				: [arrow.start, arrow.end])
	},
	overlay: {
		engine: flagFootballAnimationEngine,
		surface: { width: 1000, height: 484, guideTop: 54, guideBottom: 430, hitTop: 50, hitBottom: 434 },
		color: (color: string) => playBuilderGuideColor(color as GuideColor),
		dash: playBuilderGuideDash,
		pathOptions: (target: AnimationTarget, scene: BuilderScene): [Motion['path'], string][] =>
			target.type === 'path'
				? scene.paths.find((path) => path.id === target.id)?.kind === 'line'
					? [
							['straight', 'Morph'],
							['jump', 'Jump']
						]
					: [
							['draw', 'Draw'],
							['straight', 'Morph'],
							['jump', 'Jump']
						]
				: target.type === 'guide'
					? [
							['straight', 'Shift'],
							['jump', 'Jump']
						]
					: [
							['straight', 'Linear'],
							['curve', 'Curved'],
							['custom', 'Custom'],
							['jump', 'Jump']
						],
		jumpOptions: (target: AnimationTarget): [string, string][] =>
			target.type === 'guide'
				? [
						['cut', 'Hard Cut'],
						['fade', 'Fade']
					]
				: [
						['cut', 'Hard Cut'],
						['fade', 'Fade'],
						['shrink', 'Shrink']
					]
	}
};
