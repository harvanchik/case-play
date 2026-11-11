import { concurrentVideoExports } from './play-builder-video-batch';
import type { BuilderFrameRenderer } from './play-builder-renderer';
export type BuilderExportFile = { name: string; blob: Blob };
export const exportFilename = (name: string, extension: string, animation = false) =>
	(name.replace(/[<>:"/\\|?*]/g, '').trim() || 'Play') + (animation ? ' Animation' : '') + '.' + extension;
export function selectExportIndexes(length: number, active: number, all: boolean, eligible: readonly number[] = Array.from({ length }, (_, i) => i)) {
	return all ? [...eligible] : [eligible.includes(active) ? active : eligible[0]].filter((index): index is number => index !== undefined);
}
export async function packageBuilderExports(files: BuilderExportFile[], zipName: string) {
	if (files.length === 1) return files[0];
	const entries: Record<string, Uint8Array> = {};
	for (const file of files) {
		let name = file.name,
			suffix = 2;
		const dot = name.lastIndexOf('.'),
			base = name.slice(0, dot),
			extension = name.slice(dot);
		while (entries[name]) name = `${base} (${suffix++})${extension}`;
		entries[name] = new Uint8Array(await file.blob.arrayBuffer());
	}
	const { zipSync } = await import('fflate');
	return { name: zipName, blob: new Blob([zipSync(entries, { level: 0 }) as BlobPart], { type: 'application/zip' }) };
}
export function downloadBuilderFile(file: BuilderExportFile) {
	const url = URL.createObjectURL(file.blob),
		link = document.createElement('a');
	link.href = url;
	link.download = file.name;
	link.click();
	setTimeout(() => URL.revokeObjectURL(url), 60000);
}

/** Shared batch/progress/cancellation orchestration. Rendering and encoding are ports. */
export function createBuilderExportController() {
	async function images<Frame>(options: {
		indexes: readonly number[];
		signal: AbortSignal;
		render: (index: number) => Promise<Frame>;
		encode: (frame: Frame, index: number) => Promise<BuilderExportFile>;
		progress: (percent: number) => void;
		pdf?: (frames: Frame[]) => Promise<void>;
		download: (files: BuilderExportFile[]) => Promise<void>;
	}) {
		const frames: Frame[] = [],
			files: BuilderExportFile[] = [];
		for (let count = 0; count < options.indexes.length; count++) {
			options.signal.throwIfAborted();
			const index = options.indexes[count];
			options.progress(Math.round(((count + 0.2) / options.indexes.length) * 100));
			const frame = await options.render(index);
			options.progress(Math.round(((count + 0.8) / options.indexes.length) * 100));
			if (options.pdf) frames.push(frame);
			else files.push(await options.encode(frame, index));
			options.signal.throwIfAborted();
			options.progress(Math.round(((count + 1) / options.indexes.length) * 100));
		}
		options.signal.throwIfAborted();
		if (options.pdf) await options.pdf(frames);
		else await options.download(files);
	}
	async function videos<Snapshot, Frame>(options: {
		jobs: readonly Snapshot[];
		parallelism: number;
		renderer: BuilderFrameRenderer<Snapshot, Frame>;
		signal: AbortSignal;
		abort: (error: unknown) => void;
		progress: (percent: number) => void;
		encode: (job: Snapshot, draw: (time: number) => Promise<Frame>, progress: (percent: number) => void) => Promise<BuilderExportFile>;
	}) {
		const progress = options.jobs.map(() => 0);
		return concurrentVideoExports(
			[...options.jobs],
			options.parallelism,
			(job, index) =>
				options.encode(
					job,
					(time) => options.renderer.render(job, time, options.signal),
					(value) => {
						progress[index] = value;
						options.progress(Math.round(progress.reduce((a, b) => a + b, 0) / progress.length));
					}
				),
			options.signal,
			options.abort
		);
	}
	return { images, videos };
}
