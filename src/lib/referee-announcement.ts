import { actions, historyLimit, opponent, penalize, seriesLabel, spot, targetFor, variants, zone, type CallingOfficial, type Action, type Enforcement, type Filters, type Foul, type Game, type GeneratedPlay, type Phase, type Result, type Team, type Variant } from './referee-announcement-model';
export { actions, historyLimit, variants };
export type { Action, Filters, Foul, Game, GeneratedPlay, Variant } from './referee-announcement-model';
type Definition = { id: string; name: string; yards: number; signal: number; rule: string; dq?: boolean };
const minorTitleWords = new Set(['a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'from', 'in', 'into', 'nor', 'of', 'on', 'or', 'the', 'to', 'with', 'without']);
export function penaltyTitleCase(value: string): string {
 const words = value.match(/[A-Za-z]+/g) ?? []; let index = 0;
 return value.replace(/[A-Za-z]+/g, (word, offset: number) => {
  const lower = word.toLowerCase();
  const capitalize = index === 0 && !/^\s*\d/.test(value) || index === words.length - 1 || /[·:\-]\s*$/.test(value.slice(0, offset)) || !minorTitleWords.has(lower);
  index++; return capitalize ? lower.charAt(0).toUpperCase() + lower.slice(1) : lower;
 });
}
export const foulDefinitions: readonly Definition[] = [
 { id: 'unified-rush', name: 'Illegal procedure · early rush', yards: 5, signal: 19, rule: 'Unified summary §7–8' },
 { id: 'unified-reception', name: 'Illegal reception', yards: 5, signal: 19, rule: 'Unified summary §6B–8' },
 { id: 'diving', name: 'Diving', yards: 5, signal: 38, rule: 'Unified summary §6A,7–8' },
 { id: 'false-start', name: 'False start', yards: 5, signal: 19, rule: '7-2-2' },
 { id: 'illegal-snap', name: 'Illegal snap', yards: 5, signal: 19, rule: '7-2-3' },
 { id: 'delay', name: 'Delay of game', yards: 5, signal: 21, rule: '3-5' },
 { id: 'repeated-encroachment', name: 'Encroachment · repeated', yards: 10, signal: 18, rule: '7-2-1' },
 { id: 'substitution', name: 'Illegal substitution', yards: 5, signal: 22, rule: '3-7' },
 { id: 'encroachment', name: 'Encroachment', yards: 5, signal: 18, rule: '7-2-1' },
 { id: 'disconcerting', name: 'Disconcerting act', yards: 5, signal: 23, rule: '7-2-4' },
 { id: 'motion', name: 'Illegal motion', yards: 5, signal: 20, rule: '7-3-3' },
 { id: 'shift', name: 'Illegal shift', yards: 5, signal: 20, rule: '7-3-5' },
 { id: 'formation', name: 'Illegal formation', yards: 5, signal: 19, rule: '7-3-4' },
 { id: 'equipment', name: 'Missing required equipment', yards: 5, signal: 23, rule: '1-4' },
 { id: 'participation', name: 'Illegal participation', yards: 10, signal: 28, rule: '9-6' },
 { id: 'dpi', name: 'Pass interference', yards: 10, signal: 33, rule: '7-10-3' },
 { id: 'opi', name: 'Pass interference', yards: 10, signal: 33, rule: '7-10-2' },
 { id: 'roughing', name: 'Roughing the passer', yards: 10, signal: 34, rule: '9-3-2; 10-2-4' },
 { id: 'grounding', name: 'Intentional grounding', yards: 5, signal: 36, rule: '7-7-2E' },
 { id: 'illegal-backward', name: 'Illegal backward pass', yards: 5, signal: 35, rule: '7-6-1' },
 { id: 'illegal-bat', name: 'Illegal batting', yards: 10, signal: 31, rule: '9-5-1; 10-2-1B' },
 { id: 'illegal-kick', name: 'Illegal kicking', yards: 10, signal: 31, rule: '9-5-3; 10-2-1B' },
 { id: 'illegal-forward', name: 'Illegal forward pass', yards: 5, signal: 35, rule: '7-7-2' },
 { id: 'illegal-reception', name: 'Illegal reception', yards: 5, signal: 19, rule: '7-7-3H' },
 { id: 'advancement', name: 'Illegal advancement', yards: 5, signal: 19, rule: '7-5' },
 { id: 'holding', name: 'Holding', yards: 10, signal: 42, rule: '9-4-5' },
 { id: 'contact', name: 'Personal foul · illegal contact', yards: 10, signal: 38, rule: '9-3-3–6' },
 { id: 'strip', name: 'Personal foul · attempted strip', yards: 10, signal: 38, rule: '9-3-1A' },
 { id: 'tackle', name: 'Personal foul · tackling', yards: 10, signal: 38, rule: '9-3-1H', dq: true },
 { id: 'hurdle', name: 'Personal foul · hurdling', yards: 10, signal: 38, rule: '9-3-1C' },
 { id: 'interlock', name: 'Interlocked blocking', yards: 10, signal: 38, rule: '9-3-5' },
 { id: 'help', name: 'Helping the runner', yards: 5, signal: 44, rule: '9-4-4' },
 { id: 'flag-guard', name: 'Flag guarding', yards: 10, signal: 24, rule: '9-4-2' },
 { id: 'flag-removal', name: 'Illegal flag belt removal', yards: 10, signal: 38, rule: '9-4-1D' },
 { id: 'tamper', name: 'Tampering with flag belt', yards: 10, signal: 38, rule: '9-4-1E', dq: true },
 { id: 'psk-holding', name: 'Holding · receiving team', yards: 10, signal: 42, rule: '10-2-4 exception 2' },
 { id: 'kci', name: 'Kick catching interference', yards: 10, signal: 33, rule: '6-2; 10-2-4 exception 3' },
 { id: 'punt-procedure', name: 'Illegal punt procedure', yards: 5, signal: 19, rule: '6-1-3; 10-3-13' },
 { id: 'unsportsmanlike', name: 'Unsportsmanlike conduct', yards: 10, signal: 27, rule: '9-1; 10-1-3' },
 { id: 'illegal-equipment', name: 'Illegal player equipment', yards: 10, signal: 27, rule: '1-6; 10-1-3' },
 { id: 'official-contact', name: 'Intentional contact with official', yards: 10, signal: 27, rule: '9-1-3F', dq: true },
 { id: 'late-contact', name: 'Dead-ball personal foul', yards: 10, signal: 38, rule: '9-3-1D; 10-3-2' },
 { id: 'fighting', name: 'Personal foul · fighting', yards: 10, signal: 38, rule: '9-3-1I', dq: true }
].map(definition => ({ ...definition, name: penaltyTitleCase(definition.name) }));
const definitions = new Map(foulDefinitions.map(f => [f.id, f]));
export const signalLabels: Record<number, string> = { 5: 'Touchdown / successful Try', 6: 'Safety', 7: 'Dead ball foul / touchback', 8: 'First down', 9: 'Loss of down', 10: 'Penalty declined / incomplete pass', 18: 'Encroachment', 19: 'Illegal procedure', 20: 'Motion / shift', 21: 'Delay of game', 22: 'Illegal substitution', 31: 'Illegal batting / kicking', 23: 'Equipment / disconcerting act', 24: 'Flag guarding', 27: 'Unsportsmanlike conduct / illegal player equipment / noncontact foul', 28: 'Illegal participation', 33: 'Interference', 34: 'Roughing the passer', 35: 'Illegal pass', 36: 'Intentional grounding', 38: 'Personal foul', 42: 'Holding', 44: 'Helping / interlocked blocking', 40: 'Open play', 41: 'Closed play', 47: 'Disqualification' };
const pick = <T>(list: readonly T[], random: () => number): T => list[Math.min(list.length - 1, Math.floor(random() * list.length))];
const integer = (min: number, max: number, random: () => number) => min + Math.floor(random() * (Math.max(min, max) - min + 1));
const isAttempt = (g: Game) => ['Try', 'Onside conversion'].includes(g.stage);
const field = (g: Game, position: number) => spot(position, 'A', 'B', g.length);
export function availableActions(variant: NonNullable<Filters['variant']>): readonly Action[] { return variant === 'Unified' ? actions.filter(a => !['Punt', 'Onside conversion'].includes(a)) : actions; }
function makeGame(filters: Filters, random: () => number, count: number, dqDrill: boolean): { game: Game; action: Action } {
 const variant: Variant = filters.variant === "Men's/Women's" ? 'Traditional' : filters.variant && filters.variant !== 'Random' ? filters.variant : 'Traditional'; const unified = variant === 'Unified'; const length = unified ? 40 : 80;
 const action: Action = filters.action && filters.action !== 'Any' ? filters.action : pick<Action>(['Pass', 'Pass', 'Run', 'Run', ...availableActions(variant).filter(a => !['Pass', 'Run', 'Simultaneous w/ Snap'].includes(a) && (a !== 'Before snap' || count === 1 && !dqDrill) && (filters.period !== 'Overtime' || !['Punt', 'Try', 'Onside conversion'].includes(a)))], random);
 const overtime = filters.period ? filters.period === 'Overtime' : !unified && (!filters.clock || filters.clock === 'Random') && ['Pass', 'Run'].includes(action) && random() < 0.06;
 const tryPoints = pick(unified ? [1, 2] : [1, 2, 3], random);
 const stage = overtime ? 'Overtime' : action === 'Try' ? 'Try' : action === 'Onside conversion' ? 'Onside conversion' : 'Scrimmage';
 const period = filters.period ?? (filters.clock === '2-Minute Mechanics' ? action === 'Onside conversion' ? '4th' : pick(['2nd', '4th'], random) : overtime ? 'Overtime' : action === 'Onside conversion' ? pick(['3rd', '4th'], random) : pick(['1st', '2nd', '3rd', '4th'], random));
 const seconds = filters.clock === '2-Minute Mechanics' ? integer(1, 119, random) : integer(filters.clock === 'Run Clock' && ['2nd', '4th'].includes(period) ? 121 : 1, 719, random);
 let start = stage === 'Try' ? length - (unified ? [0, 6, 12] : [0, 3, 10, 20])[tryPoints] : action === 'Onside conversion' ? length - 20 : overtime ? length - 10 : integer(3, length - 3, random);
 if (unified && action === 'Run' && zone(start, length) - start <= 5) start = zone(start, length) - 6;
 const down = ['Try', 'Onside conversion'].includes(stage) ? 1 : typeof filters.down === 'number' ? filters.down : action === 'Punt' ? 4 : integer(1, 4, random);
 return { action, game: { variant, division: variant === 'Traditional' ? pick(["Men's", "Women's"], random) : undefined, length, period, clock: overtime ? '—' : `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, '0')}`, seconds, stage, down, start, target: stage === 'Scrimmage' ? zone(start, length) : length, tryPoints, coStatus: variant === 'Co-Rec' ? pick(['Open', 'Closed'], random) : null } };
}
function makeResult(game: Game, action: Action, random: () => number): Result {
 const { start, length } = game;
 const end = integer(Math.max(1, start - 7), Math.min(length - 1, start + 25), random);
 const r: Result = { id: 'run', label: 'Runner down', end, owner: 'A', score: null, safety: null, changed: false, complete: false, passCrossesLine: false, catchSpot: start, kickEnd: start, newSeries: false, outOfBounds: false, events: [] };
 const downed = 'Deflagged';
 if (action === 'Before snap') return { ...r, id: 'no-snap', label: 'No snap', end: start, events: ['Ball remains dead'] };
 if (action === 'Punt') {
  const kickEnd = integer(start + 2, length - 1, random);
  const kind = pick(['return', 'return', 'return-td', 'touchback', 'muff-ground', 'muff-k', 'muff-r', 'out', 'blocked'], random);
  const returnEnd = integer(Math.max(1, kickEnd - 30), kickEnd, random);
  Object.assign(r, { id: `punt-${kind}`, owner: 'B', changed: true, newSeries: true, catchSpot: kickEnd, kickEnd, end: returnEnd, events: ['Punt'] });
  if (kind === 'touchback') Object.assign(r, { label: 'Touchback', end: length - 14, kickEnd: length, catchSpot: length, events: ['Punt', 'Crosses goal line'] });
  else if (kind === 'muff-ground') Object.assign(r, { label: 'Muff · ball hits ground', end: kickEnd, events: ['Punt', 'R muff', 'Grounded · R ball'] });
  else if (kind === 'muff-k') Object.assign(r, { label: 'K catches R’s airborne muff', owner: 'A', end: kickEnd, changed: false, events: ['Punt', 'R muff', 'K catch · no advance'] });
  else if (kind === 'blocked') Object.assign(r, { label: 'Blocked punt · K catches in flight', owner: 'A', end: Math.max(1, start - 3), newSeries: false, changed: false, catchSpot: Math.max(1, start - 3), kickEnd: Math.max(1, start - 3), events: ['Punt blocked behind line', 'K catch', downed] });
  else if (kind === 'out') Object.assign(r, { label: 'Punt out of bounds', end: kickEnd, outOfBounds: true, events: ['Punt', 'Out of bounds'] });
  else if (kind === 'return-td') Object.assign(r, { label: 'Return touchdown · B', end: 0, score: 'B', events: ['Punt', 'R catch', 'Return touchdown'] });
  else Object.assign(r, { label: `${kind === 'muff-r' ? 'R catches airborne muff' : 'Punt return'} · ${downed.toLowerCase()}`, events: ['Punt', ...(kind === 'muff-r' ? ['R muff', 'R catch in flight'] : ['R catch']), `Return to ${field(game, returnEnd)}`, downed] });
  return r;
 }
 const passing = action === 'Pass' || ['Try', 'Onside conversion'].includes(action) && random() < 0.7;
 const kinds = passing ? ['complete', 'complete', 'sack', 'incomplete', 'spike', 'touchdown', 'interception', 'grounding', 'illegal-forward', ...(game.coStatus === 'Closed' ? ['illegal-reception'] : [])] : ['run', 'run', 'touchdown', 'fumble', 'backward', 'airborne-fumble', 'illegal-bat', 'illegal-kick', ...(!isAttempt(game) && game.seconds < 120 && ['2nd', '4th'].includes(game.period) ? ['illegal-backward'] : []), ...(start <= 12 ? ['safety'] : []), ...(game.coStatus ? ['advancement'] : [])];
 const kind = pick((game.variant === 'Unified' ? passing ? ['complete', 'incomplete', 'touchdown', 'interception', 'sack', 'grounding', 'unified-backward', 'unified-qb', 'unified-short-catch', 'unified-no-belt'] : ['run', 'touchdown', 'unified-no-belt', ...(start <= 8 ? ['safety'] : [])] : kinds).filter(kind => !isAttempt(game) || !['interception', 'airborne-fumble'].includes(kind)), random); r.id = kind;
 if (game.variant === 'Unified' && kind.startsWith('unified-')) {
  const behind = Math.max(1, start - 1);
  if (kind === 'unified-backward') return { ...r, intrinsic: 'illegal-backward', end: behind, catchSpot: behind, label: 'Backward Pass Grounded', events: ['Backward pass behind scrimmage line', 'Ball hits ground'] };
  if (kind === 'unified-qb') return { ...r, intrinsic: 'advancement', end: start + 1, catchSpot: start + 1, label: 'Quarterback Crosses Scrimmage Line', events: ['Direct snap to quarterback', 'Quarterback runs beyond scrimmage line'] };
  if (kind === 'unified-short-catch') return { ...r, intrinsic: 'unified-reception', end: behind, catchSpot: behind, complete: true, label: 'Forward Pass Caught Behind Scrimmage Line', events: ['Forward pass', 'Catch behind scrimmage line'] };
  return { ...r, end: behind, catchSpot: behind, handoff: !passing, label: 'Ball Carrier Without Flag Belt · Immediately Dead', events: [passing ? 'Forward pass caught beyond scrimmage line' : 'Handoff behind scrimmage line', 'No flag belt · immediately dead'], ...(passing ? { end: start + 1, catchSpot: start + 1, complete: true, passCrossesLine: true } : {}) };
 }
 if (kind === 'sack') return { ...r, id: 'sack', end: Math.max(1, start - integer(1, 9, random)), label: 'Passer sacked', events: ['Passer Retreats', 'Deflagged Behind Scrimmage Line'] };
 if (kind === 'grounding' && !isAttempt(game) && game.seconds <= 120 && ['2nd', '4th'].includes(game.period)) r.timeIntent = 'Conserve';
 if (kind === 'grounding' || kind === 'illegal-forward') {
  const at = kind === 'grounding' ? Math.max(0, start - integer(2, 9, random)) : Math.min(length - 1, start + integer(1, 4, random));
  Object.assign(r, { intrinsic: kind, end: at, catchSpot: at, label: kind === 'grounding' ? 'Pass intentionally grounded' : 'Incomplete illegal forward pass', events: [kind === 'grounding' ? 'Pass to avoid loss' : 'Pass beyond scrimmage line', `Released at ${field(game, at)}`, 'Incomplete'] });
 } else if (['illegal-bat', 'illegal-kick', 'illegal-backward'].includes(kind)) {
  const at = Math.max(0, start - integer(1, 5, random));
  const ground = Math.min(length - 1, at + integer(1, 8, random));
  Object.assign(r, { intrinsic: kind, end: kind === 'illegal-bat' ? Math.min(start, ground) : at, catchSpot: at, outOfBounds: kind === 'illegal-backward', label: kind === 'illegal-backward' ? 'Backward pass thrown out to save time' : kind === 'illegal-bat' ? 'Backward pass batted forward by A' : 'Loose ball intentionally kicked', events: kind === 'illegal-backward' ? [`Backward pass from ${field(game, at)}`, 'Intentionally out of bounds', 'Clock conservation'] : ['Backward pass in flight', `${kind === 'illegal-bat' ? 'A bats forward' : 'A kicks ball'} at ${field(game, at)}`, `Ball grounded at ${field(game, ground)}`] });
 }
 else if (kind === 'advancement') Object.assign(r, { intrinsic: kind, end: Math.min(length - 1, start + 4), label: 'Man advances through A’s line', events: ['Snap to man', 'No prior legal pass or touch beyond line', 'Crosses scrimmage line'] });
 else if (kind === 'spike') Object.assign(r, { label: 'Legal immediate spike · incomplete', end: start, events: ['Snap', 'Immediate spike · no yardage avoidance', 'Incomplete'] });
 else if (kind === 'incomplete') Object.assign(r, { label: 'Incomplete pass', end: start, passCrossesLine: true, events: ['Legal forward pass', 'Incomplete'] });
 else if (kind === 'interception' || kind === 'airborne-fumble') {
  const caught = integer(Math.min(length - 1, start + 2), length - 1, random);
  const endsImmediately = game.variant === 'Unified' || game.stage !== 'Scrimmage';
  const touchback = kind === 'interception' && game.stage === 'Scrimmage' && random() < 0.16;
  const returnTD = !endsImmediately && !touchback && random() < 0.12;
  const final = touchback ? length - (game.variant === 'Unified' ? 5 : 14) : returnTD ? 0 : endsImmediately ? caught : integer(Math.max(1, caught - 30), caught, random);
  Object.assign(r, { label: touchback ? 'Interception · touchback' : endsImmediately ? 'B possession · play ends immediately' : returnTD ? 'Interception return touchdown · B' : touchback ? 'Interception · touchback' : kind === 'airborne-fumble' ? 'Airborne fumble intercepted · B return' : `Interception · ${downed.toLowerCase()} on return`, end: final, owner: 'B', changed: true, newSeries: true, catchSpot: touchback ? length : caught, passCrossesLine: kind === 'interception', score: returnTD ? 'B' : null, events: [kind === 'airborne-fumble' ? `Run · fumble at ${field(game, caught)}` : 'Legal forward pass', `B catch${touchback ? ' in end zone' : ` at ${field(game, caught)}`}`, ...(endsImmediately ? ['Ball dead · no return'] : touchback ? ['Down in end zone'] : [returnTD ? 'Return touchdown' : `Return to ${field(game, final)}`])] });
 } else if (kind === 'touchdown') Object.assign(r, { label: isAttempt(game) ? game.stage === 'Onside conversion' ? 'Successful onside conversion' : `${game.tryPoints}-point attempt good` : 'Touchdown · A', end: length, score: 'A', complete: passing, passCrossesLine: passing, catchSpot: Math.min(length, start + 5), events: [...(passing ? ['Legal forward pass', game.coStatus ? 'Woman involved in catch' : 'A catch'] : [game.coStatus ? 'Woman runs' : 'Run']), 'Goal line crossed'] });
 else if (kind === 'fumble' || kind === 'backward') {
  const lost = integer(Math.max(1, start - 4), Math.min(length - 2, start + 10), random);
  const ground = integer(Math.max(0, lost - 7), Math.min(length, lost + 7), random);
  const actual = isAttempt(game) ? Math.min(lost, ground) : ground === 0 || ground === length ? ground : Math.min(lost, ground);
  Object.assign(r, { label: kind === 'fumble' ? 'Fumble hits ground · dead ball' : 'Backward pass hits ground · dead ball', end: actual, catchSpot: lost, events: [kind === 'fumble' ? `Fumble at ${field(game, lost)}` : `Backward pass from ${field(game, lost)}`, 'Ball hits ground', 'No recovery or advance'] });
  if (actual === 0) { r.safety = 'B'; r.label = 'Grounded loose ball · safety for B'; }
  if (actual === length) { r.owner = 'B'; r.changed = true; r.newSeries = true; r.end = length - 14; r.label = 'Grounded loose ball in B’s end zone · touchback'; }
 } else if (kind === 'safety') Object.assign(r, { label: 'Runner down in own end zone · safety', end: 0, safety: 'B', events: ['Runner retreats into own end zone', downed] });
 else {
  if (game.variant === 'Unified' && passing) r.end = Math.max(start + 1, end);
  const caught = passing ? integer(game.variant === 'Unified' ? start + 1 : Math.min(r.end, Math.max(1, start - 3)), r.end, random) : start;
  Object.assign(r, { label: kind === 'illegal-reception' ? 'Man-to-man completion · closed play' : `${passing ? 'Completed pass' : 'Run'} · ${downed.toLowerCase()}`, complete: passing, catchSpot: caught, passCrossesLine: passing && caught > start, intrinsic: kind === 'illegal-reception' ? kind : undefined, events: [...(passing ? ['Legal forward pass', kind === 'illegal-reception' ? 'Man → man catch' : game.coStatus ? 'Woman involved in catch' : 'A catch'] : [game.coStatus ? 'Woman runs' : 'Run']), `${downed} at ${field(game, r.end)}`] });
  if (random() < 0.18) { r.outOfBounds = true; r.label = `${passing ? 'Completed pass' : 'Run'} · out of bounds`; r.events[r.events.length - 1] = `Out at ${field(game, r.end)}`; }
 }
 if (game.variant === 'Unified') r.handoff = !passing;
 if (game.variant === 'Unified' && r.complete) {
  r.unifiedPair = pick(['Athlete → Athlete', 'Athlete → Partner', 'Partner → Athlete', 'Partner → Partner'], random);
  if (r.unifiedPair === 'Partner → Partner') r.intrinsic = 'unified-reception';
 }
 if (game.coStatus && r.complete) {
  r.coPair = r.intrinsic === 'illegal-reception' || game.coStatus === 'Open' && random() < 0.35 ? 'man-man' : 'woman-involved';
  r.events = r.events.map(event => ['A catch', 'Woman involved in catch', 'Man → man catch'].includes(event) ? r.coPair === 'man-man' ? 'Man → man catch' : 'Woman involved in catch' : event);
 }
 if (game.variant === 'Co-Rec' && (r.complete || r.passCrossesLine || ['incomplete', 'spike', 'grounding', 'illegal-forward', 'interception', 'backward', 'illegal-backward'].includes(r.id))) {
  // Presentation metadata must not consume the enforcement generator's random stream.
  const choice = Math.abs(Math.imul(game.seconds + game.start, 31) + r.catchSpot * 7 + r.end);
  const pair = r.coPair === 'man-man' ? ['Man', 'Man'] as const : r.coPair === 'woman-involved' ? ([['Man', 'Woman'], ['Woman', 'Man'], ['Woman', 'Woman']] as const)[choice % 3] : ([['Man', 'Man'], ['Man', 'Woman'], ['Woman', 'Man'], ['Woman', 'Woman']] as const)[choice % 4];
  r.passerGender = pair[0];
  if (!['spike', 'grounding'].includes(r.id)) r.receiverGender = pair[1];
 }
 return r;
}
/** Four-person mechanics: manual pp. 133–144. Positions track the phase/zone, not just foul names. */
function callingOfficial(id: string, phase: Phase, at: number, game: Game, result: Result, random: () => number): CallingOfficial {
 if (['delay', 'roughing', 'grounding', 'illegal-reception'].includes(id)) return 'Referee';
 if (['encroachment', 'repeated-encroachment', 'disconcerting', 'illegal-snap', 'formation', 'motion', 'advancement'].includes(id)) return 'Line Judge';
 if (['false-start', 'shift'].includes(id)) return pick(['Referee', 'Line Judge'], random);
 if (id === 'unified-reception') return 'Referee';
 if (id === 'unified-rush') return 'Line Judge';
 if (id === 'illegal-forward') return pick(['Referee', 'Line Judge'], random);
 if (id === 'kci') return at > game.start + 10 ? 'Back Judge' : pick(['Line Judge', 'Field Judge'], random);
 if (id === 'punt-procedure') return pick(['Referee', 'Line Judge'], random);
 if (id === 'psk-holding') return pick(['Line Judge', 'Field Judge'], random);
 if (['dpi', 'opi'].includes(id)) return pick(at > game.start + 12 ? ['Field Judge', 'Back Judge'] : ['Line Judge', 'Field Judge'], random);
 if (phase === 'Before snap' || phase === 'At the snap') return pick(['Referee', 'Line Judge', 'Field Judge'], random);
 const returning = phase === 'Return' || phase === 'After play' && result.changed;
 if (returning) return pick(at < game.start ? ['Referee', 'Line Judge', 'Field Judge'] : ['Line Judge', 'Field Judge', 'Back Judge'], random);
 if (at <= game.start + 3) return pick(['Referee', 'Line Judge'], random);
 return pick(at > game.start + 12 ? ['Line Judge', 'Field Judge', 'Back Judge'] : ['Line Judge', 'Field Judge'], random);
}
function makeFoul(id: string, team: Team, phase: Phase, at: number, game: Game, result: Result, random: () => number): Foul {
 const definition = definitions.get(id)!;
 const currentOwner: Team = phase === 'Return' || id === 'psk-holding' ? 'B' : 'A';
 const dead = phase === 'Before snap' || phase === 'After play' || phase === 'During down';
 let yards = definition.yards;
 let lossOfDown = ['grounding', 'illegal-forward', 'illegal-backward', 'illegal-reception'].includes(id) || id === 'tamper' && team === 'A';
 let automaticFirst = (id === 'roughing' || id === 'tamper' && team === 'B') && !isAttempt(game);
 let base = game.start; let baseLabel = 'Previous spot';
 if (phase === 'After play') { base = result.end; baseLabel = 'Succeeding spot'; }
 else if (['grounding', 'illegal-forward', 'illegal-backward', 'illegal-bat', 'illegal-kick'].includes(id)) { base = at; baseLabel = ['illegal-bat', 'illegal-kick'].includes(id) ? 'Spot of foul' : 'Spot of pass'; }
 else if (['illegal-reception', 'advancement'].includes(id)) baseLabel = 'Previous spot';
 else if (id === 'roughing' && result.complete && result.end > game.start && !result.changed) { base = result.end; baseLabel = 'End of run'; }
 else if (id === 'psk-holding') {
  const psk = result.kickEnd === game.length ? game.length - 14 : result.kickEnd;
  base = Math.max(psk, at); baseLabel = base === psk ? 'PSK spot' : 'Spot of foul · PSK';
 } else if (id === 'kci') {
  const useSpot = random() < 0.65; base = useSpot ? at : game.start; baseLabel = useSpot ? 'Spot of foul · R chooses' : 'Previous spot · R chooses';
 } else if (id === 'punt-procedure') {
  const succeeding = result.owner === 'B' && !result.score;
  base = succeeding ? result.end : game.start; baseLabel = succeeding ? 'Succeeding spot · R chooses' : 'Previous spot · R chooses';
 } else if (phase === 'Running play' || phase === 'Return') {
  base = result.end; baseLabel = 'End of run';
  if (currentOwner === 'A' && result.end < game.start) { base = result.end === 0 && team === 'B' ? 0 : game.start; baseLabel = base === 0 ? 'Goal line' : 'Previous spot'; }
  if (currentOwner === 'A' && team === 'A' && at < game.start && at > 0) { base = game.start; baseLabel = 'Previous spot'; }
  else if (team === currentOwner && (team === 'A' ? at < base : at > base)) { base = at; baseLabel = 'Spot of foul'; }
 }
 if (!dead && team === 'A' && result.id.startsWith('punt-') && result.owner === 'B' && !result.score && phase !== 'Return' && id !== 'kci') { base = result.end; baseLabel = 'Succeeding spot · R chooses'; }
 if (!dead && phase !== 'At the snap' && id !== 'tamper' && !['dpi', 'opi'].includes(id) && team === currentOwner && (team === 'A' ? at === 0 : at === game.length)) { base = at; baseLabel = 'Spot of foul · Own end zone'; }
 if (game.variant === 'Unified') { yards = ['unsportsmanlike', 'illegal-equipment', 'official-contact', 'fighting'].includes(id) ? 10 : 5; lossOfDown = !['Before snap', 'At the snap', 'After play', 'During down'].includes(phase) && team === 'A'; automaticFirst = !['Before snap', 'At the snap', 'After play', 'During down'].includes(phase) && team === 'B'; base = game.start; baseLabel = 'Previous spot'; }
 const signals = [...(dead ? [7] : []), definition.signal, ...(automaticFirst ? [8] : []), ...(lossOfDown && definition.signal !== 9 ? [9] : []), ...(definition.dq ? [47] : [])];
 if (id === 'interlock') signals.push(44);
 return { id, name: dead ? definition.name : definition.name.replace(/^Personal Foul · /i, ''), team, number: integer(1, 99, random), callingOfficial: callingOfficial(id, phase, at, game, result, random), phase, spot: at, yards, base, baseLabel, effectiveYards: Math.abs(penalize(base, yards, team === 'A', game.length) - base), timing: dead ? 'Dead ball' : 'Live ball', signals, rule: definition.rule, lossOfDown, automaticFirst, disqualified: definition.dq ?? false, status: 'Accepted', possessionAtFoul: currentOwner, special: baseLabel.startsWith('Succeeding spot · R chooses') ? 'kick-option' : id === 'roughing' ? 'roughing' : id === 'tamper' ? 'tamper' : id === 'psk-holding' ? 'psk' : id === 'kci' ? 'kci' : id === 'punt-procedure' ? 'kick-option' : undefined };
}
/** Goal-line coordinates also represent an end-zone foul; enforcement never measures from behind a goal line. */
function interceptionTouchback(game: Game, result: Result): boolean {
 return result.id === 'interception' && result.catchSpot === game.length && result.label.toLowerCase().includes('touchback');
}
function physicalRunEnd(game: Game, result: Result): number { return interceptionTouchback(game, result) ? game.length : result.end; }
function sampleFoulSpot(id: string, team: Team, phase: Phase, game: Game, result: Result, random: () => number): number {
 if (phase === 'Before snap' || phase === 'At the snap') return game.start;
 if (phase === 'After play' || phase === 'During down') {
  const end = physicalRunEnd(game, result);
  return integer(Math.max(0, end - 5), Math.min(game.length, end + 5), random);
 }
 if (['dpi', 'opi'].includes(id)) {
  // 7-10: beyond A's line, near the receiving area, before any touch; the end zone is eligible.
  const reception = result.complete || result.changed ? result.catchSpot : undefined;
  return integer(reception === undefined ? game.start + 1 : Math.max(game.start + 1, reception - 8), reception === undefined ? game.length : Math.min(game.length, reception + 3), random);
 }
 if (id === 'roughing') return integer(Math.max(0, game.start - 8), game.start, random);
 if (id === 'psk-holding') return random() < 0.1 ? game.length : integer(game.start + 2, game.length - 1, random);
 if (id === 'kci') return result.kickEnd;
 if (id === 'punt-procedure') return game.start;
 if (result.intrinsic === id) return ['illegal-reception', 'advancement'].includes(id) ? game.start : result.catchSpot;
 if (id === 'unified-rush') return integer(game.start, Math.min(game.length, game.start + 6), random);
 const owner = phase === 'Return' ? 'B' : 'A';
 const beginning = phase === 'Return' ? result.catchSpot : result.complete ? result.catchSpot : game.start;
 const end = physicalRunEnd(game, result);
 const carrier = ['flag-guard', 'help', 'hurdle', 'strip', 'tackle', 'diving'].includes(id) || id === 'holding' && team !== owner;
 if (id === 'tackle') return end;
 // Ball-carrier acts stay on the run; blockers/non-carriers can be a few yards away (9-3, 9-4).
 const low = Math.max(result.score === 'B' && carrier ? 1 : 0, Math.min(beginning, end) - (carrier ? 0 : 5));
 const high = Math.min(result.score === 'A' && carrier ? game.length - 1 : game.length, Math.max(beginning, end) + (carrier ? 0 : 5));
 return integer(low, high, random);
}
function liveCandidates(game: Game, action: Action, result: Result, random: () => number): Foul[] {
 if (result.intrinsic) return [makeFoul(result.intrinsic, 'A', 'Running play', ['illegal-reception', 'advancement'].includes(result.intrinsic) ? game.start : result.catchSpot, game, result, random)];
 const pool: Foul[] = [];
 const add = (id: string, team: Team, phase: Phase, at?: number) => pool.push(makeFoul(id, team, phase, at ?? sampleFoulSpot(id, team, phase, game, result, random), game, result, random));
 for (const id of ['motion', 'shift', 'formation', 'participation']) add(id, 'A', 'At the snap', game.start);
 { add('equipment', 'A', 'At the snap', game.start); add('tamper', game.variant === 'Unified' ? 'A' : pick(['A', 'B'], random), 'At the snap', game.start); }
 if (action === 'Punt') {
  add('punt-procedure', 'A', 'During punt', game.start);
  if (result.owner === 'B' && result.kickEnd > game.start) add('psk-holding', 'B', 'During punt');
  if (['punt-return', 'punt-return-td', 'punt-muff-r', 'punt-muff-ground', 'punt-muff-k'].includes(result.id)) add('kci', 'A', 'During punt', result.kickEnd);
 } else if (['Pass', 'Try', 'Onside conversion'].includes(action)) {
  // A passing action can use a run on a Try, so require an actual forward-pass component.
  if (result.passCrossesLine || result.complete || ['incomplete', 'spike'].includes(result.id)) {
   add('roughing', 'B', 'Pass in flight');
  }
  if (result.passCrossesLine) { add('dpi', 'B', 'Pass in flight'); add('opi', 'A', 'Pass in flight'); }
 }
 if (game.variant === 'Unified' && !result.handoff) add('unified-rush', 'B', 'Before pass');
 const hasReturn = game.variant !== 'Unified' && result.changed && game.stage === 'Scrimmage' && (!result.label.toLowerCase().includes('touchback') || interceptionTouchback(game, result)) && !['punt-muff-ground', 'punt-out'].includes(result.id);
 const hasRun = ['run', 'sack'].includes(result.id) || result.complete && result.end > result.catchSpot || hasReturn || result.id === 'touchdown' && !result.complete || result.id === 'safety';
 if (hasRun) {
  const phase = hasReturn ? 'Return' : 'Running play'; const owner: Team = hasReturn ? 'B' : 'A'; const defense = opponent(owner);
  if (game.variant === 'Unified') { add('diving', owner, phase); add('diving', defense, phase); }
  for (const id of ['holding', 'contact']) { add(id, owner, phase); add(id, defense, phase); }
  for (const id of ['hurdle', 'interlock', 'help']) add(id, owner, phase);
  add('strip', defense, phase);
  if (!result.score && !result.safety) add('tackle', defense, phase);
  { add('flag-guard', owner, phase); add('flag-removal', defense, phase); }
 }
 // Avoid drills whose scoring exception would require declining the only live foul.
 return result.score === 'B' && result.changed ? pool.filter(f => !(f.timing === 'Live ball' && f.team === 'A' && f.phase !== 'Return')) : pool;
}
/** One report for the single pass, kick, snap violation or terminal tackle modeled in a drill.
 * Multiple participants in that event do not create independent repetitions of the event.
 */
const singleEventPenalties = new Set(['roughing', 'dpi', 'opi', 'kci', 'punt-procedure', 'unified-rush', 'tackle', 'grounding', 'illegal-forward', 'illegal-backward', 'illegal-bat', 'illegal-kick', 'advancement', 'illegal-reception', 'unified-reception', 'tamper']);
export function penaltyCanRepeat(id: string): boolean { return !singleEventPenalties.has(id); }
const foulConflict = (a: string, b: string) => a === 'motion' && b === 'shift' || a === 'shift' && b === 'motion' || a === 'dpi' && b === 'opi' || a === 'opi' && b === 'dpi';
function makeCoreFouls(game: Game, action: Action, result: Result, amount: 1 | 2, random: () => number): Foul[] {
 const before = action === 'Before snap';
 if (before) {
  const id = pick(['false-start', 'illegal-snap', 'delay', 'encroachment', 'repeated-encroachment', 'disconcerting', 'substitution', 'equipment'], random);
  if (id === 'false-start' && game.seconds < 120 && ['2nd', '4th'].includes(game.period) && random() < 0.35) result.timeIntent = 'Consume';
  const first = makeFoul(id, ['encroachment', 'repeated-encroachment', 'disconcerting'].includes(id) ? 'B' : 'A', 'Before snap', game.start, game, result, random);
  return [first];
 }
 if (amount === 2 && !result.intrinsic && random() < 0.12) {
  const team = pick(['A', 'B'] as const, random);
  return [makeFoul('unsportsmanlike', team, 'After play', result.end, game, result, random), makeFoul(pick(['late-contact', 'fighting'], random), opponent(team), 'After play', result.end, game, result, random)];
 }
 const pool = liveCandidates(game, action, result, random); const first = pick(pool, random);
 if (amount === 1) return [first];
 if (['dpi', 'opi'].includes(first.id) && random() < 0.2) {
  first.name = `Intentional ${first.name.toLowerCase()}`;
  const additional = makeFoul('unsportsmanlike', first.team, 'During down', first.spot, game, result, random);
  additional.linkedTo = first.id; additional.number = first.number; additional.rule = '7-10-3';
  return [first, additional];
 }
 if (result.intrinsic || random() < 0.45) return [first, makeFoul(pick(['unsportsmanlike', 'late-contact', 'fighting', 'official-contact', 'illegal-equipment'], random), pick(['A', 'B'], random), 'After play', result.end, game, result, random)];
 const compatible = pool.filter(f => !foulConflict(f.id, first.id) && f.id !== first.id && f.special !== 'tamper' && first.special !== 'tamper' && !(f.phase === 'At the snap' && first.phase === 'At the snap'));
 if (!compatible.length) return [first, makeFoul('unsportsmanlike', opponent(first.team), 'After play', result.end, game, result, random)];
 return [first, pick(compatible, random)];
}
function makeFouls(game: Game, action: Action, result: Result, filter: Filters['fouls'], random: () => number, dqDrill: boolean): Foul[] {
 const count = action === 'Before snap' ? 1 : foulCount(filter, random);
 let fouls = makeCoreFouls(game, action, result, count === 1 ? 1 : 2, random);
 while (fouls.length < count) {
  const id = pick(['unsportsmanlike', 'late-contact', 'fighting', 'official-contact', 'illegal-equipment'], random);
  fouls.push(makeFoul(id, pick(['A', 'B'], random), action === 'Before snap' ? 'Before snap' : ['unsportsmanlike', 'illegal-equipment'].includes(id) && random() < 0.5 ? 'During down' : 'After play', result.end, game, result, random));
 }
 // A single play-level gate controls DQ frequency, independently of foul count.
 if (dqDrill) {
  while (fouls.some(f => !!f.linkedTo)) fouls = makeCoreFouls(game, action, result, count === 1 ? 1 : 2, random);
  while (fouls.length < count) fouls.push(makeFoul('unsportsmanlike', pick(['A', 'B'], random), action === 'Before snap' ? 'Before snap' : 'After play', result.end, game, result, random));
  if (!fouls.some(f => f.disqualified)) fouls[count - 1] = makeFoul('fighting', pick(['A', 'B'], random), action === 'Before snap' ? 'Before snap' : 'After play', result.end, game, result, random);
 } else fouls = fouls.map(f => !f.disqualified ? f : makeFoul(f.id === 'tamper' ? 'equipment' : f.id === 'tackle' ? 'contact' : 'late-contact', f.team, f.phase, f.spot, game, result, random));
 const numbers = new Set<string>();
 for (const f of fouls) {
  if (!f.linkedTo) while (numbers.has(`${f.team}:${f.number}`)) f.number = f.number % 99 + 1;
  numbers.add(`${f.team}:${f.number}`); f.name = penaltyTitleCase(f.name);
 }
 // All reports start accepted. Enforcement alone chooses among competing live fouls.
 return fouls;
}
/** Build distinct compatible reports without silently filling spare slots with dead fouls. */
function makeLiveFouls(game: Game, action: Action, result: Result, count: number, random: () => number): Foul[] | null {
 const pool = liveCandidates(game, action, result, random).filter(f => f.timing === 'Live ball' && !f.disqualified);
 const selected: Foul[] = [];
 while (selected.length < count) {
  const compatible = pool.filter(f => !selected.some(other => foulConflict(other.id, f.id) || other.id === f.id || other.phase === 'At the snap' && f.phase === 'At the snap'));
  if (!compatible.length) return null;
  selected.push(pick(compatible, random));
 }
 return selected;
}
function cancelDeadBallTens(fouls: Foul[]): void {
 const a = fouls.filter(f => f.team === 'A' && f.yards === 10 && f.status === 'Accepted');
 const b = fouls.filter(f => f.team === 'B' && f.yards === 10 && f.status === 'Accepted');
 for (let i = 0; i < Math.min(a.length, b.length); i++) { a[i].status = 'Cancelled'; b[i].status = 'Cancelled'; }
}
/** Pure enforcement of structured components; no narrative text is parsed. */
export function enforce(game: Game, result: Result, fouls: Foul[]): Enforcement {
 // A team with clean hands may keep possession by declining every opponent live foul, even with 3–4 reports.
 const liveReports = fouls.filter(f => f.timing === 'Live ball' && f.status === 'Accepted');
 const receiving = liveReports.filter(f => f.team === 'B');
 if (game.variant !== 'Unified' && game.stage === 'Scrimmage' && result.changed && receiving.length && liveReports.some(f => f.team === 'A') && receiving.every(f => f.phase === 'Return' || f.special === 'psk')) {
  const kept = structuredClone(fouls);
  kept.filter(f => f.timing === 'Live ball' && f.team === 'A' && f.status === 'Accepted').forEach(f => f.status = 'Declined');
  const candidate = enforce(game, result, kept);
  // Keep the offset option when accepting the return foul would concede a safety.
  if (candidate.safety !== 'A' || receiving.some(f => f.special === 'psk')) {
   fouls.forEach((f, i) => Object.assign(f, kept[i]));
   return { ...candidate, label: 'Clean hands · opponent’s penalties declined' };
  }
 }
 const choices = fouls.filter(f => f.timing === 'Live ball' && f.status === 'Accepted');
 if (choices.length < 2 || choices.some(f => f.team !== choices[0].team)) return enforceChoice(game, result, fouls);
 const offended = opponent(choices[0].team);
 // Compare actual outcomes, including half-distance, down effects and possession, before yardage.
 const value = (e: Enforcement) => {
  const points = (e.score ? (game.stage === 'Try' ? game.tryPoints : 6) * (e.score === offended ? 1 : -1) : 0) + (e.safety ? 2 * (e.safety === offended ? 1 : -1) : 0);
  const owns = e.owner === offended;
  const newSeries = e.down === 1;
  return [points, Number(owns), Number(owns ? newSeries : !newSeries), owns ? -e.down : e.down, offended === 'A' ? e.spot : game.length - e.spot];
 };
 let best = choices[0]; let bestValue = value(enforceChoice(game, result, structuredClone(fouls), fouls.indexOf(best)));
 for (const f of choices.slice(1)) {
  const next = value(enforceChoice(game, result, structuredClone(fouls), fouls.indexOf(f)));
  const difference = next.findIndex((n, i) => n !== bestValue[i]);
  if (difference >= 0 && next[difference] > bestValue[difference]) { best = f; bestValue = next; }
 }
 return enforceChoice(game, result, fouls, fouls.indexOf(best));
}
function enforceChoice(game: Game, result: Result, fouls: Foul[], choice?: number): Enforcement {
 if (game.variant === 'Unified') return enforceUnified(game, result, fouls, choice);
 const { length } = game; const attempt = isAttempt(game);
 let owner = result.owner, at = result.end, target = game.target, down = game.down + 1;
 let score = result.score, safety = result.safety;
 let label = fouls.length && fouls.every(f => f.status === 'Declined') ? 'Penalties declined · play stands' : 'Play stands'; let auto = false; let replay = false; let firstSeries = result.newSeries;
 let carry: 'Try' | 'Next possession' | null = null;
 let attemptEnded = false;
 for (const f of fouls) if (f.status === 'Declined') f.effectiveYards = 0;
 const live = fouls.filter(f => f.timing === 'Live ball' && f.status === 'Accepted');
 const before = fouls.filter(f => f.phase === 'Before snap');
 if (before.length) { down = game.down; replay = true; if (fouls.every(f => f.status === 'Declined')) label = 'Penalties declined · no snap'; }
 cancelDeadBallTens(before);
 if (before.length && before.every(f => f.status === 'Cancelled')) label = 'Dead-ball penalties cancel · no snap';
 const dead = fouls.filter(f => f.timing === 'Dead ball' && f.phase !== 'Before snap').sort((a, b) => Number(a.phase === 'After play') - Number(b.phase === 'After play'));
 let active = [...live];
 if (active.some(f => f.team === 'A') && active.some(f => f.team === 'B')) {
  active.forEach(f => f.status = 'Offset'); label = 'Live-ball penalties offset · replay down';
  owner = 'A'; at = game.start; down = game.down; score = null; safety = null; firstSeries = false; replay = true;
 } else if (active.length) {
  const accepted = choice === undefined ? active[0] : fouls[choice];
  for (const foul of active) if (foul !== accepted) foul.status = 'Declined';
  const f = accepted;
  if (label === 'Play stands') label = live.length > 1 ? `One live penalty chosen · ${f.name}` : 'Penalty accepted';
  if (result.score && f.team !== result.score && !(result.changed && f.phase !== 'Return')) {
   carry = attempt ? 'Next possession' : 'Try'; label = 'Score stands · penalty carries';
  } else if (result.score === 'B' && result.changed && f.team === 'A' && f.phase !== 'Return') {
   f.status = 'Declined'; label = 'Penalty declined · return touchdown stands';
  } else {
   score = null; safety = null;
   if (result.score && game.stage === 'Scrimmage') label = 'No touchdown · scoring-team penalty accepted';
   at = penalize(f.base, f.yards, f.team === 'A', length);
   owner = f.phase === 'Return' || f.special === 'psk' || f.special === 'kci' && f.baseLabel.startsWith('Spot') || f.special === 'kick-option' && f.baseLabel.startsWith('Succeeding') ? 'B' : 'A';
   firstSeries = owner === 'B';
   if (f.special === 'tamper') { owner = 'A'; at = penalize(game.start, f.yards, f.team === 'A', length); firstSeries = false; }
   auto = f.automaticFirst; replay = !f.lossOfDown; down = game.down + (f.lossOfDown ? 1 : 0);
   if (game.stage === 'Onside conversion' && f.team === 'A') { down = game.down + 1; replay = false; f.lossOfDown = true; if (!f.signals.includes(9)) f.signals.push(9); }
   if (f.base === 0 && f.team === 'A' && f.possessionAtFoul === 'A') { safety = 'B'; label = 'Accepted foul in A’s end zone · safety'; }
   if (f.base === length && f.team === 'B' && f.possessionAtFoul === 'B') { safety = 'A'; label = 'Accepted foul in B’s end zone · safety'; }
  }
 }
 for (const f of before) {
  if (f.status !== 'Accepted') continue;
  f.base = before.indexOf(f) === 0 ? game.start : at; f.baseLabel = 'Succeeding spot';
  const next = penalize(f.base, f.yards, f.team === 'A', length); f.effectiveYards = Math.abs(next - f.base); at = next;
  if (at >= game.target) auto = true;
  owner = 'A'; down = game.down; replay = true; firstSeries = false; label = 'Dead-ball enforcement · no snap';
 }
 const carryPenalty = carry ? live.find(f => f.status === 'Accepted') : undefined;
 if (score) {
  if (game.stage === 'Onside conversion') { owner = 'A'; at = 30; score = null; firstSeries = true; label = 'Onside conversion good · possession retained'; }
  else if (attempt) { owner = 'B'; at = game.stage === 'Overtime' ? 10 : length - 14; firstSeries = true; attemptEnded = true; label = `${game.tryPoints}-point attempt good`; }
  else { owner = score; at = owner === 'A' ? length - [0, 3, 10, 20][game.tryPoints] : [0, 3, 10, 20][game.tryPoints]; carry = 'Try'; label = 'Touchdown · Try next'; }
 }
 if (carryPenalty && carry) {
  carryPenalty.base = at; carryPenalty.baseLabel = carry === 'Try' ? 'Try spot' : 'Succeeding spot';
  const next = penalize(at, carryPenalty.yards, carryPenalty.team === 'A', length); carryPenalty.effectiveYards = Math.abs(next - at); at = next;
 }
 if (attempt && !result.score && !replay || game.stage === 'Onside conversion' && live.some(f => f.team === 'A' && f.status === 'Accepted') || attempt && !score && !replay && game.stage !== 'Onside conversion') {
  owner = 'B'; at = game.stage === 'Onside conversion' ? 30 : game.stage === 'Overtime' ? 10 : length - 14;
  down = 1; firstSeries = true; attemptEnded = true;
  label = game.stage === 'Onside conversion' ? 'Onside conversion fails · B possession' : game.stage === 'Overtime' ? 'Overtime attempt over' : 'Try over · no score';
 }
 if (game.stage === 'Overtime' && result.owner === 'B' && !replay && !live.some(f => f.status === 'Accepted' && f.phase !== 'Return')) {
  owner = 'B'; at = 10; down = 1; firstSeries = true; label = 'B possession · overtime drive ends';
 }
 if (attempt && safety) { safety = null; score = null; owner = 'B'; at = length - 14; firstSeries = true; attemptEnded = true; label = 'Attempt over · no points for B'; }
 if (safety) { owner = safety; at = owner === 'A' ? 30 : length - 30; firstSeries = true; down = 1; label = `Safety · 2 points for ${safety}`; }
 // Determine the earned series/turnover before dead-ball penalties, retaining it after a backward mark-off.
 const earned = firstSeries || auto || owner === 'A' && at >= game.target;
 if (!score && !safety && !attempt && !earned && down > 4) { owner = 'B'; down = 1; firstSeries = true; label = game.stage === 'Overtime' ? 'Overtime drive over · B possession next' : 'Turnover on downs'; if (game.stage === 'Overtime') at = 10; }
 else firstSeries = earned;
 cancelDeadBallTens(dead);
 for (const f of dead) {
  if (f.status !== 'Accepted') continue;
  f.base = at; f.baseLabel = score && !attempt ? 'Try spot' : 'Succeeding spot';
  const next = penalize(at, f.yards, f.team === 'A', length); f.effectiveYards = Math.abs(next - at); at = next;
 }
 const coStatus = game.coStatus ? owner === 'B' || result.id === 'airborne-fumble' && result.changed && owner === 'A' && result.catchSpot > game.start ? 'Open' : result.intrinsic === 'illegal-reception' ? 'Closed' : result.complete && result.coPair === 'man-man' ? 'Closed' : result.complete && result.end > game.start ? 'Open' : game.coStatus : null;
 const restart = clockRestart(game, result, fouls, !!safety);
 if (attempt && replay && !score) return { label, next: `${game.stage === 'Onside conversion' ? 'Replay conversion' : `Replay ${game.tryPoints}-point attempt`} · ${field(game, at)}`, spot: at, owner: 'A', down: game.down, target: length, score, safety, restart, coStatus };
 if (score && !attempt) return { label, next: `${game.tryPoints}-point Try · ${field(game, at)}`, spot: at, owner, down: 1, target: owner === 'A' ? length : 0, score, safety, restart, coStatus };
 if (firstSeries || owner === 'A' && at >= game.target || attemptEnded) { down = 1; target = game.stage === 'Overtime' ? owner === 'A' ? length : 0 : targetFor(owner, at, length); }
 return { label, next: seriesLabel(owner, at, down, target, length), spot: at, owner, down, target, score, safety, restart, coStatus };
}
function clockRestart(game: Game, result: Result, fouls: Foul[], safety: boolean) {
 if (game.stage === 'Overtime') return 'Untimed';
 const late = ['2nd', '4th'].includes(game.period) && game.seconds <= 120;
 if (isAttempt(game) && late) return 'Snap · after untimed attempt';
 if (fouls.some(f => f.id === 'delay' && f.status === 'Accepted')) return 'Snap';
 if (result.timeIntent === 'Conserve' || result.id === 'illegal-backward' && game.variant !== 'Unified') return 'Ready for Play';
 if (result.timeIntent === 'Consume') return 'Snap';
 if (!late) return 'Running clock · ready after official timeout';
 if (fouls.length) return 'Snap · offended team elects';
 if (result.outOfBounds || result.score || result.changed || safety || ['incomplete', 'spike'].includes(result.id)) return 'Snap';
 if (result.end >= game.target) return 'Ready · new series';
 return 'Keep running';
}
export function variantKey(play: Omit<GeneratedPlay, 'key'>): string {
 const value = JSON.stringify([play.game.variant, play.game.division, play.game.stage, play.game.period, play.game.down, play.game.start, play.game.target, play.game.tryPoints, play.game.coStatus, play.action, play.result.id, play.result.end, play.result.catchSpot, play.result.outOfBounds, play.result.coPair, play.result.passerGender, play.result.receiverGender, play.result.unifiedPair, play.enforcement.restart, play.fouls.map(f => [f.id, f.team, f.phase, f.spot, f.baseLabel, f.status])]);
 const digest = [2166136261, 2246822507, 3266489909, 668265263].map(seed => { let hash = seed; for (let i = 0; i < value.length; i++) hash = Math.imul(hash ^ value.charCodeAt(i), 16777619); return (hash >>> 0).toString(16).padStart(8, '0'); }).join('');
 return `p3:${digest}`;
}
/** Variant eligibility is shared by the generator and the penalty picker. */
export function penaltyAvailable(id: string, variant: NonNullable<Filters['variant']>): boolean {
 if (!definitions.has(id)) return false;
 if (variant === 'Random') return true;
 if (variant === 'Unified') return !['psk-holding', 'kci', 'punt-procedure', 'illegal-reception', 'illegal-bat', 'illegal-kick', 'illegal-forward'].includes(id);
 if (['unified-rush', 'unified-reception', 'diving'].includes(id)) return false;
 return variant === 'Co-Rec' || !['illegal-reception', 'advancement'].includes(id);
}
export function penaltyOptionLabel(id: string): string {
 return (definitions.get(id)?.name ?? id).replace(/^Personal Foul · /i, '').replace(/ · Receiving Team$/i, '');
}
export function penaltyGroups() {
 const groups = new Map<string, { id: string; label: string; ids: string[]; rules: string }>();
 for (const f of foulDefinitions) {
  const label = penaltyOptionLabel(f.id);
  const rule = ['unified-rush', 'unified-reception', 'diving'].includes(f.id) ? 'Unified' : ['illegal-reception', 'advancement'].includes(f.id) ? 'Co-Rec' : 'Traditional';
  const group = groups.get(label);
  if (group) { group.ids.push(f.id); if (!group.rules.includes(rule)) group.rules += ' · ' + rule; }
  else groups.set(label, { id: f.id, label, ids: [f.id], rules: rule });
 }
 return [...groups.values()].sort((a, b) => a.label.localeCompare(b.label));
}
const beforeOnlyPenalties = new Set(['false-start', 'illegal-snap', 'delay', 'encroachment', 'repeated-encroachment', 'disconcerting', 'substitution']);
function selectedFouls(game: Game, action: Action, result: Result, count: number, selected: ReadonlySet<string>, random: () => number, required: Foul[] = []): Foul[] | null {
 const deadIds = ['unsportsmanlike', 'illegal-equipment', 'official-contact', 'late-contact', 'fighting', 'equipment'];
 let pool: Foul[];
 if (action === 'Before snap') {
  if (count !== 1) return null;
  pool = [...beforeOnlyPenalties, ...deadIds].filter(id => selected.has(id)).map(id => makeFoul(id, beforeOnlyPenalties.has(id) ? ['encroachment', 'repeated-encroachment', 'disconcerting'].includes(id) ? 'B' : 'A' : pick(['A', 'B'], random), 'Before snap', game.start, game, result, random));
 } else {
  if (result.intrinsic && !selected.has(result.intrinsic)) return null;
  pool = liveCandidates(game, action, result, random).filter(f => selected.has(f.id));
  for (const id of deadIds.filter(id => selected.has(id))) for (const team of ['A', 'B'] as const) pool.push(makeFoul(id, team, 'After play', result.end, game, result, random));
 }
 if (!pool.length) return null;
 const reports: Foul[] = [...required];
 if (result.intrinsic) {
  const intrinsic = pool.find(f => f.id === result.intrinsic && f.timing === 'Live ball');
  if (!intrinsic) return null;
  reports.push({ ...intrinsic, signals: [...intrinsic.signals] });
 }
 while (reports.length < count) {
  const compatible = pool.filter(f => !reports.some(other => foulConflict(other.id, f.id) || !penaltyCanRepeat(f.id) && other.id === f.id || other.phase === 'At the snap' && f.phase === 'At the snap'));
  if (!compatible.length) return null;
  const f = pick(compatible, random);
  const report = makeFoul(f.id, f.team, f.phase, sampleFoulSpot(f.id, f.team, f.phase, game, result, random), game, result, random);
  while (reports.some(other => other.team === report.team && other.number === report.number)) report.number = report.number % 99 + 1;
  reports.push(report);
 }
 return reports;
}
/** A/K fouls before the turnover; B/R fouls on its return or under PSK. */
function possessionChangeFouls(game: Game, action: Action, result: Result, count: number, random: () => number): Foul[] | null {
 const pool = liveCandidates(game, action, result, random).filter(f => f.timing === 'Live ball' && !f.disqualified);
 const before = pool.filter(f => f.team === 'A' && f.phase !== 'Return');
 const after = pool.filter(f => f.team === 'B' && f.phase === 'Return');
 const psk = pool.filter(f => f.special === 'psk');
 if (!before.length || !after.length) return null;
 const reports = [pick(before, random), pick(psk.length && random() < .25 ? psk : after, random)];
 const chosen = selectedFouls(game, action, result, count, new Set(pool.map(f => f.id)), random, reports);
 if (!chosen || chosen.some(f => f.timing !== 'Live ball' || f.disqualified)) return null;
 // Keep this drill focused on clean hands; B must not also foul before gaining possession.
 if (chosen.some(f => f.team === 'B' && f.phase !== 'Return' && f.special !== 'psk')) return null;
 return chosen;
}
export function generatePlay(filters: Filters = {}, seen: ReadonlySet<string> = new Set(), random = Math.random): GeneratedPlay | null {
 if (filters.down === 'Try' || filters.down === 'Onside conversion') {
  if (filters.action === 'Punt') return null;
  const style = ['Pass', 'Run', 'Before snap', 'Simultaneous w/ Snap'].includes(filters.action ?? '') ? filters.action as Filters['attemptPlay'] : undefined;
  return generatePlay({ ...filters, down: 'Any', action: filters.down, attemptPlay: style }, seen, random);
 }
 if (filters.period === 'Overtime' && (filters.variant === 'Unified' || filters.clock && filters.clock !== 'Random' || ['Punt', 'Try', 'Onside conversion'].includes(filters.action ?? ''))) return null;
 if (filters.period && filters.period !== 'Overtime' && filters.clock === '2-Minute Mechanics' && !['2nd', '4th'].includes(filters.period)) return null;
 if (filters.period && filters.action === 'Onside conversion' && !['3rd', '4th'].includes(filters.period)) return null;
 const snapOnly = filters.action === 'Simultaneous w/ Snap' || filters.attemptPlay === 'Simultaneous w/ Snap';
 const selected = filters.penalties?.length ? new Set(filters.penalties) : null;
 if (selected && [...selected].some(id => !definitions.has(id))) return null;
 const requested = filters.variant === "Men's/Women's" ? 'Traditional' : filters.variant ?? 'Traditional';
 const eligible = variants.filter(v => (filters.period !== 'Overtime' || v !== 'Unified') && (!filters.action || filters.action === 'Any' || availableActions(v).includes(filters.action)) && (!selected || [...selected].some(id => penaltyAvailable(id, v))));
 if (!eligible.length) return null;
 const variant: Variant = requested === 'Random' ? pick(eligible, random) : requested;
 if (selected && ![...selected].some(id => penaltyAvailable(id, variant))) return null;
 if (filters.down && filters.down !== 'Any' && ![1, 2, 3, 4].includes(filters.down)) return null;
 if (filters.down && filters.down !== 'Any' && filters.down !== 1 && ['Try', 'Onside conversion'].includes(filters.action ?? '')) return null;
 const onlyBefore = selected && [...selected].every(id => beforeOnlyPenalties.has(id));
 if (onlyBefore && (filters.attemptPlay && filters.attemptPlay !== 'Before snap' || filters.action && !['Any', 'Before snap', 'Try', 'Onside conversion'].includes(filters.action))) return null;
 const preSnap = filters.action === 'Before snap' || filters.attemptPlay === 'Before snap' || onlyBefore;
 if (onlyBefore && filters.fouls && !['One', 'Random'].includes(filters.fouls)) return null;
 if (filters.action && filters.action !== 'Any' && !availableActions(variant).includes(filters.action)) return null;
 if (!variants.includes(variant) || filters.period === 'Overtime' && variant === 'Unified') return null;
 if ((preSnap || snapOnly) && filters.fouls && !['One', 'Random'].includes(filters.fouls)) return null;
 const singleOnly = selected && [...selected].every(id => !penaltyCanRepeat(id));
 const count = preSnap || snapOnly || singleOnly && (!filters.fouls || filters.fouls === 'Random') ? 1 : foulCount(filters.fouls, random);
 const includeDead = preSnap || !snapOnly && random() < 0.2;
 // Keep the existing five-percent DQ frequency within the twenty-percent dead-foul mix.
 const dqDrill = filters.action !== 'Before snap' && includeDead && random() < 0.25;
 const crossPossession = filters.period !== 'Overtime' && !selected && !includeDead && count >= 2 && variant !== 'Unified' && !preSnap && !snapOnly && (!filters.action || ['Any', 'Pass', 'Run', 'Punt'].includes(filters.action)) && random() < .45;
 for (let attempt = 0; attempt < (selected ? 1000 : 250); attempt++) {
  const generated = makeGame({ ...filters, variant, action: crossPossession ? filters.action && filters.action !== 'Any' ? filters.action : pick(['Pass', 'Run', 'Punt'] as const, random) : ['Try', 'Onside conversion'].includes(filters.action ?? '') ? filters.action : preSnap ? 'Before snap' : snapOnly ? 'Any' : filters.action }, random, count, dqDrill || !includeDead);
  const game = generated.game;
  const action = preSnap ? 'Before snap' : filters.attemptPlay === 'Pass' || filters.attemptPlay === 'Run' ? filters.attemptPlay : generated.action;
  if (filters.down && filters.down !== 'Any' && game.down !== filters.down) continue;
  if (crossPossession && game.stage !== 'Scrimmage') continue;
  let result = makeResult(game, action, random);
  if (crossPossession && (!result.changed || result.owner !== 'B' || result.score || result.safety || result.intrinsic || ['punt-muff-ground', 'punt-out'].includes(result.id) || result.label.toLowerCase().includes('touchback'))) continue;
  while (!selected && dqDrill && result.intrinsic) result = makeResult(game, action, random);
  if (!selected && includeDead && count === 1 && result.intrinsic) continue;
  if (snapOnly && result.intrinsic) continue;
  const snapPool = snapOnly ? liveCandidates(game, action, result, random).filter(f => f.phase === 'At the snap' && (!selected || selected.has(f.id)) && (selected || !f.disqualified)) : [];
  const fouls = snapOnly ? snapPool.length ? [pick(snapPool, random)] : null : crossPossession ? possessionChangeFouls(game, action, result, count, random) : selected ? selectedFouls(game, action, result, count, selected, random) : includeDead ? makeFouls(game, action, result, (['', 'One', 'Two', 'Three', 'Four'] as const)[count] as Filters['fouls'], random, dqDrill) : makeLiveFouls(game, action, result, count, random);
  if (!fouls) continue;
  if (!selected && includeDead && !fouls.some(f => f.timing === 'Dead ball')) fouls[fouls.length - 1] = makeFoul('unsportsmanlike', pick(['A', 'B'], random), 'After play', result.end, game, result, random);
  for (let index = 0; index < fouls.length; index++) {
   const f = fouls[index];
   if (f.timing === 'Dead ball' && f.phase !== 'Before snap' && !f.linkedTo) {
    const updated = makeFoul(f.id, f.team, f.phase, sampleFoulSpot(f.id, f.team, f.phase, game, result, random), game, result, random);
    fouls[index] = { ...updated, number: f.number };
   }
  }
  const enforcement = enforce(game, result, fouls);
  for (const f of fouls) if (f.status !== 'Accepted') f.effectiveYards = 0;
  const play = { game, action, result, fouls, enforcement }; const key = variantKey(play);
  if (!seen.has(key)) return { ...play, key };
 }
 return null;
}
export function downLabel(game: Game, action?: Action) { return isAttempt(game) ? game.stage === 'Onside conversion' ? 'Onside Conversion' : `Try for ${game.tryPoints}` : `${['', '1st', '2nd', '3rd', '4th'][game.down]} Down${game.down === 4 && action === 'Punt' ? ' (Punt)' : ''}`; }
export function foulOn(f: Foul, action: Action) { return `${action === 'Punt' ? f.team === 'A' ? 'Kicking Team' : 'Receiving Team' : f.team === 'A' ? 'Offense' : 'Defense'}${f.disqualified ? ` #${f.number}` : ''}`; }
export function ballStatus(f: Foul): string { return f.id === 'punt-procedure' ? 'Before the Punt' : ['illegal-bat', 'illegal-kick'].includes(f.id) ? 'Loose Ball' : ['grounding', 'illegal-forward', 'illegal-backward'].includes(f.id) ? 'Loose Ball' : f.phase === 'Before snap' || f.phase === 'After play' || f.phase === 'During down' ? 'Ball Dead' : f.phase === 'Return' ? 'After Possession Change' : f.phase === 'During punt' ? 'Kick in Flight' : f.phase === 'Pass in flight' ? 'Loose Ball' : f.phase === 'At the snap' ? 'Simultaneous w/ Snap' : 'Running'; }

export { makeFoul as createFoul };
/** Display each action/result fact once; event chips carry only extra information. */
export function summarizePlay(play: GeneratedPlay): { title: string; details: string[] } {
 const { game: g, result: r } = play;
 const at = (position: number) => spot(position, play.action === 'Punt' ? 'K' : 'A', play.action === 'Punt' ? 'R' : 'B', g.length);
 const roles = r.unifiedPair ? [r.unifiedPair] : g.variant === 'Unified' && play.action === 'Run' ? ['Direct Handoff to Runner'] : [];
 let title = r.label; let details: string[] = [];
 if (r.id === 'sack') title = `Sacked at ${at(r.end)}`;
 else if (r.id === 'run' || r.id === 'complete') {
  title = `${r.complete ? 'Completed Pass · ' : 'Running · '}${r.outOfBounds ? 'Out of Bounds' : 'Deflagged'} at ${at(r.end)}`;
  details = r.complete || g.variant === 'Unified' ? roles : g.coStatus ? ['Woman Carries Ball'] : [];
 } else if (r.id === 'no-snap') title = 'Ball Remains Dead';
 else if (r.id === 'incomplete') title = 'Incomplete Pass';
 else if (r.id === 'spike') { title = 'Incomplete · Legal Spike'; details = ['Immediate Snap-to-Spike', 'No Yardage Avoidance']; }
 else if (r.id === 'touchdown') { title = isAttempt(g) ? g.stage === 'Onside conversion' ? 'Successful Conversion' : `${g.tryPoints}-Point Attempt Good` : 'Touchdown · A'; details = roles; }
 else if (r.id === 'grounding') title = 'Incomplete Pass';
 else if (r.id === 'illegal-forward') { title = 'Incomplete Pass'; details = [`Release: ${at(r.catchSpot)}`]; }
 else if (r.id === 'illegal-reception') { title = `Man-to-Man Completion · Deflagged at ${at(r.end)}`; }
 else if (r.id.startsWith('unified-')) { title = r.label; details = [`At ${at(r.end)}`]; }
 else if (r.id === 'illegal-backward') { title = 'Backward Pass Out of Bounds'; details = [`Release: ${at(r.catchSpot)}`, 'To Conserve Time']; }
 else if (r.id === 'illegal-bat' || r.id === 'illegal-kick') { title = 'Loose Ball Grounded'; details = []; }
 else if (r.id === 'advancement') { title = 'Runner Crosses Scrimmage Line'; details = ['Man Carries Ball', 'No Prior Legal Pass or Touch Beyond Line']; }
 else if (r.id === 'interception' || r.id === 'airborne-fumble') {
  title = r.score === 'B' ? `${r.id === 'interception' ? 'Interception' : 'Fumble'} Return Touchdown · B` : r.catchSpot === g.length ? 'Interception · Touchback' : g.variant === 'Unified' || g.stage !== 'Scrimmage' ? 'B Possession · No Return' : `${r.id === 'interception' ? 'Interception' : 'Airborne Fumble Intercepted'} · B`;
  details = r.catchSpot === g.length ? [] : [`B Catch: ${at(r.catchSpot)}`, ...(g.variant !== 'Unified' && g.stage === 'Scrimmage' && !r.score ? [`Return Ends: ${at(r.end)}`] : [])];
 } else if (r.id === 'fumble' || r.id === 'backward') {
  title = r.safety ? 'Safety · B' : r.changed ? 'Touchback · B' : `${r.id === 'fumble' ? 'Fumble' : 'Backward Pass'} · Dead at ${at(r.end)}`;
  details = r.catchSpot !== r.end ? [`${r.id === 'fumble' ? 'Lost' : 'Passed'} at ${at(r.catchSpot)}`] : [];
 } else if (r.id === 'safety') title = 'Safety · B';
 else if (r.id === 'punt-touchback') title = 'Touchback';
 else if (r.id === 'punt-out') title = `Out of Bounds at ${at(r.end)}`;
 else if (r.id === 'punt-muff-ground') title = `R Muff · Grounded at ${at(r.end)}`;
 else if (r.id === 'punt-muff-k') { title = `R Muff · K Catch at ${at(r.end)}`; details = ['No Advance']; }
 else if (r.id === 'punt-blocked') { title = 'Blocked · K Catch Behind Line'; details = [`Deflagged at ${at(r.end)}`]; }
 else if (r.id === 'punt-return-td') { title = 'Return Touchdown · R'; details = [`R Catch: ${at(r.catchSpot)}`]; }
 else if (r.id === 'punt-return' || r.id === 'punt-muff-r') { title = `Returned from ${at(r.catchSpot)} to ${at(r.end)}`; details = [r.id === 'punt-muff-r' ? 'R Muff, then Airborne Catch · Deflagged' : 'Deflagged']; }
 if (r.timeIntent) details.push(`To ${r.timeIntent} Time`);
 return { title, details };
}

/** Spoken order follows officials manual pp. 113–114; report facts stay in the foul rows. */
export function announcement(play: GeneratedPlay): string[] {
 const { game: g, result: r, fouls, enforcement: e, action } = play;
 const role = (f: Foul) => foulOn({ ...f, disqualified: false }, action).toLowerCase();
 const lines: string[] = [];
 const resultLine = announcementResult(play);
 if (resultLine) lines.push(resultLine);
 if (fouls.length > 1) {
  const a = fouls.filter(f => f.team === 'A').length, b = fouls.length - a;
  const aRole = action === 'Punt' ? 'kicking team' : 'offense', bRole = action === 'Punt' ? 'receiving team' : 'defense';
  lines.push(`There are multiple fouls on the play, ${a && b ? a === b ? `${a} on each team` : `${a} on the ${aRole}, ${b} on the ${bRole}` : fouls.length === 2 ? `Both by the ${a ? aRole : bRole}` : `All ${fouls.length} by the ${a ? aRole : bRole}`}.`);
 }
 const ordered = announcementFouls(fouls);
 const contexts = announcementContexts(play);
 const hasDeclined = fouls.some(f => f.status === 'Declined');
 for (const [index, f] of ordered.entries()) {
  const context = contexts[index] ? `${contexts[index]}, ` : '';
  const safetyEnforcement = f.status === 'Accepted' && f.timing === 'Live ball' && !!e.safety && f.base === (f.team === 'A' ? 0 : g.length) && f.team !== e.safety;
  const yardage = safetyEnforcement ? 'by rule, this is a safety' : f.effectiveYards < f.yards ? 'half the distance to the goal' : `${f.yards}-yard penalty`;
  const disposition = f.status === 'Declined' ? 'that penalty is declined' : f.status === 'Offset' && f.timing === 'Live ball' ? '' : f.status === 'Cancelled' ? `${f.yards}-yard penalty` : `${hasDeclined ? 'That penalty is accepted' + (yardage ? '. ' : '') : ''}${yardage}`;
  const name = f.timing === 'Dead ball' ? f.name : f.name.replace(/^Personal Foul · /i, '');
  lines.push(`${context}${name}, ${role(f)}${f.disqualified ? `, number ${f.number}` : ''}${disposition ? `, ${disposition}` : ''}.${f.disqualified ? ` #${f.number} is disqualified.` : ''}`);
 }
 const accepted = fouls.filter(f => f.status === 'Accepted');
 const offsets = fouls.some(f => f.status === 'Offset');
 lines.push(...announcementOutcomes(play));
 const downStart = lines.length;
 const ordinal = ['', '1st', '2nd', '3rd', '4th'][e.down];
 if (e.score && ['Scrimmage', 'Overtime'].includes(g.stage)) lines.push(`Try for ${g.tryPoints}.`);
 else if (e.safety) lines.push('Two points. First down.');
 else if (e.label === 'Turnover on downs') lines.push(accepted.some(f => f.lossOfDown) ? 'Resulting in a turnover on downs.' : 'Turnover on downs.');
 else if (g.stage === 'Try') lines.push(offsets || !e.score && e.owner === 'A' ? `Replay Try for ${g.tryPoints}.` : 'First down.');
 else if (g.stage === 'Onside conversion') lines.push(offsets || e.owner === 'A' && !r.score ? 'Replay the Onside Conversion.' : 'First down.');
 else if (g.stage === 'Overtime' && e.owner === 'B') lines.push('Overtime possession ends.');
 else if (offsets) lines.push(`${e.down === 1 && (g.down !== 1 || e.target !== g.target) ? 'First down' : `Replay ${ordinal} down`}.`);
 else if (accepted.some(f => f.automaticFirst) && e.owner === 'A') lines.push('Automatic first down.');
 else if (e.owner !== 'A' || e.down === 1 && (g.down !== 1 || e.target !== g.target)) lines.push(`First down${action === 'Punt' ? `, ${e.owner === 'B' ? 'receiving team' : 'kicking team'}` : ''}.`);
 else if (accepted.some(f => f.lossOfDown)) lines.push(`${ordinal} down.`);
 else if (e.down === g.down) lines.push(`${accepted.some(f => f.timing === 'Live ball') ? 'Replay' : 'Still'} ${ordinal} down.`);
 else lines.push(`${ordinal} down.`);
 if (accepted.some(f => f.lossOfDown)) lines[downStart] = `Loss of down, ${lines[downStart].charAt(0).toLowerCase()}${lines[downStart].slice(1)}`;
 if (g.variant === 'Co-Rec' && e.coStatus) lines.push(`This down is ${e.coStatus.toLowerCase()}.`);
 if (g.stage !== 'Overtime' && ['2nd', '4th'].includes(g.period) && g.seconds <= 120) lines.push(isAttempt(g) ? 'The clock will start on the next scrimmage snap.' : `The clock will start on the ${e.restart.startsWith('Ready') ? 'ready for play' : 'snap'}.`);
 return lines.map(line => line.split(/(?<=[.!?])\s+/).map(penaltyTitleCase).join(' ').replace(/\bFor (?=\d)/g, 'for ').replace(/\b(\d+)(St|Nd|Rd|Th)\b/g, (_, number: string, suffix: string) => number + suffix.toLowerCase()));
}
export function playType(play: GeneratedPlay): string { return play.action === 'Punt' ? 'Punt' : play.game.stage === 'Try' ? `${play.game.tryPoints}-Point Try` : play.game.stage === 'Onside conversion' ? 'Onside Conversion' : play.action === 'Before snap' ? 'Pre-Snap' : 'Regular'; }

/** Supplied Unified summary pp. 95–97: 40-yard playing field, four-down series and LOS penalties. */
function enforceUnified(g: Game, r: Result, fouls: Foul[], choice?: number): Enforcement {
 let at = r.end, owner = r.owner, down = g.down + 1, target = g.target, score = r.score, safety = r.safety;
 let label = 'Play stands';
 const before = fouls.filter(f => f.phase === 'Before snap');
 const live = fouls.filter(f => f.timing === 'Live ball' && f.status === 'Accepted');
 const offset = live.some(f => f.team === 'A') && live.some(f => f.team === 'B');
 let chosen: Foul | undefined;
 if (offset) { live.forEach(f => f.status = 'Offset'); at = g.start; owner = 'A'; down = g.down; score = null; safety = null; label = 'Live-ball penalties offset'; }
 else if (live.length) {
  chosen = choice === undefined ? live[0] : fouls[choice];
  live.filter(f => f !== chosen).forEach(f => f.status = 'Declined');
  if (!(score && chosen.team !== score)) {
   at = penalize(g.start, chosen.yards, chosen.team === 'A', 40); owner = 'A'; score = null; safety = null;
   down = chosen.automaticFirst ? 1 : g.down + Number(chosen.lossOfDown); label = 'Penalty enforced';
  }
 }
 if (before.length) { at = g.start; owner = 'A'; down = g.down; label = 'No snap'; }
 cancelDeadBallTens(before);
 for (const f of before) if (f.status === 'Accepted') { f.base = at; f.baseLabel = 'Previous spot'; const next = penalize(at, f.yards, f.team === 'A', 40); f.effectiveYards = Math.abs(next - at); at = next; }
 if (!score && !safety && (down > 4 || g.stage === 'Try' && !before.length && !offset && (!chosen || chosen.lossOfDown))) { owner = 'B'; at = 35; down = 1; label = g.stage === 'Try' ? 'Try over' : 'Turnover on downs'; }
 if (score) {
  if (g.stage === 'Try') { owner = 'B'; at = 35; down = 1; label = `${g.tryPoints}-point Try good`; }
  else { owner = score; at = 40 - [0, 6, 12][g.tryPoints]; down = 1; label = 'Touchdown · Try next'; }
  if (chosen && chosen.team !== score) { chosen.base = at; chosen.baseLabel = g.stage === 'Try' ? 'Next possession' : 'Try spot'; const next = penalize(at, chosen.yards, chosen.team === 'A', 40); chosen.effectiveYards = Math.abs(next - at); at = next; }
 }
 if (safety) { owner = safety; at = 35; down = 1; label = 'Safety · next possession'; }
 if (owner === 'B' && r.changed && !chosen && !offset) { at = r.catchSpot === 40 ? 35 : r.catchSpot; down = 1; label = 'Interception · no return'; }
 if (!score && !safety && owner === 'A' && at >= target) down = 1;
 if (owner !== 'A' || score || safety || down === 1 && (chosen?.automaticFirst || at >= g.target)) target = targetFor(owner, at, 40);
 const after = fouls.filter(f => f.timing === 'Dead ball' && f.phase !== 'Before snap').sort((a, b) => Number(a.phase === 'After play') - Number(b.phase === 'After play')); cancelDeadBallTens(after);
 // Dead-ball penalties use the succeeding spot after the result of the down.
 for (const f of after) if (f.status === 'Accepted') {
  f.base = at; f.baseLabel = score && g.stage !== 'Try' ? 'Try spot' : 'Succeeding spot';
  const next = penalize(at, f.yards, f.team === 'A', 40); f.effectiveYards = Math.abs(next - at); at = next;
 }
 for (const f of fouls) if (f.status !== 'Accepted') f.effectiveYards = 0;
 if (!score && !safety && owner === 'A' && at >= target) down = 1;
 if (down === 1 && !score && !safety && (owner !== 'A' || target !== g.target || at >= target || chosen?.automaticFirst)) target = targetFor(owner, at, 40);
 return { label, next: score && g.stage !== 'Try' ? `${g.tryPoints}-point Try · ${spot(at, 'A', 'B', 40)}` : seriesLabel(owner, at, down, target, 40), spot: at, owner, down, target, score, safety, restart: clockRestart(g, r, fouls, !!safety), coStatus: null };
}
export function playSpot(play: GeneratedPlay, position: number): string { return spot(position, play.action === 'Punt' ? 'K' : 'A', play.action === 'Punt' ? 'R' : 'B', play.game.length); }
export function foulSpot(play: GeneratedPlay, foul: Foul): string {
 const names = play.action === 'Punt' ? ['K', 'R'] : ['A', 'B'];
 return foul.spot === 0 ? `${names[0]}’s End Zone` : foul.spot === play.game.length ? `${names[1]}’s End Zone` : playSpot(play, foul.spot);
}
export function nextState(play: GeneratedPlay): string { return play.action === 'Punt' ? play.enforcement.next.replace(/\bA\b/g, 'K').replace(/\bB\b/g, 'R') : play.enforcement.next; }

const phaseOrder: Record<Phase, number> = { 'Before snap': 0, 'At the snap': 1, 'Before pass': 2, 'Pass in flight': 3, 'During punt': 3, 'Running play': 4, 'Return': 5, 'During down': 4, 'After play': 6 };
export function announcementFouls(fouls: Foul[]): Foul[] {
 // Stable sorting retains report order when events share a known phase.
 return [...fouls].sort((a, b) => {
  if (a.status === 'Declined' || b.status === 'Declined') {
   if (a.status !== b.status) return a.status === 'Declined' ? -1 : 1;
   return phaseOrder[a.phase] - phaseOrder[b.phase];
  }
  const group = (f: Foul) => f.timing === 'Dead ball' ? 2 : f.team === 'A' ? 0 : 1;
  return group(a) - group(b) || phaseOrder[a.phase] - phaseOrder[b.phase];
 });
}

export function announcementSignals(play: GeneratedPlay): number[] {
 const ordered = announcementFouls(play.fouls);
 const result = announcementResult(play);
 const signals: number[] = result && /touchdown|Try is good/i.test(result) ? [5] : result && /touchback/i.test(result) ? [7] : result && /safety/i.test(result) ? [6] : [];
 for (const [index, f] of ordered.entries()) {
  // Down consequences belong to the final down announcement, after every foul.
  signals.push(...f.signals.filter(signal => ![8, 9, 47].includes(signal)));
  if (f.status === 'Declined') signals.push(10);
  if (f.disqualified) signals.push(47);
  if (f.status === 'Offset' && ordered[index + 1]?.status !== 'Offset') signals.push(10);
  if (f.status === 'Cancelled' && ordered[index + 1]?.status !== 'Cancelled') signals.push(10);
 }
 const accepted = ordered.filter(f => f.status === 'Accepted');
 if (accepted.some(f => f.lossOfDown)) signals.push(9);
 if (play.enforcement.safety && !signals.includes(6)) signals.push(6);
 const down = announcementSections(play).find(section => section.label === 'Down')?.text ?? '';
 if (/First Down|Turnover on Downs/.test(down) && !(isAttempt(play.game) && play.enforcement.owner === 'B' && !play.enforcement.score)) signals.push(8);
 if (isAttempt(play.game) && !ordered.some(f => f.status === 'Offset')) {
  if (play.enforcement.owner === 'B' && !play.enforcement.score) signals.push(10);
 }
 if (play.game.variant === 'Co-Rec' && play.enforcement.coStatus) signals.push(play.enforcement.coStatus === 'Open' ? 40 : 41);
 return signals;
}

function foulCount(filter: Filters['fouls'], random: () => number): number {
 return filter === 'One' ? 1 : filter === 'Two' ? 2 : filter === 'Three' ? 3 : filter === 'Four' ? 4 : pick([1,1,1,1,1,1,2,2,2,3], random);
}
export function rulesBadge(game: Game): string { return game.variant === 'Traditional' ? game.division ?? "Men's" : game.variant; }

export type AnnouncementSection = { label: string; text: string };
function announcementResult(play: GeneratedPlay): string | null {
 const { game, result, enforcement, fouls } = play;
 if (game.stage === 'Try' && !fouls.some(f => f.status === 'Offset') && (enforcement.score || enforcement.owner === 'B')) return enforcement.score ? `The ${game.tryPoints}-point Try is good.` : 'The Try is no good.';
 if (game.stage === 'Onside conversion' && !fouls.some(f => f.status === 'Offset') && (enforcement.owner === 'B' || result.score && enforcement.owner === 'A')) return enforcement.owner === 'A' ? 'Onside Conversion is good. Possession retained.' : 'Onside Conversion is no good.';
 if (['Scrimmage', 'Overtime'].includes(game.stage) && result.score && result.score === enforcement.score) return `The result of the play is a touchdown. The offense elects to go for ${game.tryPoints}.`;
 if (result.safety && result.safety === enforcement.safety) return 'The result of the play is a safety.';
 const touchback = result.id === 'punt-touchback' || result.label.toLowerCase().includes('touchback');
 if (touchback && !fouls.some(f => f.status === 'Offset') && result.owner === enforcement.owner && !enforcement.score && !enforcement.safety) return 'The result of the play is a touchback.';
 return null;
}
/** The timing context is shared by spoken text and labeled display rows. */
function announcementContexts(play: GeneratedPlay): string[] {
 let previous = '';
 return announcementFouls(play.fouls).map(f => {
  // Linked sanctions share the preceding foul's context.
  if (f.linkedTo) return '';
  const implied = ['false-start', 'encroachment', 'repeated-encroachment', 'delay', 'illegal-snap'].includes(f.id);
  const context = f.timing !== 'Dead ball'
   ? play.result.changed && !isAttempt(play.game) ? f.phase === 'Return' ? 'After the change of possession' : 'Before the change of possession' : play.result.score && !isAttempt(play.game) ? 'During the play' : ''
   : f.phase === 'Before snap' ? implied ? '' : 'Before the snap'
   : f.phase === 'After play' ? 'After the play' : implied ? 'During the down' : 'During the down, dead ball';
  const changed = context !== previous;
  previous = context;
  return changed ? context : '';
 });
}
/** Announce only dispositions that enforcement actually assigned. */
function announcementOutcomes(play: GeneratedPlay): string[] {
 const lines: string[] = [];
 const offsets = play.fouls.filter(f => f.status === 'Offset');
 if (offsets.length >= 2) {
  const scope = offsets.length === play.fouls.length ? 'fouls' : 'live-ball fouls';
  lines.push(`${offsets.length === 2 ? 'Both' : 'All'} ${scope} offset.`);
 }
 const cancelled = play.fouls.filter(f => f.timing === 'Dead ball' && f.status === 'Cancelled');
 const yards = (team: Team) => cancelled.filter(f => f.team === team).reduce((sum, f) => sum + f.yards, 0);
 if (yards('A') > 0 && yards('A') === yards('B')) lines.push('The dead ball foul yardage cancels out.');
 return lines;
}
export function announcementSections(play: GeneratedPlay): AnnouncementSection[] {
 const resultCount = Number(!!announcementResult(play));
 const prefixCount = Number(play.fouls.length > 1);
 const start = resultCount + prefixCount;
 const contexts = announcementContexts(play);
 const outcomeCount = announcementOutcomes(play).length;
 const foulEnd = start + play.fouls.length;
 return announcement(play).flatMap((text, index): AnnouncementSection[] => {
  if (index < resultCount) return [{ text, label: 'Result' }];
  if (index < start) return [{ text, label: 'Preamble' }];
  if (index < start + play.fouls.length) {
   const foulIndex = index - start;
   const context = contexts[foulIndex];
   const label = play.fouls.length === 1 ? 'Foul' : `Foul ${foulIndex + 1}`;
   return context ? [{ label: 'When', text: penaltyTitleCase(context) }, { label, text: text.slice(context.length + 2) }] : [{ label, text }];
  }
  if (index < foulEnd + outcomeCount) return [{ text, label: 'Outcome' }];
  return [{ text, label: index === foulEnd + outcomeCount ? 'Down' : play.game.variant === 'Co-Rec' && play.enforcement.coStatus && index === foulEnd + outcomeCount + 1 ? 'Status' : 'Clock' }];
 });
}

/** Reporting display only: retain the internal spot for rule enforcement. */
export function showsFoulSpot(foul: Foul): boolean {
 if (foul.timing === 'Dead ball') return false;
 return !new Set(['motion', 'shift', 'formation', 'substitution', 'punt-procedure', 'unified-rush', 'equipment', 'advancement', 'illegal-reception', 'unified-reception', 'tamper', 'fighting', 'sideline-interference', 'sideline-contact', 'sideline-contact-official', 'nonplayer-interference', 'nonplayer-flag-pull']).has(foul.id)
  && !/sideline.*(?:interference|contact)|nonplayer.*(?:interference|flag.?pull)/i.test(foul.name);
}
