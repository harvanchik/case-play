<script lang="ts">
 import { createEventDispatcher, tick } from 'svelte';
 import type { PracticeFilterOption } from '$lib/practice-filter-options';
 export let id: string;
 export let label: string;
 export let options: PracticeFilterOption[] = [];
 export let value: string | number = '';
 export let values: string[] = ['*'];
 export let multiple = false;
 export let placeholder = 'All Penalties';
 export let emptyLabel = 'No Penalties';
 const dispatch = createEventDispatcher<{ change: string | number; selection: string[] }>();
 let root: HTMLDivElement;
 let trigger: HTMLButtonElement;
 let opened = false;
 let menuWidthLimit = 420;
 function measureMenu() { if (trigger) menuWidthLimit = Math.max(80, Math.min(420, window.innerWidth - trigger.getBoundingClientRect().left - 8)); }
 let active = -1;
 let search = '';
 let lastTyped = 0;
 $: enabledValues = options.filter(o => o.value !== '*' && !o.disabled).map(o => String(o.value));
 $: allSelected = values.includes('*') || enabledValues.length > 0 && enabledValues.every(v => values.includes(v));
 $: caption = multiple ? allSelected ? placeholder : values.length ? values.length === 1 && placeholder !== 'All Penalties' ? options.find(o => String(o.value) === values[0])?.label ?? '' : `${values.length} Selected` : emptyLabel : options.find(o => o.value === value)?.label ?? '';
 const selected = (option: PracticeFilterOption, chosen: string[], current: string | number) => multiple ? !option.disabled && (option.value === '*' ? allSelected : chosen.includes('*') || chosen.includes(String(option.value))) : option.value === current;
 function close(restore = false) { opened = false; if (restore) trigger?.focus(); }
 async function focusOption(index: number) { active = index; await tick(); root?.querySelector(`[id="${id}-option-${index}"]`)?.scrollIntoView({ block: 'nearest' }); }
 function open(last = false) {
  measureMenu();
  opened = true;
  const chosen = options.findIndex(o => !o.disabled && selected(o, values, value));
  void focusOption(chosen >= 0 ? chosen : last ? options.findLastIndex(o => !o.disabled) : options.findIndex(o => !o.disabled));
 }
 function move(direction: number) {
  for (let step = 1; step <= options.length; step++) {
   const index = (active + direction * step + options.length) % options.length;
   if (!options[index].disabled) { void focusOption(index); return; }
  }
 }
 function choose(index: number) {
  const option = options[index]; if (!option || option.disabled) return;
  if (multiple) {
   const chosen = values.includes('*') ? enabledValues : values;
   dispatch('selection', option.value === '*' ? allSelected ? [] : ['*'] : chosen.includes(String(option.value)) ? chosen.filter(v => v !== String(option.value)) : [...chosen, String(option.value)]);
  }
  else { dispatch('change', option.value); close(true); }
 }
 function keys(event: KeyboardEvent) {
  event.stopPropagation();
  if (event.key === 'F4') { event.preventDefault(); if (opened) close(true); else open(); return; }
  if (event.altKey && event.key === 'ArrowUp') { event.preventDefault(); close(true); return; }
  if (event.key === 'Tab') { close(); return; }
  if (event.key === 'Escape') { event.preventDefault(); close(true); return; }
  if (['ArrowDown', 'ArrowUp'].includes(event.key)) { event.preventDefault(); if (!opened) open(event.key === 'ArrowUp'); else move(event.key === 'ArrowDown' ? 1 : -1); return; }
  if (['Home', 'End'].includes(event.key)) { event.preventDefault(); measureMenu(); opened = true; void focusOption(event.key === 'Home' ? options.findIndex(o => !o.disabled) : options.findLastIndex(o => !o.disabled)); return; }
  if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); if (!opened) open(); else choose(active); return; }
  if (event.key.length === 1 && !event.ctrlKey && !event.metaKey && !event.altKey) {
   const now = Date.now(); search = now - lastTyped > 700 ? event.key : search + event.key; lastTyped = now;
   const index = options.findIndex(o => !o.disabled && o.label.toLowerCase().startsWith(search.toLowerCase()));
   if (index >= 0) { measureMenu(); opened = true; void focusOption(index); }
  }
 }
 function focusOut(event: FocusEvent) { if (opened && !root?.contains(event.relatedTarget as Node | null)) close(); }
 function outside(event: PointerEvent) { if (opened && !root?.contains(event.target as Node)) close(); }
</script>
<svelte:window on:pointerdown={outside} on:resize={measureMenu} />
<div class="filter-root" data-practice-filter style={`--filter-menu-max-width: ${menuWidthLimit}px`} bind:this={root} on:focusout={focusOut}>
 <button bind:this={trigger} type="button" class="filter-trigger" role="combobox" aria-label={label} title={caption} aria-haspopup="listbox" aria-expanded={opened} aria-controls={`${id}-list`} aria-activedescendant={opened && active >= 0 ? `${id}-option-${active}` : undefined} on:keydown={keys} on:click={() => opened ? close() : open()}><span>{caption}</span><svg viewBox="0 0 12 12" aria-hidden="true"><path d="m3 4 3 3 3-3" /></svg></button>
 {#if opened}
  <div id={`${id}-list`} class="filter-menu" role="listbox" aria-label={label} aria-multiselectable={multiple || undefined}>
   {#each options as option, index}
    <button id={`${id}-option-${index}`} type="button" role="option" tabindex="-1" aria-selected={selected(option, values, value)} aria-disabled={option.disabled || undefined} class:active={active === index} class:unavailable={option.disabled} class:all-option={multiple && option.value === '*'} on:pointermove={() => active = index} on:mousedown|preventDefault on:click={() => choose(index)} on:keydown={keys}>
     {#if multiple}<span class="checkbox" aria-hidden="true">{#if selected(option, values, value)}<svg viewBox="0 0 14 14"><path d="m2 7 3 3 7-7" /></svg>{/if}</span>{/if}
     <span class="option-name">{option.label}</span>{#if option.detail}<span class="option-detail">{option.detail}</span>{/if}
    </button>
   {/each}
  </div>
 {/if}
</div>
<style>
 .filter-root { position: relative; width: 156px; min-width: 0; flex: 0 0 156px; }
 .filter-trigger { display: flex; align-items: center; justify-content: space-between; gap: 12px; width: 100%; min-height: 26px; padding: 4px 6px; border: 1px solid #a8a29e; border-radius: 0; background: white; color: #292524; font-size: 11px; text-align: left; white-space: nowrap; cursor: pointer; }
 .filter-trigger > span { overflow: hidden; text-overflow: ellipsis; }
 .filter-trigger > svg { width: 12px; height: 12px; fill: none; stroke: currentColor; stroke-width: 1.8; flex-shrink: 0; }
 .filter-trigger:focus-visible { outline: 2px solid #15803d; outline-offset: 2px; }
 .filter-menu { position: absolute; left: 0; right: auto; top: calc(100% + 3px); z-index: 30; min-width: 100%; width: max-content; max-width: var(--filter-menu-max-width); max-height: min(420px, 60vh); overflow-y: auto; background: white; border: 1px solid #a8a29e; padding: 5px; box-shadow: 0 4px 12px #0002; }
 .filter-menu > button { width: 100%; display: flex; align-items: center; gap: 8px; padding: 6px; border: 0; border-radius: 0; color: #292524; font-size: 12px; background: white; text-align: left; cursor: pointer; }
 .filter-menu > button.active { background: #f0fdf4; }
 .filter-menu > button.unavailable { color: #a8a29e; cursor: default; }
 .all-option { border-bottom: 1px solid #e7e5e4 !important; margin-bottom: 3px; }
 .option-name { min-width: 0; overflow-wrap: anywhere; }
 .option-detail { margin-left: auto; padding-left: 12px; color: #a8a29e; font-size: 10px; white-space: normal; text-align: right; }
 .checkbox { width: 13px; height: 13px; flex: 0 0 13px; border: 1px solid #a8a29e; border-radius: 0; background: white; }
 .checkbox svg { display: block; width: 100%; height: 100%; fill: none; stroke: #15803d; stroke-width: 2.2; }
 @media (max-width: 640px) { .filter-root { width: 100%; flex: initial; } .filter-trigger { min-height: 22px; padding: 2px 4px; font-size: 9px; } .filter-menu > button { gap: 3px; padding: 6px 3px; font-size: 11px; } .option-detail { padding-left: 1px; font-size: 9px; } }
</style>
