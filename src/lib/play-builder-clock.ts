import type { PlayAnimation } from './play-builder-animation-model';
/** Evaluate the display clock without changing the authored starting time. */
export const evaluateAnimationClock = (initialSeconds: number, time: number) => {
	const elapsed = Math.max(0, Number.isFinite(time) ? time : 0);
	const initial = Math.max(0, initialSeconds);
	const expired = initial > 0 && elapsed >= initial;
	return { seconds: Math.max(0, Math.ceil(initial - elapsed)), expired, visible: !expired || Math.floor((elapsed - initial) * 2) % 2 === 0 };
};

/** Integrate only running clock intervals; step commands persist until superseded. */
export function evaluateAnimationClockControl(animation: PlayAnimation | undefined, time: number, kind: 'game' | 'play', automaticStop = Infinity) {
	const end = Math.max(0, Number.isFinite(time) ? time : 0);
	const events: { time: number; running: boolean }[] = [];
	let at = 0;
	for (let index = 0; index < (animation?.steps.length ?? 0); index++) {
		const value = animation!.steps[index].clocks?.[kind];
		if (value !== undefined) events.push({ time: at, running: value });
		at += animation!.transitions[index]?.duration ?? 0;
	}
	if (Number.isFinite(automaticStop)) events.push({ time: automaticStop, running: false });
	events.sort((a, b) => a.time - b.time);
	let elapsed = 0,
		last = 0,
		running = true;
	for (const event of events) {
		if (event.time > end) break;
		if (running) elapsed += event.time - last;
		last = event.time;
		running = event.running;
	}
	if (running) elapsed += end - last;
	return { elapsed, running };
}
