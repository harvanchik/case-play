import type { PlayBuilderToolDefinition } from './play-builder-definition';
export type ToolKey = { key: string; code: string; ctrlKey: boolean; metaKey: boolean; altKey: boolean; shiftKey: boolean };
/** Shared selection/preset/shortcut policy; sport adapters create and constrain actual objects. */
export function createToolController<Tool extends string, Color>(adapter: {
	tools: () => readonly PlayBuilderToolDefinition<Tool, string>[];
	read: () => { selected: Tool; preset: Tool | null };
	write: (patch: { selected?: Tool; preset?: null }) => void;
	allowed: (tool: Tool) => boolean;
	onAttempt?: (tool: Tool) => void;
	beforeSelect: (tool: Tool, previous: Tool) => void;
	afterSelect: (tool: Tool) => void;
	toggleOff: (tool: Tool) => Tool | undefined;
	colors: (tool: Tool) => readonly Color[];
}) {
	const heldKeys = new Set<string>();
	const clicks = new Map<Tool, number[]>();
	function select(tool: Tool) {
		adapter.onAttempt?.(tool);
		if (!adapter.allowed(tool)) return false;
		const state = adapter.read();
		adapter.beforeSelect(tool, state.selected);
		if (state.preset !== null && state.preset !== tool) adapter.write({ preset: null });
		adapter.write({ selected: tool });
		adapter.afterSelect(tool);
		return true;
	}
	function activate(tool: Tool) {
		const off = adapter.toggleOff(tool);
		if (adapter.read().selected === tool && off !== undefined) return select(off);
		if (adapter.read().preset === tool) {
			adapter.write({ preset: null });
			return false;
		}
		return select(tool);
	}
	function shortcut(event: ToolKey) {
		if (event.ctrlKey || event.metaKey) return;
		const key = `${event.altKey ? 'alt+' : ''}${event.shiftKey ? 'shift+' : ''}${event.key.toLowerCase()}`;
		return adapter.tools().find((tool) => tool.shortcut === key);
	}
	function colorChord(event: ToolKey) {
		const digit = /^(?:Digit|Numpad)([0-9])$/.exec(event.code)?.[1];
		if (!digit || event.ctrlKey || event.metaKey) return null;
		const tool = adapter.tools().find((item) => {
			const keys = item.shortcut.split('+');
			return (
				heldKeys.has(`Key${keys.at(-1)!.toUpperCase()}`) &&
				keys.includes('shift') === event.shiftKey &&
				keys.includes('alt') === event.altKey &&
				adapter.colors(item.id).length > 0
			);
		});
		if (!tool) return null;
		const index = digit === '0' ? 9 : Number(digit) - 1;
		return { tool: tool.id, index, color: adapter.colors(tool.id)[index] };
	}
	const displayKeys = (keys: readonly string[], primary: string, alternate: string) =>
		keys.map((key) => (key === 'Alt' ? alternate : key === 'Ctrl' ? primary : key));
	function rapidClick(tool: Tool, now: number, count: number, window: number) {
		const times = [...(clicks.get(tool) ?? []).filter((time) => now - time <= window), now];
		clicks.set(tool, times.length >= count ? [] : times);
		return times.length >= count;
	}
	return {
		rapidClick,
		select,
		activate,
		shortcut,
		colorChord,
		displayKeys,
		heldKeys,
		hold: (code: string) => {
			if (code.startsWith('Key')) heldKeys.add(code);
		},
		release: (code: string) => heldKeys.delete(code),
		reset: () => heldKeys.clear()
	};
}

export function createBuilderCommandController(adapter: {
	selectAll: () => void;
	copy: () => boolean | void;
	cut: () => void;
	paste: () => void;
	undo: () => void;
	redo: () => void;
	canUndo: () => boolean;
	canRedo: () => boolean;
}) {
	return {
		clipboard(event: KeyboardEvent, enabled: boolean, selectedText: boolean) {
			const key = event.key.toLowerCase();
			if (!enabled || !(event.ctrlKey || event.metaKey) || event.altKey || event.shiftKey || !['a', 'c', 'x', 'v'].includes(key)) return false;
			if (key === 'c' && selectedText) return true;
			event.preventDefault();
			event.stopImmediatePropagation();
			if (key === 'a') adapter.selectAll();
			else if (key === 'c') adapter.copy();
			else if (key === 'x') adapter.cut();
			else adapter.paste();
			return true;
		},
		history(event: KeyboardEvent) {
			if (!(event.ctrlKey || event.metaKey) || event.altKey) return false;
			const key = event.key.toLowerCase(),
				redo = (key === 'z' && event.shiftKey) || (key === 'y' && !event.shiftKey),
				undo = key === 'z' && !event.shiftKey;
			if (!redo && !undo) return false;
			event.preventDefault();
			if (redo ? adapter.canRedo() : adapter.canUndo()) (redo ? adapter.redo : adapter.undo)();
			return true;
		}
	};
}
