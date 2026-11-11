export type BuilderPlay<Scene, Settings, Animation> = {
	id: number;
	name: string;
	scene: Scene;
	settings: Settings;
	animation?: Animation;
};

/** Owns collection edits, without knowing a sport's scene, settings, or renderer. */
export function createPlayCollectionController<P extends { id: number; name: string }>(adapter: {
	read: () => { plays: P[]; activeIndex: number };
	write: (plays: P[], activeIndex: number) => void;
	checkpoint: () => void;
	flush: () => void;
	load: (index: number) => void;
	allocateId: () => number;
	clone: (play: P) => P;
	create: (id: number, name: string) => P;
	maxPlays: number;
	maxNameLength: number;
	fallbackName: () => string;
}) {
	const nextNumber = () => Math.max(0, ...adapter.read().plays.map((play) => Number(/^Play (\d+)$/.exec(play.name)?.[1] ?? 0))) + 1;
	function uniqueName(base: string) {
		const names = new Set(adapter.read().plays.map((play) => play.name.toLowerCase()));
		if (!names.has(base.toLowerCase())) return base.slice(0, adapter.maxNameLength);
		for (let i = 2; i < 100; i++) {
			const suffix = ` ${i}`,
				candidate = base.slice(0, adapter.maxNameLength - suffix.length) + suffix;
			if (!names.has(candidate.toLowerCase())) return candidate;
		}
		return adapter.fallbackName();
	}
	function append(create = adapter.create) {
		if (adapter.read().plays.length >= adapter.maxPlays) return false;
		adapter.checkpoint();
		adapter.flush();
		const { plays } = adapter.read();
		const play = create(adapter.allocateId(), uniqueName(`Play ${nextNumber()}`));
		adapter.write([...plays, play], plays.length);
		adapter.load(plays.length);
		return true;
	}
	function rename(id: number, value: string) {
		const name = value.trim().slice(0, adapter.maxNameLength),
			state = adapter.read();
		if (!name || !state.plays.some((play) => play.id === id && play.name !== name)) return false;
		adapter.checkpoint();
		adapter.write(
			state.plays.map((play) => (play.id === id ? { ...play, name } : play)),
			state.activeIndex
		);
		return true;
	}
	function duplicate(id: number) {
		if (adapter.read().plays.length >= adapter.maxPlays || !adapter.read().plays.some((play) => play.id === id)) return false;
		adapter.checkpoint();
		adapter.flush();
		const { plays } = adapter.read(),
			index = plays.findIndex((play) => play.id === id),
			source = plays[index];
		const copy = { ...adapter.clone(source), id: adapter.allocateId(), name: uniqueName(`${source.name} Copy`) };
		adapter.write([...plays.slice(0, index + 1), copy, ...plays.slice(index + 1)], index + 1);
		adapter.load(index + 1);
		return true;
	}
	function remove(id: number) {
		let state = adapter.read();
		if (state.plays.length <= 1 || !state.plays.some((play) => play.id === id)) return false;
		adapter.checkpoint();
		adapter.flush();
		state = adapter.read();
		const index = state.plays.findIndex((play) => play.id === id),
			active = state.plays[state.activeIndex]?.id,
			plays = state.plays.filter((play) => play.id !== id),
			retained = plays.findIndex((play) => play.id === active),
			next = retained >= 0 ? retained : Math.min(index, plays.length - 1);
		adapter.write(plays, next);
		adapter.load(next);
		return true;
	}
	function reorder(ids: number[]) {
		const state = adapter.read();
		if (ids.length !== state.plays.length || new Set(ids).size !== ids.length || ids.some((id) => !state.plays.some((play) => play.id === id)))
			return false;
		adapter.checkpoint();
		adapter.flush();
		const { plays, activeIndex } = adapter.read(),
			active = plays[activeIndex].id,
			next = ids.map((id) => plays.find((play) => play.id === id)!);
		adapter.write(
			next,
			next.findIndex((play) => play.id === active)
		);
		return true;
	}
	return { append, rename, duplicate, remove, reorder, nextNumber, uniqueName };
}
