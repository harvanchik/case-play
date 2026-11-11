/** A sport renders immutable authored snapshots at deterministic authored times. */
export interface BuilderFrameRenderer<Snapshot, Frame> {
	render(snapshot: Snapshot, time: number, signal: AbortSignal): Promise<Frame>;
}

/** A live SVG renderer must capture synchronously before another snapshot is applied.
 * Rasterization may continue concurrently after capture; failed captures don't poison the queue. */
export function createQueuedFrameRenderer<Snapshot, Capture, Frame>(adapter: {
	apply: (snapshot: Snapshot, time: number) => Promise<void>;
	capture: (snapshot: Snapshot, time: number) => Capture;
	rasterize: (capture: Capture) => Promise<Frame>;
}): BuilderFrameRenderer<Snapshot, Frame> & { idle: () => Promise<void> } {
	let queue = Promise.resolve();
	async function render(snapshot: Snapshot, time: number, signal: AbortSignal) {
		let result!: Promise<Frame>;
		const capture = queue.then(async () => {
			signal.throwIfAborted();
			await adapter.apply(snapshot, time);
			signal.throwIfAborted();
			result = adapter.rasterize(adapter.capture(snapshot, time));
			result.catch(() => {});
		});
		queue = capture.catch(() => {});
		await capture;
		return result;
	}
	return { render, idle: () => queue };
}

/** Presentation-only overlay keeps authoring UI frozen while offscreen frames are captured. */
export function freezeBuilderSurface(source: SVGSVGElement) {
	const frozen = source.cloneNode(true) as SVGSVGElement;
	frozen.setAttribute('data-export-preview', '');
	frozen.setAttribute('aria-hidden', 'true');
	frozen.removeAttribute('role');
	Object.assign(frozen.style, {
		position: 'absolute',
		inset: '0',
		width: '100%',
		height: '100%',
		pointerEvents: 'none',
		zIndex: '50',
		visibility: 'visible'
	});
	const ids = new Map(Array.from(frozen.querySelectorAll('[id]')).map((node) => [node.id, `export-preview-${node.id}`]));
	for (const node of [frozen, ...Array.from(frozen.querySelectorAll('*'))]) {
		for (const attribute of Array.from(node.attributes)) {
			let value = attribute.value;
			for (const [id, replacement] of ids) {
				value = value.replaceAll(`url(#${id})`, `url(#${replacement})`);
				if (value === `#${id}`) value = `#${replacement}`;
			}
			if (attribute.name === 'id') value = ids.get(value) ?? value;
			if (value !== attribute.value) node.setAttribute(attribute.name, value);
		}
		(node as SVGElement).style.pointerEvents = 'none';
	}
	const visibility = source.style.visibility;
	source.parentElement!.appendChild(frozen);
	source.style.visibility = 'hidden';
	return () => {
		source.style.visibility = visibility;
		frozen.remove();
	};
}
