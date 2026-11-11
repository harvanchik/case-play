<script lang="ts">
 import { onMount } from 'svelte';
 import { page } from '$app/stores';
 import type { PageData } from './$types';
 import PublicSiteNav from '$lib/components/PublicSiteNav.svelte';
 import PublicSiteFooter from '$lib/components/PublicSiteFooter.svelte';
 import { fitAnnouncement } from '$lib/referee-announcement-fit';
 import { signalArtwork } from '$lib/referee-signal-artwork';
 import { showsFoulSpot, rulesBadge, announcementSignals, announcementSections, playSpot, penaltyTitleCase, playType, availableActions, ballStatus, downLabel, foulOn, generatePlay, historyLimit, signalLabels, summarizePlay, variants, type Action, type Filters, type GeneratedPlay, type Variant } from '$lib/referee-announcement';
 import { loadProgress, parseProgress, recentKeys, saveProgress } from '$lib/referee-announcement-progress';
 export let data: PageData;
 let variant: Variant | 'Random' = 'Random';
 let action: Action | 'Any' = 'Any';
 let fouls: NonNullable<Filters['fouls']> = 'Random';
 let clock: NonNullable<Filters['clock']> = 'Random';
 let showEnforcement = true;
 let lastFilterKey = '';
 $: filterKey = JSON.stringify({ variant, action, fouls, clock });
 let plays: GeneratedPlay[] = [];
 let cursor = -1;
 let seen = new Set<string>();
 let pending = new Set<string>();
 let busy = true;
 let message = '';
 $: owner = data.practiceOwner ?? 'guest';
 $: signedIn = owner !== 'guest';
 $: current = plays[cursor] ?? null;
 $: summary = current ? summarizePlay(current) : { title: '', details: [] };
 $: spoken = current ? announcementSections(current) : [];
 $: allowedActions = availableActions(variant).filter(item => item !== 'Before snap' || !['Two', 'Three', 'Four'].includes(fouls));
 $: if (action !== 'Any' && !allowedActions.includes(action)) action = 'Any';
 $: shownSignals = current ? announcementSignals(current) : [];
 function remember(keys: Iterable<string>) { seen = new Set(recentKeys(keys)); pending = new Set([...pending].filter(key => seen.has(key))); }
 const headers = () => ({ 'content-type': 'application/json', 'x-caseplay-csrf': $page.data.accountCsrfToken ?? '' });
 async function cloudKeys() {
  const response = await fetch('/api/account/referee-progress', { cache: 'no-store' });
  if (!response.ok) throw new Error('Sync unavailable');
  return parseProgress(await response.json()).seen;
 }
 async function upload(keys: string[]) {
  for (let i = 0; i < keys.length; i += 500) {
   const response = await fetch('/api/account/referee-progress', { method: 'POST', headers: headers(), body: JSON.stringify({ seen: keys.slice(i, i + 500) }) });
   if (!response.ok) throw new Error('Sync unavailable');
  }
 }
 async function persist() {
  try { await saveProgress(seen, owner, pending); }
  catch { message = 'Recent variants could not be saved in this browser.'; }
 }
 async function createPlay() {
  const saved = await loadProgress(owner);
  pending = new Set(recentKeys([...saved.pending, ...pending]));
  remember([...saved.seen, ...pending]);
  let online = false;
  if (signedIn) {
   try {
    const remote = await cloudKeys();
    const missing = [...pending].filter(key => !remote.includes(key));
    await upload(missing); pending.clear();
    remember(missing.length ? await cloudKeys() : remote);
    online = true;
   } catch {  }
  }
  for (let attempt = 0; attempt < 5; attempt++) {
   const play = generatePlay({ variant, action, fouls, clock }, seen);
   if (!play) { message = 'No new combination found. Change a filter and try again.'; return; }
   if (online) {
    try {
     const response = await fetch('/api/account/referee-progress', { method: 'POST', headers: headers(), body: JSON.stringify({ seen: [play.key], claim: true }) });
     if (response.status === 409) { remember([...seen, play.key]); continue; }
     if (!response.ok) throw new Error('Sync unavailable');
    } catch { online = false;  }
   }
   if (signedIn && !online) pending.add(play.key);
   remember([...seen, play.key]);
   plays = [...plays.slice(0, cursor + 1), play].slice(-historyLimit); cursor = plays.length - 1; lastFilterKey = filterKey;
   message = ''; await persist(); return;
  }
  message = 'A second device just used that combination. Try Next again.';
 }
 async function next() {
  if (busy) return;
  if (cursor < plays.length - 1 && filterKey === lastFilterKey) { cursor++; message = ''; return; }
  busy = true;
  try { if (navigator.locks) await navigator.locks.request(`caseplay-referee-${owner}`, createPlay); else await createPlay(); }
  catch { message = 'Could not generate a play. Try Next again.'; }
  finally { busy = false; }
 }
 function previous() { if (!busy && cursor > 0) { cursor--; message = ''; } }
 function keyboard(event: KeyboardEvent) {
  const target = event.target as HTMLElement;
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || target.closest('input, select, textarea, a, [data-public-site-nav], [contenteditable="true"]')) return;
  if (target.closest('button') && !['ArrowLeft', 'ArrowRight', 'Backspace'].includes(event.key)) return;
  if (['ArrowRight', ' '].includes(event.key)) { event.preventDefault(); void next(); }
  if (['ArrowLeft', 'Backspace'].includes(event.key)) { event.preventDefault(); previous(); }
  if (event.key === 'Enter') { event.preventDefault(); showEnforcement = !showEnforcement; }
 }
 onMount(() => { busy = false; void next(); });
</script>

<svelte:head>
 <title>Referee Announcement | CasePlay.org</title>
 <meta name="description" content="Quickly practice NIRSA flag football announcements with randomized play components, outcomes, compatible penalties, and enforcement signals." />
</svelte:head>
<svelte:window on:keydown={keyboard} />
<main class="referee-screen">
 <PublicSiteNav />
 <div class="play-dashboard">
  <header class="dashboard-header">
   <h1 class="font-dokdo leading-none font-semibold tracking-[0.04em] whitespace-nowrap text-stone-800 uppercase select-none text-shadow-md">Referee Announcement</h1>
  </header>
  <section class="filters" aria-label="Play controls">
   <label>Rules<select aria-label="Rules variant" bind:value={variant}><option>Random</option>{#each variants as item}<option value={item}>{item}</option>{/each}</select></label>
   <label>Play<select aria-label="Play type" bind:value={action}><option value="Any">Random Play</option>{#each allowedActions as item}<option value={item}>{penaltyTitleCase(item)}</option>{/each}</select></label>
   <label>Fouls<select aria-label="Fouls on the play" bind:value={fouls}><option value="Random">Random</option><option value="One">One Foul</option><option value="Two">Two Fouls</option><option value="Three">Three Fouls</option><option value="Four">Four Fouls</option></select></label>
   <label>Clock<select aria-label="Clock mechanics" bind:value={clock}><option>Random</option><option>Run Clock</option><option>2-Minute Mechanics</option></select></label>
   <button class="enforcement-toggle" aria-label={showEnforcement ? 'Hide enforcement' : 'Show enforcement'} title={showEnforcement ? 'Hide enforcement' : 'Show enforcement'} aria-pressed={showEnforcement} on:click={() => showEnforcement = !showEnforcement}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>{#if !showEnforcement}<path d="m3 3 18 18"/>{/if}</svg></button>
  </section>
  {#if current}
   <dl class="scoreboard" aria-label="Game situation">
    <div><dt>{current.game.period.includes('half') ? 'Half' : current.game.period === 'Overtime' ? 'Period' : 'Quarter'}</dt><dd class="period-value">{current.game.period === 'Overtime' ? 'OT' : current.game.period.replace(' half', '')}</dd></div>
    <div><dt>Clock</dt><dd class="clock-value">{current.game.clock}</dd></div>
    <div><dt>Down</dt><dd class="down-value">{downLabel(current.game)}</dd></div>
    <div><dt>Ball on</dt><dd>{playSpot(current, current.game.start)}</dd></div>
    <div class="zone-cell"><dt>{current.game.coStatus ? 'Co-Rec' : 'Line to gain'}</dt><dd class:co-open={current.game.coStatus === 'Open'} class:co-closed={current.game.coStatus === 'Closed'}>{current.game.coStatus ?? (current.game.target === current.game.length ? 'Goal' : playSpot(current, current.game.target))}</dd></div>
   </dl>
   <section class="result-facts" aria-label="Play result"><span class="rules-badge" class:co-rec={current.game.variant === 'Co-Rec'} class:unified={current.game.variant === 'Unified'} class:mens={current.game.variant === 'Traditional' && current.game.division === "Men's"} class:womens={current.game.variant === 'Traditional' && current.game.division === "Women's"}>{rulesBadge(current.game)}</span><strong>{playType(current)}</strong><span>{summary.title}</span>{#each summary.details as detail}<small>{detail}</small>{/each}</section>
   <section class="foul-board" style={`--foul-count: ${current.fouls.length}`} aria-label="Play fouls" data-play-key={current.key} aria-live="polite">
    {#each current.fouls as foul, index}
     <article class="foul-row" title={`Rule ${foul.rule}`} aria-label={`Foul ${index + 1}`}>
      <img class="penalty-bullet" src="/images/penalty-flag.webp" alt="" />
      <div class="foul-description"><h3>{foul.name}</h3><span class:dead={foul.timing === 'Dead ball'} class="timing-tag">{foul.timing === 'Live ball' ? 'Live' : 'Dead'}</span></div>
      <dl class="foul-facts">
       <div><dt>Foul on</dt><dd>{foulOn(foul, current.action)}</dd></div>
       <div><dt>When</dt><dd>{foul.phase === 'During down' ? 'During the Down' : foul.phase === 'After play' ? 'After Play' : foul.phase === 'Before snap' ? 'Before Snap' : ballStatus(foul)}</dd></div>
       <div><dt>Spot of Foul</dt><dd>{showsFoulSpot(foul) ? playSpot(current, foul.spot) : '—'}</dd></div>
       <div><dt>Yardage</dt><dd>{#if showEnforcement}{foul.yards} Yards{:else}{#if !foul.disqualified}—{/if}{/if}{#if foul.disqualified}{showEnforcement ? ' + ' : ''}<span class="disqualified" aria-label="Disqualification">DQ</span>{/if}</dd></div>
       <div><dt>Offending Team</dt><dd class:accepted={foul.status === 'Accepted'} class:declined={foul.status === 'Declined'} class:offset={foul.status === 'Offset'}>{foul.status}</dd></div>
       <div><dt>Calling Official</dt><dd>{foul.callingOfficial}</dd></div>
      </dl>
     </article>
    {/each}
   </section>
   <div class="announcement-area"><section class="outcome-panel" aria-label="Play outcome">
    <section class="enforcement-strip" aria-label="Enforcement result">
     <h2>Announcement</h2>
     {#if showEnforcement}<div class:long={spoken.map(section => section.text).join(' ').length > 500 || spoken.length > 8} class="spoken-announcement" use:fitAnnouncement>{#if message}<p>{message}</p>{:else}{#each spoken as section}<div class="announcement-line"><span class="section-badge" data-section={section.label}>{section.label}</span><p>{section.text}</p></div>{/each}{/if}</div>
     {:else}<p>Make Your Announcement · Enter to Reveal</p>{/if}
    </section>
   </section>
   <section class:unrevealed={!showEnforcement} class="signal-strip" style={`--signal-count: ${Math.max(1, Math.min(5, shownSignals.length))}; --desktop-signal-rows: ${Math.max(1, Math.ceil(shownSignals.length / 5))}; --signal-rows: ${Math.max(1, Math.ceil(shownSignals.length / 2))}`} aria-label="Referee signals">
    {#if shownSignals.length}
     {#each shownSignals as signal, index}{@const art = signalArtwork(signal)}<figure title={showEnforcement ? signalLabels[signal] : undefined} data-signal={signal}><svg class="signal-image" viewBox={art.viewBox} role="img" aria-hidden={!showEnforcement} aria-label={signalLabels[signal]}><defs><clipPath id={`signal-crop-${index}`}><rect x={art.x} y={art.y} width={art.panelWidth} height={art.panelHeight} /></clipPath></defs><image clip-path={`url(#signal-crop-${index})`} href={`/referee-signals/sheet-${art.sheet}.png`} width={art.width} height={art.height} /></svg></figure>{/each}
    {:else}<span class="signal-placeholder">{showEnforcement ? 'Read the result. Make the announcement.' : 'Enforcement hidden · Enter to reveal'}</span>{/if}
   </section>
   </div>
  {:else}<section class="loading-play" aria-live="polite">{message || 'Generating play…'}</section>{/if}
  <div class="play-navigation">
   <button class="previous-play" on:click={previous} disabled={busy || cursor <= 0} aria-label="Previous play"><span>← Previous</span><small>Left / Backspace</small></button>
   <button class="next-play" on:click={next} disabled={busy} aria-label="Next play"><span>{busy ? 'Generating…' : 'Next Play →'}</span><small>Right / Space</small></button>
  </div>
 </div>
 <PublicSiteFooter />
</main>
<style>
 @layer components { :global(main.referee-screen:has(.play-dashboard)) { overflow-y: hidden !important; } }
 .referee-screen { height: 100dvh; margin-top: 0; padding-top: var(--public-site-nav-height); box-sizing: border-box; background: linear-gradient(rgb(245 245 244 / 97%), rgb(245 245 244 / 97%)), url('/svg/graph.svg') center / 100px; color: #292524; }
 .play-dashboard { --announcement-height: 230px; --signals-height: 44px; flex: 1 1 0 !important; min-height: 0; width: min(100%, 1440px); margin: 0 auto; padding: 8px 18px 4px; display: grid; grid-template-rows: auto auto auto 48px minmax(0, 1fr) var(--announcement-height) var(--signals-height); gap: 7px; }
 .dashboard-header { display: flex; justify-content: center; align-items: center; }
 h1 { font-size: clamp(27px, 3.5vw, 45px); margin: 0; }
 .filters { display: flex; align-items: center; justify-content: flex-start; gap: 12px; }
 .filters label { display: flex; align-items: center; gap: 5px; font-size: 10px; color: #78716c; }
 select { border: 1px solid #a8a29e; background: #fff; color: #292524; padding: 4px 20px 4px 6px; border-radius: 0; font-size: 11px; max-width: 100%; }
 .enforcement-toggle { display: flex; align-items: center; justify-content: center; width: 28px; height: 27px; border: 1px solid #a8a29e; background: white; flex-shrink: 0; }
 .enforcement-toggle svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; }

 .scoreboard { display: grid; grid-template-columns: .8fr .9fr 1.5fr 1fr 1fr; border: 1px solid #d6d3d1; background: rgb(255 255 255 / 80%); }
 .scoreboard > div { text-align: center; padding: 5px 4px; min-width: 0; }
 .scoreboard > div + div { border-left: 1px solid #e7e5e4; }
 dt { color: #78716c; font-size: 8px; font-weight: 650; text-transform: uppercase; letter-spacing: .025em; }
 .scoreboard dd { font-size: clamp(19px, 2.2vw, 30px); font-weight: 750; line-height: 1.1; font-variant-numeric: tabular-nums; }
 .period-value { color: #d4a000; }
 .co-open { color: #059669; } .co-closed { color: #e11d48; } .down-value { color: #c2410c; }
 .result-facts { display: flex; align-items: center; flex-wrap: wrap; align-content: center; gap: 2px 12px; padding: 5px 10px; border: 1px solid #d6d3d1; background: white; min-height: 0; }
 .result-facts > strong { font-size: 12px; text-transform: uppercase; color: #57534e; }
 .result-facts > span { color: #047857; font-size: 20px; font-weight: 750; line-height: 1.1; } .result-facts small { font-size: 11px; color: #57534e; }
 .result-facts > .rules-badge { margin-left: 0; padding: 4px 8px; border: 1px solid transparent; font-size: 11px; line-height: 1; white-space: nowrap; }
 .rules-badge.co-rec { background: #dcfce7; color: #166534; border-color: #86efac; }
 .rules-badge.unified { background: #f3e8ff; color: #7e22ce; border-color: #d8b4fe; }
 .rules-badge.mens { background: #e0f2fe; color: #0369a1; border-color: #7dd3fc; }
 .rules-badge.womens { background: #fef9c3; color: #854d0e; border-color: #fde047; }
 .foul-board { display: grid; grid-template-rows: repeat(4, minmax(0, 1fr)); gap: 6px; min-height: 0; }
 .foul-row { border: 1px solid #d6d3d1; background: rgb(255 255 255 / 85%); display: grid; grid-template-columns: 38px minmax(180px, 1fr) minmax(0, 2.5fr); align-items: center; gap: 8px; padding: 5px 9px; min-height: 0; min-width: 0; }
 .penalty-bullet { width: 35px; height: 40px; object-fit: contain; }
 .foul-description { display: flex; flex-wrap: wrap; align-items: center; gap: 3px 6px; }
 .foul-description h3 { font-size: 17px; font-weight: 750; line-height: 1.08; }
 .timing-tag { display: inline-block; font-size: 7px; font-weight: 750; text-transform: uppercase; color: #57534e; background: #f5f5f4; border: 1px solid #d6d3d1; padding: 2px 4px; white-space: nowrap; }
 .timing-tag.dead { color: #b91c1c; background: #fef2f2; border-color: #fecaca; }
 .disqualified { font-size: inherit; color: #b91c1c; }
 .foul-facts { display: grid; grid-template-columns: .95fr 1.1fr .85fr .9fr 1fr 1fr; gap: 7px; min-width: 0; }
 .foul-facts > div { min-width: 0; }
 .foul-facts dd { font-size: 14px; font-weight: 700; line-height: 1.15; margin-top: 3px; }
 .foul-facts .accepted { color: #047857; } .foul-facts .declined { color: #dc2626; } .foul-facts .offset { color: #a16207; }
 .announcement-area { height: var(--announcement-height); display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 9px; min-height: 0; }
 .outcome-panel { min-height: 0; border: 1px solid #d6d3d1; border-left: 3px solid #eab308; background: rgb(250 204 21 / 10%); min-width: 0; }
 .enforcement-strip { padding: 7px 10px; }
 .enforcement-strip h2 { font-size: 9px; color: #78716c; text-transform: uppercase; font-weight: 750; margin-bottom: 4px; }
 .announcement-line { display: grid; grid-template-columns: 98px minmax(0, 1fr); gap: 6px; align-items: baseline; }
 .announcement-line + .announcement-line { margin-top: 3px; }
 .section-badge { font-size: inherit; font-weight: 750; color: #78716c; text-transform: uppercase; border: 1px solid #d6d3d1; background: rgb(255 255 255 / 70%); padding: 2px 3px; line-height: 1; text-align: center; }
 .section-badge[data-section="Result"] { background: #dcfce7; color: #166534; border-color: #86efac; }
 .section-badge[data-section="Preamble"] { background: #f3e8ff; color: #7e22ce; border-color: #d8b4fe; }
 .section-badge[data-section="Foul"], .section-badge[data-section="Foul 1"] { background: #eff6ff; color: #1e40af; border-color: #bfdbfe; }
 .section-badge[data-section="Foul 2"] { background: #dbeafe; color: #1e40af; border-color: #93c5fd; }
 .section-badge[data-section="Foul 3"] { background: #bfdbfe; color: #1e3a8a; border-color: #60a5fa; }
 .section-badge[data-section="Foul 4"] { background: #93c5fd; color: #1e3a8a; border-color: #3b82f6; }
 .section-badge[data-section="When"] { background: #f1f5f9; color: #475569; border-color: #cbd5e1; }
 .section-badge[data-section="Outcome"] { background: #ccfbf1; color: #115e59; border-color: #5eead4; }
 .section-badge[data-section="Down"] { background: #fef3c7; color: #92400e; border-color: #fcd34d; }
 .section-badge[data-section="Clock"] { background: #ffe4e6; color: #9f1239; border-color: #fda4af; }
 .spoken-announcement { font-size: 14.3px; font-weight: 600; line-height: 1.35; }

 .play-navigation { display: grid; grid-template-columns: 1fr 1fr; align-items: center; gap: 12px; min-height: 0; }
 .play-navigation button { border: 1px solid #a8a29e; padding: 7px 14px; display: flex; flex-direction: column; font-weight: 750; font-size: 17px; min-width: 130px; width: fit-content; }
 .previous-play { background: white; } .previous-play:disabled { opacity: .35; }
 .next-play { background: #facc15; border: 2px solid #292524 !important; justify-self: end; box-shadow: 2px 2px 0 #292524; }
 .next-play:hover { background: #fde047; } .next-play:disabled { opacity: .65; }
 .play-navigation small { font-size: 9px; font-weight: 500; color: #78716c; }
 .signal-strip { min-height: 0; grid-template-rows: repeat(var(--desktop-signal-rows), minmax(0, 1fr)); height: 100%; display: flex; align-items: center; justify-content: center; gap: 5px; min-width: 0; }
 .signal-strip { display: grid; grid-template-columns: repeat(var(--signal-count), minmax(0, 1fr)); width: min(38vw, 520px); max-width: 520px; }
 .signal-strip figure { min-height: 0; margin: 0; display: flex; align-items: center; gap: 3px; flex-direction: column; height: 100%; }
 .signal-strip figure:only-child { grid-column: 1 / -1; }
 .signal-strip.unrevealed figure { filter: blur(7px); opacity: .45; pointer-events: none; user-select: none; }
 .signal-image { height: calc(var(--announcement-height) / var(--desktop-signal-rows) - 5px); width: 100%; min-height: 0; overflow: hidden; background: transparent; border: 1px solid #d6d3d1; }

 .signal-placeholder { color: #78716c; font-size: 11px; text-align: center; }
 .loading-play { grid-row: 3 / 7; align-self: center; justify-self: center; }
 :global(.referee-screen > [data-public-site-footer]) { padding: 4px 8px; }
 :global(.referee-screen > [data-public-site-footer] > div) { font-size: 10px; gap: 2px 12px; margin-top: 0; }
 @media (min-width: 641px) and (max-height: 800px) { .play-dashboard { gap: 5px; padding-top: 6px; grid-template-rows: auto auto auto 40px minmax(0, 1fr) var(--announcement-height) var(--signals-height); } h1 { font-size: 38px; } .scoreboard dd { font-size: 26px; } .spoken-announcement { line-height: 1.15; } }
 @media (max-width: 1100px) { .foul-row { grid-template-columns: 25px minmax(145px, .8fr) minmax(0, 2.5fr); padding: 4px 6px; gap: 6px; } .penalty-bullet { width: 24px; height: 28px; } .foul-description h3 { font-size: 14px; } .foul-facts { gap: 5px; } .foul-facts dd { font-size: 12px; } .foul-facts dt { font-size: 8px; } .filters { gap: 8px; } }
 @media (max-width: 640px) {
  .play-dashboard { --announcement-height: 240px; --signals-height: 32px; padding: 3px 8px 3px; gap: 3px; grid-template-rows: auto auto auto 44px minmax(0, 1fr) var(--announcement-height) var(--signals-height); }
  h1 { font-size: 22px; }
  .filters { display: grid; grid-template-columns: 1fr 1fr 25px; gap: 3px 5px; } .filters label { display: grid; grid-template-columns: 27px minmax(0, 1fr); gap: 3px; }
  select { font-size: 9px; padding: 2px 12px 2px 3px; width: 100%; } .enforcement-toggle { width: 25px; height: 23px; grid-column: 3; grid-row: 2; }
 .filters label:nth-child(3) { grid-row: 2; grid-column: 1; } .filters label:nth-child(4) { grid-row: 2; grid-column: 2; }
 .result-facts > .rules-badge { font-size: 8px; padding: 3px 4px; }
  .scoreboard { grid-template-columns: .7fr .8fr 1.65fr .9fr; } .zone-cell { display: none; } .scoreboard dd { font-size: 16px; } dt { font-size: 7px; }
  .result-facts { padding: 4px 6px; gap: 1px 7px; } .result-facts > strong { font-size: 9px; } .result-facts > span { font-size: 13px; } .result-facts small { font-size: 8px; }
  .foul-board { gap: 4px; }
  .foul-row { grid-template-columns: 18px minmax(0, 1fr); grid-template-rows: auto auto; gap: 2px 4px; padding: 2px 4px; }
  .penalty-bullet { grid-column: 1; grid-row: 1 / 3; width: 18px; height: 25px; }
  .foul-description { gap: 2px 4px; } .foul-description h3 { font-size: 10px; } .timing-tag { font-size: 5px; padding: 1px 2px; } .disqualified { font-size: inherit; }
  .foul-facts { grid-column: 2; grid-template-columns: .9fr 1.45fr .75fr .75fr .9fr 1fr; gap: 3px; } .foul-facts dt { font-size: 5.5px; letter-spacing: 0; } .foul-facts dd { font-size: 8px; line-height: 1.1; margin-top: 1px; }
  .enforcement-strip { padding: 4px 6px; } .enforcement-strip h2 { font-size: 7px; margin-bottom: 2px; } .announcement-line { grid-template-columns: 68px minmax(0, 1fr); gap: 4px; } .section-badge { font-size: inherit; padding: 1px 2px; } .announcement-line + .announcement-line { margin-top: 2px; } .spoken-announcement { font-size: 9.9px; line-height: 1.25; }
  .spoken-announcement.long { font-size: 8.8px; }
  .play-navigation { gap: 4px; grid-template-columns: 1fr 1fr; } .play-navigation button { font-size: 11px; min-width: 0; padding: 6px; white-space: nowrap; } .play-navigation small { display: none; }
  .announcement-area { grid-template-columns: minmax(0, 1fr) 72px; gap: 4px; }
  .signal-strip { width: 72px; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: repeat(var(--signal-rows), minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); gap: 2px; } .signal-image { height: calc(var(--announcement-height) / var(--signal-rows) - 3px); width: 100%; min-height: 0; } .signal-placeholder { font-size: 8px; }
  :global(.referee-screen > [data-public-site-footer]) { padding: 2px 8px; }
  :global(.referee-screen > [data-public-site-footer] > div) { font-size: 9px; gap: 2px 8px; }
 }
 @media (max-height: 500px) and (min-width: 641px) {
  .play-dashboard { --announcement-height: 114px; --signals-height: 23px; padding: 2px 8px; gap: 2px; grid-template-rows: auto auto auto 22px minmax(0, 1fr) var(--announcement-height) var(--signals-height); }
  h1 { font-size: 19px; } select { padding: 1px 16px 1px 4px; font-size: 8px; } .filters label, .enforcement-toggle { font-size: 8px; }
  .enforcement-toggle { width: 22px; height: 19px; } .enforcement-toggle svg { width: 15px; height: 15px; }
  .scoreboard > div { padding: 2px; } .scoreboard dd { font-size: 15px; } dt { font-size: 6px; }
  .result-facts { padding: 2px 5px; gap: 2px 6px; } .result-facts > strong { font-size: 8px; } .result-facts > span { font-size: 12px; } .result-facts small { font-size: 7px; }
  .foul-board { gap: 1px; } .foul-row { padding-top: 0; padding-bottom: 0; grid-template-columns: 19px minmax(145px, .85fr) minmax(0, 2.6fr); padding: 0 4px; gap: 4px; } .penalty-bullet { width: 18px; height: 21px; }
  .foul-description h3 { font-size: 9px; } .timing-tag { font-size: 5px; padding: 0 2px; } .disqualified { font-size: inherit; } .foul-facts dt { font-size: 5px; line-height: 1; } .foul-facts dd { font-size: 8px; line-height: 1.05; margin-top: 1px; }
  .enforcement-strip { padding: 2px 5px; } .enforcement-strip h2 { line-height: 1; font-size: 6px; margin-bottom: 1px; } .announcement-line { grid-template-columns: 64px minmax(0, 1fr); gap: 4px; } .section-badge { font-size: inherit; padding: 0 2px; } .announcement-line + .announcement-line { margin-top: 1px; } .spoken-announcement { font-size: 8.8px; line-height: 1.1; }
  .spoken-announcement:has(.announcement-line:nth-child(n+8)) { column-count: 2; column-gap: 8px; }
  .announcement-line { break-inside: avoid; }
  .announcement-line:has([data-section="When"]) { break-after: avoid-column; }
  .announcement-area { grid-template-columns: minmax(0, 1fr) auto; }
  .signal-strip { width: min(29vw, 270px); }
  .play-navigation button { font-size: 10px; padding: 3px 8px; } .play-navigation small { display: none; } .signal-image { height: calc(var(--announcement-height) / var(--desktop-signal-rows) - 3px); width: 100%; } .signal-placeholder { font-size: 8px; }
  :global(.referee-screen > [data-public-site-footer]) { padding: 2px 8px; } :global(.referee-screen > [data-public-site-footer] > div) { font-size: 8px; }
 }
</style>
