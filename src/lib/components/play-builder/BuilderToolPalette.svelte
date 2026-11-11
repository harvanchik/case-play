<script lang="ts">
	import HoverTooltip from '../HoverTooltip.svelte';
	import type { PlayBuilderToolDefinition } from '$lib/play-builder-definition';
	type Item = PlayBuilderToolDefinition<string, string>;
	export let rows: readonly (readonly Item[])[];
	export let selected: string;
	export let labels: Record<string, string>;
	export let shortcuts: Record<string, string[]>;
	export let disabledTools: readonly string[];
	export let layout: (row: readonly Item[]) => { wrap: boolean; aspect: number; tutorial?: string };
	export let horizontal: (item: Item) => boolean;
	export let onactivate: (item: Item, event: PointerEvent | MouseEvent) => void;
	export let onedit: (item: Item, event: MouseEvent) => void;
</script>

<div class="flex w-full flex-col gap-px bg-stone-500 p-px" role="toolbar" aria-label="Drawing tools">
	{#each rows as row}
		{@const format = layout(row)}
		<div
			data-tutorial={format.tutorial}
			class="flex min-h-0 w-full shrink-0"
			class:flex-wrap={format.wrap}
			style={`aspect-ratio: ${format.aspect} / 1;`}
		>
			{#each row as item, itemIndex}
				<HoverTooltip
					text={labels[item.id]}
					shortcutKeys={shortcuts[item.id]}
					minWidthPx={0}
					wrapperClass={format.wrap ? 'flex h-1/2 w-1/2 min-w-0 shrink-0' : 'flex h-full min-w-0 flex-1'}
				>
					<button
						type="button"
						data-builder-tool
						data-tutorial-tool={item.id}
						aria-label={labels[item.id]}
						aria-pressed={selected === item.id}
						disabled={disabledTools.includes(item.id)}
						class:animation-tool-disabled={disabledTools.includes(item.id)}
						on:pointerdown={(event) => {
							if (event.button === 0) onactivate(item, event);
						}}
						on:click={(event) => {
							if (event.detail === 0) onactivate(item, event);
						}}
						on:dblclick|stopPropagation={(event) => onedit(item, event)}
						on:contextmenu|preventDefault|stopPropagation={(event) => onedit(item, event)}
						class="flex h-full w-full cursor-pointer flex-col items-center justify-center gap-0 bg-stone-100 text-xs font-bold text-stone-600 transition-colors hover:bg-white hover:text-stone-900 sm:text-sm"
						class:flex-row={horizontal(item)}
						class:border-r={(row.length === 2 && itemIndex === 0) || (format.wrap && itemIndex % 2 === 0)}
						class:border-b={format.wrap && itemIndex < 2}
						class:border-stone-400={(row.length === 2 && itemIndex === 0) || format.wrap}
						class:!bg-stone-900={selected === item.id}
						class:!text-white={selected === item.id}
					>
						<slot {item} />
					</button></HoverTooltip
				>
			{/each}
		</div>
	{/each}
</div>

<style>
	.animation-tool-disabled {
		opacity: 0.35;
		cursor: not-allowed !important;
	}
</style>
