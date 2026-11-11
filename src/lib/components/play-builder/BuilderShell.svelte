<script lang="ts">
	import './builder-shell.css';
	export let element: HTMLElement;
	export let label: string;
	export let surface: { width: number; height: number };
	export let saving = false;
	export let presentation = false;
	export let viewOnly = false;
	export let preview = false;
	export let laser = false;
	export let exporting = false;
	export let highContrast = false;
	export let oninteract: () => void = () => {};
</script>

<fieldset class="contents" disabled={saving}>
	<section
		bind:this={element}
		data-builder-shell
		tabindex="-1"
		inert={saving}
		class="relative isolate border-2 border-stone-900 bg-stone-800 shadow-lg select-none"
		class:presentation-mode={presentation}
		class:view-only={viewOnly}
		class:animation-preview={preview}
		class:laser-active={laser}
		class:video-exporting={exporting}
		class:high-contrast-mode={highContrast}
		style:--builder-surface-ratio={surface.width / surface.height}
		aria-label={label}
		on:pointerdown={oninteract}
	>
		<slot />
	</section>
</fieldset>
