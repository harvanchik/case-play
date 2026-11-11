/** Candidate geometry comes from the sport; dwell timing and stale-session guards are shared. */
export function createPlacementController(adapter: {
	threshold: number;
	delay: number;
	write: (value: number | null) => void;
	clock?: { set: (callback: () => void, delay: number) => unknown; clear: (handle: unknown) => void };
}) {
	const clock = adapter.clock ?? {
		set: (callback: () => void, delay: number) => setTimeout(callback, delay),
		clear: (handle: unknown) => clearTimeout(handle as ReturnType<typeof setTimeout>)
	};
	let timer: unknown = null,
		generation = 0;
	function clear() {
		generation++;
		if (timer !== null) clock.clear(timer);
		timer = null;
		adapter.write(null);
	}
	function nearest(candidates: readonly number[], position: number) {
		if (!candidates.length) return null;
		const nearest = candidates.reduce((closest, candidate) => (Math.abs(candidate - position) < Math.abs(closest - position) ? candidate : closest));
		return Math.abs(nearest - position) <= adapter.threshold ? nearest : null;
	}
	function schedule(value: number, valid: () => boolean, instant = false, apply = (value: number) => adapter.write(value)) {
		clear();
		const session = generation;
		const commit = () => {
			timer = null;
			if (session === generation && valid()) apply(value);
		};
		if (instant) commit();
		else timer = clock.set(commit, adapter.delay);
	}
	return { clear, nearest, schedule, dispose: clear };
}
