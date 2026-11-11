import { createSceneAnimationEngine, type SceneAnimationAdapter } from '../../play-builder-animation-engine';
import type { AnimationPose } from '../../play-builder-animation';
import type { FieldGuide, GuideColor } from '../../play-builder-scene';
import { playBuilderGuideColor } from '../../play-builder-rendering';
const colors = ['orange', 'gold', 'yellow', 'red', 'cyan', 'blue', 'green', 'purple', 'black', 'white', 'gray', 'pink'];
export const flagFootballAnimationAdapter: SceneAnimationAdapter = {
	attachmentOffset: { x: 12, y: 8 },
	markerColor: (marker) =>
		marker.color ??
		(marker.kind === 'team-a' || marker.kind === 'team-k'
			? 'black'
			: marker.kind.startsWith('team-')
				? 'white'
				: marker.kind === 'bean-bag'
					? 'blue'
					: marker.kind === 'deflag'
						? 'red'
						: 'yellow'),
	guideY: () => 242,
	captureGuide: (guide) => {
		const down = (guide as FieldGuide).down;
		return down !== undefined ? { down } : {};
	},
	applyGuide: (guide, pose) => ({ down: (pose as AnimationPose).down ?? (guide as FieldGuide).down }),
	initializePose: (pose, scene) => {
		if (pose.type === 'guide' && (pose as AnimationPose).down === undefined) {
			const down = (scene.guides.find((guide) => guide.id === pose.id) as FieldGuide | undefined)?.down;
			return down !== undefined ? { down } : {};
		}
	},
	captureCurrent: (pose) => ((pose as AnimationPose).down !== undefined ? { down: (pose as AnimationPose).down } : {}),
	changedState: (pose) => (pose as AnimationPose).down,
	jumpState: (from, to, fraction) => ({ down: ((fraction >= 1 ? to : from) as AnimationPose).down }),
	motionShadow: (scene, target, motion, start, end, position, fraction) => {
		if (motion.path !== 'curve' || target.type !== 'marker' || !scene.markers.some((marker) => marker.id === target.id && marker.kind === 'ball'))
			return;
		const y = start.y + (end.y - start.y) * fraction,
			height = Math.max(0, y - position.y);
		return { x: position.x, y: y + 9, scale: Math.max(0.3, 1 / (1 + height / 55)) };
	},
	color: (color) => playBuilderGuideColor(color as GuideColor),
	validColor: (color) => colors.includes(color),
	validDrawingColor: (color) => ['red', 'orange', 'yellow', 'green', 'cyan', 'blue', 'purple', 'white', 'gray', 'black'].includes(color),
	validAttachment: (pose, scene) =>
		scene.markers.some((marker) => pose.type === 'marker' && marker.id === pose.id && marker.kind === 'ball') &&
		scene.markers.some((marker) => marker.id === pose.carrierId && marker.kind.startsWith('team-')),
	validMotion: (motion, scene) =>
		motion.path !== 'draw' || (motion.type === 'path' && scene.paths.some((path) => path.id === motion.id && path.kind !== 'line')),
	validPose: (pose) => {
		const down = (pose as AnimationPose).down;
		return down === undefined || (pose.type === 'guide' && ['1st', '2nd', '3rd', '4th', 'pat'].includes(down));
	},
	clockKeys: ['game', 'play']
};

export const flagFootballAnimationEngine = createSceneAnimationEngine(flagFootballAnimationAdapter);
