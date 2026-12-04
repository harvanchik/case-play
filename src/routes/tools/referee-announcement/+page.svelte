<script lang="ts">
 import { multiPracticeDefaults, updateMultiPracticeFilters, practiceCombinations, generatorFilters, multiPenaltyAvailable, selectedRules, type MultiPracticeFilters } from '$lib/referee-multi-filters';
 import PracticeFilterDropdown from '$lib/components/PracticeFilterDropdown.svelte';
 import type { PracticeFilterOption } from '$lib/practice-filter-options';
 import { onMount } from 'svelte';
 import { page } from '$app/stores';
 import type { PageData } from './$types';
 import PublicSiteNav from '$lib/components/PublicSiteNav.svelte';
 import PublicSiteFooter from '$lib/components/PublicSiteFooter.svelte';
 import { fitAnnouncement } from '$lib/referee-announcement-fit';
 import { signalArtwork } from '$lib/referee-signal-artwork';
 import { foulSpot, penaltyGroups, penaltyAvailable, showsFoulSpot, rulesBadge, announcementSignals, announcementSections, playSpot, penaltyTitleCase, availableActions, ballStatus, downLabel, foulOn, generatePlay, historyLimit, signalLabels, summarizePlay, type Action, type Filters, type GeneratedPlay } from '$lib/referee-announcement';
 import { loadProgress, parseProgress, recentKeys, saveProgress } from '$lib/referee-announcement-progress';
 export let data: PageData;
 let variants = ['*'];
 let actions = ['*'];
 let foulCounts = ['*'];
 let clock: NonNullable<Filters['clock']> = 'Random';
 let downs = ['*'];
 let periods = ['*'];
 let penalties: string[] = ['*'];
 const penaltyCatalog = penaltyGroups();
 const state = (): MultiPracticeFilters => ({ variants, actions, foulCounts, clock, downs, periods, penalties });
 function applyFilters(filters: MultiPracticeFilters) { ({ variants, actions, foulCounts, clock, downs, periods, penalties } = filters); }
 function resetFilters() { applyFilters(structuredClone(multiPracticeDefaults)); message = ''; }
 function changeFilter<K extends keyof MultiPracticeFilters>(key: K, value: MultiPracticeFilters[K]) { applyFilters(updateMultiPracticeFilters(state(), key, value)); message = ''; }
 const rulesOptions: PracticeFilterOption[] = [{ value: '*', label: 'Random' }, ...['Traditional', "Men's/Women's", 'Co-Rec', 'Unified'].map(value => ({ value, label: value }))];
 const foulOptions: PracticeFilterOption[] = [{ value: '*', label: 'Random' }, ...['One', 'Two', 'Three', 'Four'].map(value => ({ value, label: value + (value === 'One' ? ' Foul' : ' Fouls') }))];
 const clockOptions: PracticeFilterOption[] = ['Random', 'Run Clock', '2-Minute Mechanics'].map(value => ({ value, label: value }));
 $: downOptions = [{ value: '*', label: 'Random Down' }, ...[1, 2, 3, 4].map(value => ({ value: String(value), label: ['', '1st', '2nd', '3rd', '4th'][value] + ' Down' })), { value: 'Try', label: 'Try' }, { value: 'Onside conversion', label: 'Onside Conversion', disabled: selectedRules(variants).length > 0 && selectedRules(variants).every(v => v === 'Unified') }];
 $: playOptions = [{ value: '*', label: 'Random Play' }, ...availableActions('Random').filter(item => !['Try', 'Onside conversion'].includes(item)).map(value => ({ value, label: value === 'Before snap' ? 'Pre-Snap' : value === 'Simultaneous w/ Snap' ? value : penaltyTitleCase(value), disabled: !selectedRules(variants).some(v => availableActions(v).includes(value)) }))];
 $: penaltyOptions = [{ value: '*', label: 'All Penalties' }, ...penaltyCatalog.map(g => ({ value: g.id, label: g.label, detail: g.rules, disabled: !multiPenaltyAvailable(g.id, variants) }))];
 $: periodOptions = [{ value: '*', label: 'Random Period' }, ...['1st', '2nd', '3rd', '4th'].map(value => ({ value, label: `${value} Quarter` })), { value: 'Overtime', label: 'Overtime', disabled: selectedRules(variants).length > 0 && selectedRules(variants).every(v => v === 'Unified') }];
 let showEnforcement = true;
 let lastFilterKey = '';
 $: filterKey = JSON.stringify({ variants, actions, foulCounts, clock, downs, periods, penalties });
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
  if (!penalties.length) { message = 'Select at least one penalty to generate a play.'; return; }
  if (!variants.length || !actions.length || !foulCounts.length || !downs.length || !periods.length) { message = 'Select at least one option in Rules, Play, Fouls, Down and Period to generate a play.'; return; }
  const combinations = practiceCombinations(state());
  for (let i = combinations.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [combinations[i], combinations[j]] = [combinations[j], combinations[i]]; }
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
   let play: GeneratedPlay | null = null;
   for (const filters of combinations) { play = generatePlay(generatorFilters(filters), seen); if (play) break; }
   if (!play) { message = 'No legal new play matches these filters. Change the penalty, down, play type, or foul count and try again.'; return; }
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
  if (event.key === 'Escape') return;
  const target = event.target as HTMLElement;
  if (event.ctrlKey || event.metaKey || event.altKey || event.repeat || target.closest('input, select, textarea, summary, [data-practice-filter], a, [data-public-site-nav], [contenteditable="true"]')) return;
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
   <div class="filter-control"><span>Rules</span><PracticeFilterDropdown id="rules-filter" label="Rules variant" options={rulesOptions} multiple placeholder="Random" emptyLabel="No Rules" values={variants} on:selection={event => changeFilter('variants', event.detail)} /></div>
   <div class="filter-control"><span>Play</span><PracticeFilterDropdown id="play-filter" label="Play type" options={playOptions} multiple placeholder="Random Play" emptyLabel="No Plays" values={actions} on:selection={event => changeFilter('actions', event.detail)} /></div>
   <div class="filter-control"><span>Fouls</span><PracticeFilterDropdown id="fouls-filter" label="Fouls on the play" options={foulOptions} multiple placeholder="Random" emptyLabel="No Foul Counts" values={foulCounts} on:selection={event => changeFilter('foulCounts', event.detail)} /></div>
   <div class="filter-control"><span>Clock</span><PracticeFilterDropdown id="clock-filter" label="Clock mechanics" options={clockOptions} value={clock} on:change={event => changeFilter('clock', event.detail as NonNullable<Filters['clock']>)} /></div>
   <div class="filter-control"><span>Down</span><PracticeFilterDropdown id="down-filter" label="Down filter" options={downOptions} multiple placeholder="Random Down" emptyLabel="No Downs" values={downs} on:selection={event => changeFilter('downs', event.detail)} /></div>
   <div class="filter-control"><span>Period</span><PracticeFilterDropdown id="period-filter" label="Period filter" options={periodOptions} multiple placeholder="Random Period" emptyLabel="No Periods" values={periods} on:selection={event => changeFilter('periods', event.detail)} /></div>
   <div class="filter-control"><span>Penalty</span><PracticeFilterDropdown id="penalty-filter" label="Penalty filter" options={penaltyOptions} multiple values={penalties} on:selection={event => changeFilter('penalties', event.detail)} /></div>
   <div class="filter-actions"><button class="enforcement-toggle" aria-label="Reset filters" title="Reset filters" on:click={resetFilters}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M3 11a9 9 0 1 1 2.5 7M3 4v7h7" /></svg></button>
   <button class="enforcement-toggle" aria-label={showEnforcement ? 'Hide enforcement' : 'Show enforcement'} title={showEnforcement ? 'Hide enforcement' : 'Show enforcement'} aria-pressed={showEnforcement} on:click={() => showEnforcement = !showEnforcement}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z"/><circle cx="12" cy="12" r="3"/>{#if !showEnforcement}<path d="m3 3 18 18"/>{/if}</svg></button></div>
   {#if message}<span class="filter-message" role="status">{message}</span>{/if}
  </section>
  {#if current}
   <dl class="scoreboard" aria-label="Game situation">
    <div><dt>{current.game.period.includes('half') ? 'Half' : current.game.period === 'Overtime' ? 'Period' : 'Quarter'}</dt><dd class="period-value" class:overtime={current.game.period === 'Overtime'}>{current.game.period === 'Overtime' ? 'Overtime' : current.game.period.replace(' half', '')}</dd></div>
    <div><dt>Clock</dt><dd class="clock-value">{current.game.clock}</dd></div>
    <div><dt>Down</dt><dd class="down-value">{downLabel(current.game, current.action)}</dd></div>
    <div><dt>Ball on</dt><dd>{playSpot(current, current.game.start)}</dd></div>
    <div class="zone-cell"><dt>{current.game.coStatus ? 'Co-Rec' : 'Line to gain'}</dt><dd class:co-open={current.game.coStatus === 'Open'} class:co-closed={current.game.coStatus === 'Closed'}>{current.game.coStatus ?? (current.game.target === current.game.length ? 'Goal' : playSpot(current, current.game.target))}</dd></div>
   </dl>
   <section class="result-facts" aria-label="Play result"><span class="rules-badge" class:co-rec={current.game.variant === 'Co-Rec'} class:unified={current.game.variant === 'Unified'} class:mens={current.game.variant === 'Traditional' && current.game.division === "Men's"} class:womens={current.game.variant === 'Traditional' && current.game.division === "Women's"}>{rulesBadge(current.game)}</span><span>{summary.title}</span>{#if current.result.passerGender}<div class="pass-genders" aria-label="Pass participants"><span class="participant"><small>Passer</small><b class:woman={current.result.passerGender === 'Woman'}>{current.result.passerGender}</b></span><span class="pass-arrow" aria-hidden="true">→</span>{#if current.result.receiverGender}<span class="participant"><small>{current.result.complete || ['backward', 'illegal-backward'].includes(current.result.id) ? 'Receiver' : 'Intended receiver'}</small><b class:woman={current.result.receiverGender === 'Woman'}>{current.result.receiverGender}</b></span>{:else}<span class="participant"><small>No intended receiver</small></span>{/if}</div>{/if}{#each summary.details as detail}<small>{detail}</small>{/each}</section>
   <section class="foul-board" style={`--foul-count: ${current.fouls.length}`} aria-label="Play fouls" data-play-key={current.key} aria-live="polite">
    {#each current.fouls as foul, index}
     <article class="foul-row" title={`Rule ${foul.rule}`} aria-label={`Foul ${index + 1}`}>
      <img class="penalty-bullet" src="/images/penalty-flag.webp" alt="" />
      <div class="foul-description"><h3>{foul.name}</h3><span class:dead={foul.timing === 'Dead ball'} class="timing-tag">{foul.timing === 'Live ball' ? 'Live' : 'Dead'}</span></div>
      <dl class="foul-facts">
       <div><dt>Foul on</dt><dd class:team-offense={foul.team === 'A'} class:team-defense={foul.team === 'B'}>{foulOn(foul, current.action)}</dd></div>
       <div><dt>When</dt><dd>{foul.phase === 'During down' ? 'During the Down' : foul.phase === 'After play' ? 'After Play' : foul.phase === 'Before snap' ? 'Pre-Snap' : ballStatus(foul)}</dd></div>
       <div><dt>Spot of Foul</dt><dd>{showsFoulSpot(foul) ? foulSpot(current, foul) : '—'}</dd></div>
       <div><dt>Yardage</dt><dd>{#if showEnforcement}{foul.yards} Yards{#if foul.disqualified} + <span class="disqualified" aria-label="Disqualification">DQ</span>{/if}{:else}—{/if}</dd></div>
       <div><dt>Accept / Decline</dt><dd class:accepted={foul.status === 'Accepted'} class:declined={foul.status === 'Declined'} class:offset={showEnforcement && foul.status === 'Offset'}>{!showEnforcement && foul.status === 'Offset' ? '—' : foul.status}</dd></div>
       <div><dt>Calling Official</dt><dd>{foul.callingOfficial}</dd></div>
      </dl>
     </article>
    {/each}
   </section>
   <div class="announcement-area"><section class="outcome-panel" aria-label="Play outcome">
    <section class="enforcement-strip" aria-label="Enforcement result">
     <h2>Announcement</h2>
     {#if showEnforcement}<div class:long={spoken.map(section => section.text).join(' ').length > 500 || spoken.length > 8} class="spoken-announcement" use:fitAnnouncement>{#each spoken as section}<div class="announcement-line"><span class="section-badge" data-section={section.label}>{section.label}</span><p>{section.text}</p></div>{/each}</div>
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
 .referee-screen { height: 100dvh; margin-top: 0; padding-top: var(--public-site-nav-height); box-sizing: border-box; background: linear-gradient(rgb(245 245 244 / 97%), rgb(245 245 244 / 97%)), url('/svg/graph.svg') center / 100px; color: #292524; }
 .play-dashboard { --fact-size: 18px; --label-size: 11px; --announcement-height: 230px; --signals-height: 44px; flex: 0 0 auto !important; height: calc(100dvh - var(--public-site-nav-height)); min-height: 0; width: min(100%, 1440px); margin: 0 auto; padding: 8px 16px 4px; display: grid; grid-template-rows: auto auto auto 48px minmax(0, 1fr) var(--announcement-height) auto; gap: 7px; }
 .dashboard-header { width: min(100%, max(0px, calc((100dvh - 7.25rem) * 2.1))); container-type: inline-size; margin: 0 auto; padding-bottom: 8px; text-align: center; }
 h1 { font-size: clamp(1.25rem, 6cqw, 4.25rem); margin: 0; padding: 0; }
 .filters { position: relative; display: grid; grid-template-columns: repeat(7, minmax(0, 1fr)) auto; align-items: end; gap: 8px; }
 .filter-control { min-width: 0; display: grid; gap: 3px; font-size: 10px; color: #78716c; }
 .filters :global(.filter-root) { width: 100%; min-width: 0; flex: initial; }
 .filter-control > span { white-space: nowrap; }
 .filter-message { color: #b45309; font-size: 12px; flex-basis: 100%; grid-column: 1 / -1; }
 .filter-actions { display: flex; gap: 6px; align-items: center; }
 .enforcement-toggle { display: flex; align-items: center; justify-content: center; width: 28px; height: 27px; border: 1px solid #a8a29e; background: white; flex-shrink: 0; }
 .enforcement-toggle svg { width: 18px; height: 18px; fill: none; stroke: currentColor; stroke-width: 1.8; }

 .scoreboard { display: grid; grid-template-columns: .8fr .9fr 1.5fr 1fr 1fr; border: 1px solid #d6d3d1; background: rgb(255 255 255 / 80%); }
 .scoreboard > div { text-align: center; padding: 5px 4px; min-width: 0; }
 .scoreboard > div + div { border-left: 1px solid #e7e5e4; }
 dt { color: #78716c; font-size: var(--label-size); line-height: 1.2; font-weight: 650; text-transform: uppercase; letter-spacing: .025em; }
 .scoreboard dd { font-size: clamp(19px, 2.2vw, 30px); font-weight: 750; line-height: 1.1; font-variant-numeric: tabular-nums; }
 .period-value { color: #d4a000; }
 .co-open { color: #059669; } .co-closed { color: #e11d48; } .down-value { color: #c2410c; }
 .result-facts { display: flex; align-items: center; flex-wrap: wrap; align-content: center; gap: 2px 12px; padding: 5px 10px; border: 1px solid #d6d3d1; background: white; min-height: 0; }

 .result-facts > span { color: #047857; font-size: 20px; font-weight: 750; line-height: 1.1; } .result-facts small { font-size: 11px; color: #57534e; }
 .pass-genders { display: flex; align-items: center; gap: 8px; padding: 3px 8px; border-left: 1px solid #e7e5e4; }
 .participant { display: flex; align-items: baseline; gap: 5px; }
 .participant small { font-size: 10px; color: #78716c; }
 .participant b { font-size: 14px; color: #2563eb; }
 .participant b.woman { color: #eab308; }
 .pass-arrow { color: #a8a29e; font-size: 14px; }
 .result-facts > .rules-badge { margin-left: 0; padding: 4px 8px; border: 1px solid transparent; font-size: 11px; line-height: 1; white-space: nowrap; }
 .rules-badge.co-rec { background: #dcfce7; color: #166534; border-color: #86efac; }
 .rules-badge.unified { background: #f3e8ff; color: #7e22ce; border-color: #d8b4fe; }
 .rules-badge.mens { background: #e0f2fe; color: #0369a1; border-color: #7dd3fc; }
 .rules-badge.womens { background: #fef9c3; color: #854d0e; border-color: #fde047; }
 .foul-board { display: grid; grid-template-rows: repeat(4, minmax(0, 1fr)); gap: 6px; min-height: 0; }
 .foul-row { border: 1px solid #d6d3d1; background: rgb(255 255 255 / 85%); display: grid; grid-template-columns: 38px minmax(180px, 1fr) minmax(0, 2.5fr); align-items: start; align-content: center; gap: 8px; padding: 5px 9px; min-height: 0; min-width: 0; }
 .penalty-bullet { align-self: center; width: 35px; height: 40px; object-fit: contain; }
 .foul-description { align-self: center; display: flex; flex-wrap: wrap; align-items: center; gap: 3px 6px; }
 .foul-description h3 { font-size: var(--fact-size); font-weight: 750; line-height: 1.15; }
 .timing-tag { display: inline-block; font-size: 7px; font-weight: 750; letter-spacing: .08em; text-transform: uppercase; color: #57534e; background: #f5f5f4; border: 1px solid #d6d3d1; padding: 2px 4px; white-space: nowrap; }
 .timing-tag.dead { color: #b91c1c; background: #fef2f2; border-color: #fecaca; }
 .disqualified { font-size: inherit; color: #b91c1c; }
 .foul-facts { display: grid; grid-template-columns: .95fr 1.1fr .85fr .9fr 1fr 1fr; gap: 7px; min-width: 0; }
 .foul-facts > div { min-width: 0; }
 .foul-facts dd { font-size: var(--fact-size); font-weight: 750; line-height: 1.15; margin-top: 4px; }
 .team-offense { color: #dc2626; } .team-defense { color: #2563eb; }
 .foul-facts .accepted { color: #047857; } .foul-facts .declined { color: #dc2626; } .foul-facts .offset { color: #a16207; }
 .announcement-area { height: var(--announcement-height); display: grid; grid-template-columns: minmax(0, 1fr) auto; gap: 9px; min-height: 0; }
 .outcome-panel { min-height: 0; border: 1px solid #d6d3d1; border-left: 3px solid #eab308; background: rgb(250 204 21 / 10%); min-width: 0; }
 .enforcement-strip { padding: 7px 10px; }
 .enforcement-strip h2 { font-size: var(--label-size); line-height: 1.2; color: #78716c; text-transform: uppercase; font-weight: 750; margin-bottom: 4px; }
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
 .section-badge[data-section="Status"] { background: #dcfce7; color: #166534; border-color: #86efac; }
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


 @media (min-width: 641px) and (max-height: 800px) { .play-dashboard { --fact-size: 14px; --label-size: 10px; --announcement-height: 160px; gap: 5px; padding-top: 8px; grid-template-rows: auto auto auto 40px minmax(0, 1fr) var(--announcement-height) auto; }  .scoreboard dd { font-size: 26px; } .spoken-announcement { line-height: 1.15; } }
 @media (max-height: 800px) { .section-badge { padding: 1px 3px; } .announcement-line + .announcement-line { margin-top: 2px; } }
 @media (max-width: 1100px) { .play-dashboard { --fact-size: 16px; --label-size: 10px; } .foul-row { grid-template-columns: 25px minmax(145px, .8fr) minmax(0, 2.5fr); padding: 4px 6px; gap: 6px; } .penalty-bullet { width: 24px; height: 28px; }  .foul-facts { gap: 5px; }   .filters { gap: 8px; } }
 @media (max-width: 640px) {
  .play-dashboard { --fact-size: 12px; --label-size: 9px; --announcement-height: 240px; --signals-height: 32px; padding: 3px 8px 3px; gap: 3px; grid-template-rows: auto auto auto 44px minmax(0, 1fr) var(--announcement-height) auto; }

  .filters { gap: 3px; }
 .filter-control { display: grid; grid-template-columns: minmax(0, 1fr); gap: 3px; font-size: 9px; min-width: 0; }
  .enforcement-toggle { width: 25px; height: 23px; }
 .result-facts > .rules-badge { font-size: 8px; padding: 3px 4px; }
  .scoreboard { grid-template-columns: .7fr .8fr 1.65fr .9fr; } .zone-cell { display: none; } .scoreboard dd { font-size: clamp(10px, 3.8vw, 16px); } .scoreboard .period-value.overtime { font-size: 12px; }
  .pass-genders { padding: 1px 4px; gap: 5px; } .participant { gap: 3px; } .participant small { font-size: 8px; } .participant b { font-size: 11px; }
  .result-facts { padding: 4px 6px; gap: 1px 7px; } .result-facts > span { font-size: 13px; } .result-facts small { font-size: 8px; }
  .foul-board { gap: 4px; }
  .foul-row { grid-template-columns: 18px minmax(0, 1fr); grid-template-rows: auto auto; gap: 2px 4px; padding: 2px 4px; }
  .penalty-bullet { grid-column: 1; grid-row: 1; width: 18px; height: 18px; }
  .foul-description { padding-top: 0; gap: 2px 4px; } .timing-tag { font-size: 5px; padding: 1px 2px; } .disqualified { font-size: inherit; }
  .foul-facts { grid-column: 2; grid-template-columns: .9fr 1.45fr .75fr .75fr .9fr 1fr; gap: 3px; } .foul-facts dt { letter-spacing: 0; } .foul-facts dd { margin-top: 3px; }
  .enforcement-strip { padding: 4px 6px; } .enforcement-strip h2 { margin-bottom: 2px; } .announcement-line { grid-template-columns: 68px minmax(0, 1fr); gap: 4px; } .section-badge { font-size: inherit; padding: 1px 2px; } .announcement-line + .announcement-line { margin-top: 2px; } .spoken-announcement { font-size: 9.9px; line-height: 1.25; }
  .spoken-announcement.long { font-size: 8.8px; }
  .play-navigation { gap: 4px; grid-template-columns: 1fr 1fr; } .play-navigation button { font-size: 11px; min-width: 0; padding: 6px; white-space: nowrap; } .play-navigation small { display: none; }
  .announcement-area { grid-template-columns: minmax(0, 1fr) 72px; gap: 4px; }
  .signal-strip { width: 72px; display: grid; grid-template-columns: 1fr 1fr; grid-template-rows: repeat(var(--signal-rows), minmax(0, 1fr)); grid-auto-rows: minmax(0, 1fr); gap: 2px; } .signal-image { height: calc(var(--announcement-height) / var(--signal-rows) - 3px); width: 100%; min-height: 0; } .signal-placeholder { font-size: 8px; }


 }
 @media (max-width: 640px) and (max-height: 800px) { .play-dashboard { --announcement-height: 128px; } }
 @media (max-width: 380px) { .play-dashboard { --fact-size: 11px; --label-size: 8px; } }
 @media (max-height: 500px) and (min-width: 641px) {
  .play-dashboard { --announcement-height: 80px; --signals-height: 23px; padding: 2px 8px; gap: 2px; grid-template-rows: auto auto auto 22px minmax(0, 1fr) var(--announcement-height) auto; }
  .dashboard-header { padding-bottom: 0; }
  .filter-control > span { line-height: 1; }
    .filters .filter-control, .enforcement-toggle { font-size: 8px; }
  .enforcement-toggle { width: 22px; height: 19px; } .enforcement-toggle svg { width: 15px; height: 15px; }
  .scoreboard > div { padding: 2px; } .scoreboard dd { font-size: 15px; } dt { font-size: 6px; }
  .result-facts { padding: 2px 5px; gap: 2px 6px; } .result-facts > span { font-size: 12px; } .result-facts small { font-size: 7px; }
  .foul-board { gap: 1px; } .foul-row { padding-top: 0; padding-bottom: 0; grid-template-columns: 19px minmax(145px, .85fr) minmax(0, 2.6fr); padding: 0 4px; gap: 4px; } .penalty-bullet { width: 18px; height: 21px; }
  .foul-description h3 { font-size: 9px; } .timing-tag { font-size: 5px; padding: 0 2px; } .disqualified { font-size: inherit; } .foul-facts dt { font-size: 5px; line-height: 1; } .foul-facts dd { font-size: 8px; line-height: 1.05; margin-top: 1px; }
  .enforcement-strip { padding: 2px 5px; } .enforcement-strip h2 { line-height: 1; font-size: 6px; margin-bottom: 1px; } .announcement-line { grid-template-columns: 64px minmax(0, 1fr); gap: 4px; } .section-badge { font-size: inherit; padding: 0 2px; } .announcement-line + .announcement-line { margin-top: 1px; } .spoken-announcement { font-size: 8.8px; line-height: 1.1; }
  .spoken-announcement:has(.announcement-line:nth-child(n+8)) { column-count: 2; column-gap: 8px; }
  .announcement-line { break-inside: avoid; }
  .announcement-line:has([data-section="When"]) { break-after: avoid-column; }
  .announcement-area { grid-template-columns: minmax(0, 1fr) auto; }
  .signal-strip { width: min(29vw, 270px); }
  .play-navigation button { font-size: 10px; padding: 3px 8px; } .play-navigation small { display: none; } .signal-image { height: calc(var(--announcement-height) / var(--desktop-signal-rows) - 3px); width: 100%; } .signal-placeholder { font-size: 8px; }

 }
</style>
