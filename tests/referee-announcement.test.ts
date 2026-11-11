import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createFoul, downLabel, enforce, generatePlay, variantKey, variants, penaltyTitleCase, summarizePlay, foulOn, ballStatus, announcementSignals, showsFoulSpot, announcementSections, rulesBadge, announcement, playType } from '../src/lib/referee-announcement';
import type { Game, Result, Foul } from '../src/lib/referee-announcement-model';
import { historyLimit, penalize, spot, targetFor } from '../src/lib/referee-announcement-model';
import { isVariantKey, parseProgress, progressSnapshot, recentKeys } from '../src/lib/referee-announcement-progress';
const rng = (initial = 123) => { let seed = initial; return () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; };
const baseGame = (changes: Partial<Game> = {}): Game => ({ variant: 'Traditional', length: 80, period: '2nd', clock: '5:25', seconds: 325, stage: 'Scrimmage', down: 2, start: 25, target: 40, tryPoints: 1, coStatus: null, ...changes });
const baseResult = (changes: Partial<Result> = {}): Result => ({ id: 'complete', label: 'Completed pass', end: 32, owner: 'A', score: null, safety: null, changed: false, complete: true, passCrossesLine: true, catchSpot: 29, kickEnd: 25, newSeries: false, outOfBounds: false, events: ['Legal forward pass', 'A catch', 'Deflagged'], ...changes });
const foul = (id: string, team: 'A' | 'B', phase: Foul['phase'], at: number, game: Game, result: Result) => createFoul(id, team, phase, at, game, result, () => .5);

test('30,000 component-built plays have legal phase dependencies, bounded field state and no case-play prose', () => {
 const random = rng(); const ids = new Set<string>(); const phases = new Set<string>(); const seen = new Set<string>();
 for (const variant of variants) for (let i = 0; i < 10000; i++) {
  const p = generatePlay({ variant, fouls: (['One', 'Two', 'Three', 'Four', 'Random'] as const)[i % 5] }, seen, random)!;
  assert.ok(p); assert.ok(!seen.has(p.key)); seen.add(p.key);
  assert.ok(isVariantKey(p.key)); assert.equal(p.key, variantKey(p));
  assert.equal(p.game.variant, variant); assert.ok(!('situation' in p)); assert.ok(!('announcement' in p));
  assert.ok(p.result.events.length <= 5); assert.ok(p.fouls.length >= 1 && p.fouls.length <= 4);
  if (i % 5 < 4) assert.equal(p.fouls.length, i % 5 + 1);
  assert.ok(p.enforcement.spot >= 0 && p.enforcement.spot <= p.game.length, JSON.stringify(p));
  assert.ok(p.enforcement.down >= 1 && p.enforcement.down <= 4, JSON.stringify(p));
  assert.ok(p.enforcement.next.length < 100);
  for (const f of p.fouls) {
   ids.add(f.id); phases.add(f.phase); assert.ok(f.spot >= 0 && f.spot <= p.game.length, JSON.stringify(p));
   assert.ok(f.effectiveYards >= 0 && f.effectiveYards <= f.yards);
   if (['dpi', 'opi'].includes(f.id)) assert.equal(p.result.passCrossesLine, true);
   if (f.phase === 'Return') { assert.equal(p.result.changed, true); assert.equal(p.game.stage, 'Scrimmage'); }
   assert.equal(f.name, penaltyTitleCase(f.name));
   if (f.timing === 'Dead ball') assert.ok(f.id === 'equipment' || ['Before snap', 'During down', 'After play'].includes(f.phase));
   if (f.id === 'grounding') { assert.equal(p.result.id, 'grounding'); assert.ok(f.spot < p.game.start); }
   if (f.special === 'psk') { assert.equal(p.action, 'Punt'); assert.equal(p.result.owner, 'B'); assert.ok(p.result.kickEnd > p.game.start); }
  }
  if (p.result.intrinsic) assert.ok(p.fouls.some(f => f.id === p.result.intrinsic));
  if (p.action === 'Before snap') { assert.equal(p.result.id, 'no-snap'); assert.ok(p.fouls.every(f => f.timing === 'Dead ball')); }
  assert.equal(p.game.length, variant === 'Unified' ? 40 : 80);
  if (p.game.stage !== 'Scrimmage' && p.result.changed) assert.ok(!p.result.events.some(e => /Return to|Return touchdown/.test(e)));
  if (p.result.id.includes('muff-ground')) assert.equal(p.result.owner, 'B');
  if (p.result.id === 'fumble' && !p.result.changed && !p.result.safety) assert.equal(p.result.owner, 'A');
 }
 assert.ok(ids.size >= 30); assert.equal(phases.size, 9);
});
test('filters and repeat prevention operate on new component combinations', () => {
 for (const variant of variants) for (const amount of ['One', 'Two', 'Three', 'Four'] as const) {
  const random = rng(); for (let i = 0; i < 100; i++) { const p = generatePlay({ variant, action: 'Pass', fouls: amount }, new Set(), random)!; assert.equal(p.fouls.length, ['One', 'Two', 'Three', 'Four'].indexOf(amount) + 1); }
 }
 assert.deepEqual(variants, ['Traditional', 'Co-Rec', 'Unified']);
 assert.equal(generatePlay({ variant: 'Four-player flag' as never }), null);
 assert.equal(generatePlay({ variant: 'Seven-player touch' as never }), null);
 const first = generatePlay({}, new Set(), () => .5)!;
 assert.equal(generatePlay({}, new Set([first.key]), () => .5), null);
 const altered = structuredClone(first); altered.game.clock = '11:11'; for (const f of altered.fouls) f.number = 99;
 assert.equal(variantKey(altered), first.key);
});
test('half distance, fixed zones, grounding and last-down possession are calculated', () => {
 assert.equal(penalize(3, 5, true), 1.5); assert.equal(spot(43), 'B’s 37'); assert.equal(targetFor('B', 38, 80), 20);
 const g = baseGame({ down: 4, start: 18, target: 20 }); const r = baseResult({ id: 'grounding', intrinsic: 'grounding', end: 15, catchSpot: 15, complete: false });
 const out = enforce(g, r, [foul('grounding', 'A', 'Running play', 15, g, r)]);
 assert.equal(out.owner, 'B'); assert.equal(out.spot, 10); assert.equal(out.down, 1); assert.match(out.next, /goal/);
 const near = baseGame({ start: 3, target: 20 }); const dead = baseResult({ end: 3 });
 const fs = foul('false-start', 'A', 'Before snap', 3, near, dead); const e = enforce(near, dead, [fs]);
 assert.equal(e.spot, 1.5); assert.equal(fs.effectiveYards, 1.5); assert.equal(e.down, 2);
});
test('interference has no automatic first, roughing uses correct completed-pass exception', () => {
 const g = baseGame(); const r = baseResult(); const pi = foul('dpi', 'B', 'Pass in flight', 30, g, r);
 const p = enforce(g, r, [pi]); assert.equal(p.spot, 35); assert.equal(p.down, 2); assert.equal(pi.automaticFirst, false);
 const rough = foul('roughing', 'B', 'Pass in flight', 23, g, r); assert.equal(rough.base, 32);
 const e = enforce(g, r, [rough]); assert.equal(e.spot, 42); assert.equal(e.down, 1); assert.equal(e.target, 60);
 const incomplete = baseResult({ id: 'incomplete', end: 25, complete: false });
 assert.equal(foul('roughing', 'B', 'Pass in flight', 23, g, incomplete).base, 25);
});
test('new series is determined before dead penalties; last-down turnover cannot be reversed by a dead foul', () => {
 const g = baseGame({ down: 4, start: 33, target: 40 }); const short = baseResult({ end: 38, catchSpot: 36 });
 const a = enforce(g, short, [foul('unsportsmanlike', 'B', 'After play', 38, g, short)]);
 assert.equal(a.owner, 'B'); assert.equal(a.spot, 48); assert.equal(a.down, 1);
 const gain = baseResult({ end: 45, catchSpot: 43 });
 const b = enforce(g, gain, [foul('unsportsmanlike', 'A', 'After play', 45, g, gain)]);
 assert.equal(b.owner, 'A'); assert.equal(b.down, 1); assert.equal(b.spot, 35); assert.equal(b.target, 40);
});
test('live double fouls offset; dead tens cancel; disqualification survives cancellation', () => {
 const g = baseGame(); const r = baseResult({ id: 'incomplete', end: 25, complete: false });
 const fs = [foul('motion', 'A', 'At the snap', 25, g, r), foul('dpi', 'B', 'Pass in flight', 32, g, r)];
 const live = enforce(g, r, fs); assert.equal(live.spot, 25); assert.equal(live.down, 2); assert.ok(fs.every(f => f.status === 'Offset'));
 const dead = [foul('unsportsmanlike', 'B', 'After play', 25, g, r), foul('fighting', 'A', 'After play', 25, g, r)];
 const after = enforce(g, r, dead); assert.equal(after.down, 3); assert.equal(after.spot, 25); assert.ok(dead.every(f => f.status === 'Cancelled')); assert.equal(dead[1].disqualified, true);
});
test('PSK, clean hands, Try/OT possession endings and onside loss-of-down are contextual', () => {
 const g = baseGame({ down: 4 }); const r = baseResult({ id: 'punt-return', complete: false, owner: 'B', changed: true, newSeries: true, kickEnd: 48, catchSpot: 48, end: 44 });
 const psk = foul('psk-holding', 'B', 'During punt', 54, g, r); assert.equal(psk.base, 54);
 const e = enforce(g, r, [psk, foul('motion', 'A', 'At the snap', 25, g, r)]); assert.equal(e.owner, 'B'); assert.equal(e.spot, 64); assert.equal(e.down, 1);
 const tryGame = baseGame({ stage: 'Try', start: 70, target: 80 }); const intercepted = baseResult({ id: 'interception', owner: 'B', changed: true, newSeries: true, end: 74, complete: false });
 const done = enforce(tryGame, intercepted, []); assert.equal(done.spot, 66); assert.match(done.label, /Try over/);
 const onside = baseGame({ stage: 'Onside conversion', start: 60, target: 80, period: '3rd' }); const scored = baseResult({ id: 'touchdown', end: 80, score: 'A' });
 const fail = enforce(onside, scored, [foul('flag-guard', 'A', 'Running play', 72, onside, scored)]); assert.equal(fail.owner, 'B'); assert.equal(fail.spot, 30); assert.equal(fail.score, null);
 const ot = baseGame({ stage: 'Overtime', start: 70, target: 80, period: 'Overtime' });
 const stop = enforce(ot, intercepted, []); assert.equal(stop.spot, 10); assert.equal(stop.owner, 'B'); assert.equal(stop.restart, 'Untimed');
});
test('history retains only the most recent 1,000 keys, including imports and corrupt input handling', () => {
 const keys = Array.from({ length: 1200 }, (_, i) => `p3:${i.toString(16).padStart(32, '0')}`);
 const parsed = parseProgress({ seen: keys }); assert.equal(parsed.seen.length, historyLimit); assert.equal(parsed.seen[0], keys[200]);
 assert.equal(progressSnapshot(keys).seen.length, 1000); assert.equal(recentKeys([...keys, keys[300]]).at(-1), keys[300]);
 assert.throws(() => parseProgress({ seen: ['bad'] }), /Invalid/); assert.throws(() => parseProgress({ version: 2, seen: [] }), /previous/);
 assert.throws(() => parseProgress(null), /history/);
 assert.equal(downLabel(baseGame({ stage: 'Try', tryPoints: 3 })), 'Try');
});

test('penalty titles retain minor words and summaries display action/outcome facts once', () => {
 assert.equal(penaltyTitleCase('roughing the passer'), 'Roughing the Passer');
 assert.equal(penaltyTitleCase('delay of game'), 'Delay of Game');
 assert.equal(penaltyTitleCase('tampering with flag belt'), 'Tampering with Flag Belt');
 assert.equal(penaltyTitleCase('personal foul · illegal contact'), 'Personal Foul · Illegal Contact');
 const game = baseGame(); const result = baseResult({ id: 'run', complete: false, end: 66, events: ['Run', 'Deflagged at B’s 14'] });
 const fouls = [foul('holding', 'B', 'Running play', 60, game, result)];
 const play = { key: '', game, action: 'Run' as const, result, fouls, enforcement: enforce(game, result, fouls) };
 assert.deepEqual(summarizePlay(play), { title: 'Running · Deflagged at B’s 14', details: [] });
});
test('four dead-ball fouls cancel only opposing tens and preserve remaining enforcement/DQ', () => {
 const g = baseGame({ down: 3, start: 70, target: 80 }); const r = baseResult({ id: 'incomplete', complete: false, end: 70 });
 const fs = [foul('unsportsmanlike', 'B', 'After play', 70, g, r), foul('fighting', 'A', 'After play', 70, g, r), foul('late-contact', 'B', 'After play', 70, g, r), foul('unsportsmanlike', 'B', 'After play', 70, g, r)];
 const e = enforce(g, r, fs); assert.equal(e.spot, 77.5); assert.equal(e.down, 4);
 assert.deepEqual(fs.map(f => f.status), ['Cancelled', 'Cancelled', 'Accepted', 'Accepted']); assert.equal(fs[1].disqualified, true);
 const p = baseGame(); const noSnap = baseResult({ id: 'no-snap', end: 25 });
 const pre = [foul('false-start', 'A', 'Before snap', 25, p, noSnap), foul('delay', 'B', 'Before snap', 25, p, noSnap), foul('unsportsmanlike', 'A', 'Before snap', 25, p, noSnap), foul('unsportsmanlike', 'B', 'Before snap', 25, p, noSnap)];
 const dead = enforce(p, noSnap, pre); assert.equal(dead.spot, 25); assert.equal(dead.down, 2);
 assert.deepEqual(pre.map(f => f.status), ['Accepted', 'Accepted', 'Cancelled', 'Cancelled']);
});


test('single-foul drills are accepted and only DQs identify players', () => {
 const random = rng(456); const statuses = new Set<string>();
 for (let i = 0; i < 1000; i++) {
  const p = generatePlay({ fouls: 'One', action: 'Run' }, new Set(), random)!;
  const f = p.fouls[0]; statuses.add(f.status);
  assert.equal(foulOn(f, p.action).includes('#'), f.disqualified);
  if (f.status === 'Declined') assert.equal(f.effectiveYards, 0);
 }
 assert.deepEqual([...statuses], ['Accepted']);
 const g = baseGame({ down: 4 }); const r = baseResult({ end: 32 });
 const declined = foul('holding', 'A', 'Running play', 29, g, r); declined.status = 'Declined';
 const e = enforce(g, r, [declined]); assert.equal(e.spot, 32); assert.equal(e.owner, 'B'); assert.equal(e.down, 1);
 const roughing = foul('roughing', 'B', 'Running play', 25, g, r); roughing.status = 'Declined';
 const noFirst = enforce(g, r, [roughing]); assert.equal(noFirst.owner, 'B'); assert.equal(noFirst.spot, 32);
 const td = baseResult({ id: 'touchdown', end: 80, score: 'A' }); const holding = foul('holding', 'A', 'Running play', 70, g, td); holding.status = 'Declined';
 assert.equal(enforce(g, td, [holding]).score, 'A');
 const dq = foul('fighting', 'B', 'After play', 32, g, r); dq.status = 'Declined';
 const d = enforce(g, r, [dq]); assert.equal(d.spot, 32); assert.equal(dq.disqualified, true); assert.match(foulOn(dq, 'Pass'), /#\d+/);
 const noSnap = baseResult({ id: 'no-snap', end: 25 }); const fs = foul('false-start', 'A', 'Before snap', 25, g, noSnap); fs.status = 'Declined';
 const b = enforce(g, noSnap, [fs]); assert.equal(b.down, 4); assert.equal(b.spot, 25); assert.equal(b.owner, 'A');
});


test('simple downs, consistent team roles, and four-person calling-official coverage', () => {
 assert.equal(downLabel(baseGame({ down: 4 })), '4th Down');
 assert.equal(downLabel(baseGame({ stage: 'Onside conversion' })), 'Onside Conversion');
 const random = rng(987); const stages = new Set<string>();
 for (let i = 0; i < 3000; i++) {
  const p = generatePlay({ fouls: 'Four' }, new Set(), random)!; stages.add(downLabel(p.game));
  for (const f of p.fouls) {
   const role = foulOn(f, p.action).replace(/ #\d+$/, '');
   assert.equal(role, p.action === 'Punt' ? f.team === 'A' ? 'Kicking Team' : 'Receiving Team' : f.team === 'A' ? 'Offense' : 'Defense');
   assert.ok(['Referee', 'Line Judge', 'Field Judge', 'Back Judge'].includes(f.callingOfficial));
   if (['false-start', 'illegal-snap', 'motion', 'formation', 'encroachment'].includes(f.id)) assert.ok(['Referee', 'Line Judge'].includes(f.callingOfficial));
   if (['roughing', 'grounding', 'illegal-reception', 'delay'].includes(f.id)) assert.equal(f.callingOfficial, 'Referee');
  }
 }
 for (const name of ['1st Down', '2nd Down', '3rd Down', '4th Down', 'Try', 'Onside Conversion']) assert.ok(stages.has(name));
});

test('same-team live penalties compare real enforcement, automatic firsts and loss of down', () => {
 const g = baseGame({ start: 25, target: 40 }); const r = baseResult({ end: 60, catchSpot: 28 });
 const holding = foul('holding', 'A', 'Running play', 55, g, r); // 10 from 55 -> 45
 const motion = foul('motion', 'A', 'At the snap', 25, g, r); // 5 from 25 -> 20, much worse for A
 const e = enforce(g, r, [holding, motion]); assert.equal(e.spot, 20); assert.equal(motion.status, 'Accepted'); assert.equal(holding.status, 'Declined');
 const incomplete = baseResult({ id: 'incomplete', complete: false, end: 25 });
 const pi = foul('dpi', 'B', 'Pass in flight', 30, g, incomplete);
 const roughing = foul('roughing', 'B', 'Pass in flight', 23, g, incomplete);
 const first = enforce(g, incomplete, [pi, roughing]); assert.equal(first.down, 1); assert.equal(roughing.status, 'Accepted');
 const last = baseGame({ down: 4 });
 const grounding = foul('grounding', 'A', 'Running play', 22, last, incomplete);
 const hold = foul('holding', 'A', 'Running play', 25, last, incomplete);
 const turnover = enforce(last, incomplete, [hold, grounding]); assert.equal(grounding.status, 'Accepted'); assert.equal(turnover.owner, 'B');
});


test('clock filters guarantee the requested mechanics and punt procedures stay on punts', () => {
 const random = rng(876); const observed = new Set<string>();
 for (const clock of ['Run Clock', '2-Minute Mechanics'] as const) for (let i = 0; i < 1000; i++) {
  const p = generatePlay({ clock, fouls: 'Four' }, new Set(), random)!;
  const late = ['2nd', '4th'].includes(p.game.period) && p.game.seconds < 120;
  assert.equal(late, clock === '2-Minute Mechanics'); assert.notEqual(p.game.stage, 'Overtime');
  if (clock === '2-Minute Mechanics' && p.action === 'Onside conversion') assert.equal(p.game.period, '4th');
  for (const f of p.fouls) if (f.id === 'punt-procedure') assert.equal(p.action, 'Punt');
  const speech = announcement(p).join(' '); assert.equal(speech.includes('The Clock Will Start'), late);
  assert.ok(!summarizePlay(p).title.startsWith('Apparent ')); observed.add(p.result.id);
 }
 assert.ok(observed.has('sack'));
});

test('spoken announcements identify teams, dispositions, down and late clock in manual order', () => {
 const game = baseGame({ period: '4th', seconds: 55 }); const result = baseResult({ id: 'incomplete', end: 25, complete: false });
 const fouls = [foul('motion', 'A', 'At the snap', 25, game, result), foul('fighting', 'A', 'After play', 25, game, result)];
 const p = { key: '', game, action: 'Pass' as const, result, fouls, enforcement: enforce(game, result, fouls) };
 const speech = announcement(p);
 assert.equal(speech[0], 'There Are Multiple Fouls on the Play, Both by the Offense.');
 assert.match(speech[1], /Illegal Motion, Offense, 5-Yard Penalty/);
 assert.match(speech[2], /^After the Play, Personal Foul/); assert.match(speech[2], /Number .*Disqualified/);
 assert.equal(speech.at(-2), 'Replay 2nd Down.'); assert.equal(speech.at(-1), 'The Clock Will Start on the Snap.');
 assert.equal(playType(p), 'Regular');
 const declined = foul('holding', 'A', 'Running play', 25, game, result); declined.status = 'Declined';
 assert.match(announcement({ ...p, fouls: [declined], enforcement: enforce(game, result, [declined]) })[0], /Holding, Offense, That Penalty Is Declined/);
 const opposite = [foul('motion', 'A', 'At the snap', 25, game, result), foul('dpi', 'B', 'Pass in flight', 28, game, result)];
 const double = announcement({ ...p, fouls: opposite, enforcement: enforce(game, result, opposite) });
 assert.equal(double[0], 'There Are Multiple Fouls on the Play, 1 on Each Team.'); assert.match(double.at(-2)!, /Replay 2nd Down/);
 const score = { ...p, result: { ...result, id: 'touchdown', score: 'A' as const, end: 80 } };
 assert.equal(summarizePlay(score).title, 'Touchdown · A');
});


test('pass interference names omit team adjectives and announcements use title case', () => {
 const game = baseGame({ down: 3 }); const result = baseResult({ id: 'incomplete', end: 25, complete: false });
 for (const [id, team, role] of [['dpi', 'B', 'Defense'], ['opi', 'A', 'Offense']] as const) {
  const f = foul(id, team, 'Pass in flight', 28, game, result);
  assert.equal(f.name, 'Pass Interference');
  const p = { key: '', game, result, action: 'Pass' as const, fouls: [f], enforcement: enforce(game, result, [f]) };
  const text = announcement(p).join(' ');
  assert.equal(text, `Pass Interference, ${role}, 10-Yard Penalty. Replay 3rd Down.`);
 }
});


test('random drills use 60/30/10 foul counts and a five-percent play-level DQ gate', () => {
 const random = rng(98765); const counts = [0, 0, 0, 0, 0]; let dq = 0;
 for (let i = 0; i < 20000; i++) { const p = generatePlay({ variant: 'Random' }, new Set(), random)!; counts[p.fouls.length]++; dq += Number(p.fouls.some(f => f.disqualified)); }
 assert.equal(counts[4], 0);
 for (const [n, expected] of [[1, .6], [2, .3], [3, .1]]) assert.ok(Math.abs(counts[n] / 20000 - expected) < .015, String(counts));
 assert.ok(Math.abs(dq / 20000 - .05) < .006, `DQ ${dq}`);
});

test('Unified has no punts, no run-zone carries or returns, and uses LOS enforcement', () => {
 const random = rng(12345);
 assert.equal(generatePlay({ variant: 'Unified', action: 'Punt' }), null);
 assert.equal(generatePlay({ variant: 'Unified', action: 'Onside conversion' }), null);
 for (let i = 0; i < 2000; i++) {
  const p = generatePlay({ variant: 'Unified' }, new Set(), random)!;
  assert.equal(p.game.length, 40); assert.ok(p.game.tryPoints <= 2);
  if (p.action === 'Run') assert.ok(p.game.target - p.game.start > 5);
  if (p.result.changed) { assert.equal(p.result.end, p.result.catchSpot === 40 ? 35 : p.result.catchSpot); assert.ok(!summarizePlay(p).details.some(s => s.includes('Return Ends'))); }
  for (const f of p.fouls.filter(f => f.timing === 'Live ball')) { if (f.baseLabel === 'Previous spot') assert.equal(f.base, p.game.start); assert.equal(f.yards, 5); if (f.phase !== 'At the snap') { assert.equal(f.lossOfDown, f.team === 'A'); assert.equal(f.automaticFirst, f.team === 'B'); } }
 }
});

test('announcement sorts declined/offset live fouls first, omits declined yardage and finishes with downs', () => {
 const game = baseGame(); const result = baseResult();
 const accepted = foul('motion', 'A', 'At the snap', 25, game, result);
 const declined = foul('holding', 'A', 'Running play', 30, game, result); declined.status = 'Declined';
 const after = foul('late-contact', 'B', 'After play', 32, game, result);
 const during = foul('illegal-equipment', 'A', 'During down', 30, game, result);
 const fouls = [accepted, after, declined, during]; const p = { key: '', game, result, action: 'Pass' as const, fouls, enforcement: enforce(game, result, fouls) };
 const text = announcement(p); assert.match(text[1], /^Holding.*Declined/); assert.ok(!text[1].includes('Yards'));
 assert.match(text[2], /That Penalty Is Accepted/);
 assert.match(text[3], /^During the Down, Dead Ball/); assert.match(text[4], /^After the Play/);
 assert.match(text.at(-1)!, /Down/); assert.ok(!text.at(-1)!.includes('Chosen'));
 for (let i = 0; i < 100; i++) { const punt = generatePlay({ action: 'Punt' }, new Set(), rng(i + 1))!; const s = summarizePlay(punt); assert.ok(!/[AB]’s/.test(s.title + s.details.join(' '))); }
});


test('Unified enforces live penalties at LOS and restarts failed series at the five', () => {
 const game = baseGame({ variant: 'Unified', length: 40, start: 12, target: 20 }); const result = baseResult({ end: 18, catchSpot: 16 });
 const roughing = foul('roughing', 'B', 'Pass in flight', 10, game, result);
 const defense = enforce(game, result, [roughing]); assert.equal(defense.spot, 17); assert.equal(defense.down, 1); assert.equal(roughing.yards, 5);
 const holding = foul('holding', 'A', 'Running play', 17, game, result);
 const offense = enforce(game, result, [holding]); assert.equal(offense.spot, 7); assert.equal(offense.down, 3);
 const dead = foul('illegal-equipment', 'A', 'After play', 18, game, result);
 const deadResult = enforce(game, result, [dead]); assert.equal(deadResult.spot, 9); assert.equal(dead.base, 18);
 const last = { ...game, down: 4 }; const incomplete = baseResult({ id: 'incomplete', complete: false, end: 12 });
 const done = enforce(last, incomplete, []); assert.equal(done.owner, 'B'); assert.equal(done.spot, 35); assert.equal(done.down, 1);
});


test('inherently dead-ball fouls omit redundant timing in announcements', () => {
 const game = baseGame(); const result = baseResult({ id: 'no-snap', end: game.start });
 for (const id of ['false-start', 'encroachment', 'repeated-encroachment', 'delay', 'illegal-snap']) {
  const f = foul(id, id.includes('encroachment') ? 'B' : 'A', 'Before snap', game.start, game, result);
  const text = announcement({ key: '', game, result, action: 'Before snap', fouls: [f], enforcement: enforce(game, result, [f]) }).join(' ');
  assert.ok(text.startsWith(f.name)); assert.doesNotMatch(text, /Before the Snap|Dead[- ]Ball/);
 }
 const f = foul('unsportsmanlike', 'A', 'Before snap', game.start, game, result);
 const text = announcement({ key: '', game, result, action: 'Before snap', fouls: [f], enforcement: enforce(game, result, [f]) });
 assert.match(text[0], /^Before the Snap, Unsportsmanlike Conduct/);
});


test('declined penalties retain their foul signals followed by signal 10, without enforcement effects', () => {
 const game = baseGame(); const result = baseResult();
 const holding = foul('holding', 'B', 'Running play', 30, game, result); holding.status = 'Declined';
 const p = { key: '', game, result, action: 'Pass' as const, fouls: [holding], enforcement: enforce(game, result, [holding]) };
 assert.deepEqual(announcementSignals(p), [42, 10]); assert.equal(ballStatus(holding), 'Running');
 const pi = foul('dpi', 'B', 'Pass in flight', 30, game, result); pi.status = 'Declined';
 assert.equal(ballStatus(pi), 'Loose Ball');
 const roughing = foul('roughing', 'B', 'Pass in flight', 23, game, result); roughing.status = 'Declined';
 assert.deepEqual(announcementSignals({ ...p, fouls: [pi, roughing] }), [33, 10, 34, 10]);
 const dq = foul('tackle', 'B', 'Running play', 30, game, result); dq.status = 'Declined';
 assert.deepEqual(announcementSignals({ ...p, fouls: [dq] }), [38, 10, 47]);
 holding.status = 'Accepted'; assert.deepEqual(announcementSignals(p), [42]);
});


test('snap-stopping drills stand alone and impossible continuations are excluded', () => {
 const random = rng(24680); const stops = new Set(['false-start', 'illegal-snap', 'delay', 'encroachment', 'repeated-encroachment', 'disconcerting', 'substitution']);
 const observedStops = new Set<string>(); const divisions = new Set<string>();
 for (let i = 0; i < 20000; i++) {
  const p = generatePlay({ variant: 'Random' }, new Set(), random)!;
  for (const f of p.fouls) {
   if (stops.has(f.id)) { observedStops.add(f.id); assert.equal(p.action, 'Before snap'); assert.equal(p.fouls.length, 1); assert.equal(p.result.id, 'no-snap'); }
   if (f.id === 'tackle') { assert.equal(f.spot, p.result.end); assert.equal(p.result.score, null); assert.equal(p.result.safety, null); }
  }
  assert.ok(p.fouls.filter(f => f.phase === 'At the snap').length <= 1);
  if (p.game.variant === 'Unified' && p.result.changed) assert.ok(p.fouls.every(f => f.phase !== 'Return'));
  if (p.game.variant === 'Traditional') divisions.add(rulesBadge(p.game));
 }
 assert.equal(observedStops.size, stops.size); assert.deepEqual([...divisions].sort(), ["Men's", "Women's"]);
 for (const count of ['Two', 'Three', 'Four'] as const) assert.equal(generatePlay({ action: 'Before snap', fouls: count }), null);
 assert.equal(spot(40), 'A’s 40'); assert.equal(spot(40, 'K', 'R'), 'K’s 40');
});

test('accepted loss of down is stated in the down section, including a fourth-down turnover', () => {
 for (const down of [3, 4]) {
  const game = baseGame({ down }); const result = baseResult({ id: 'grounding', end: 22, complete: false });
  const f = foul('grounding', 'A', 'Running play', 22, game, result);
  const p = { key: '', game, result, action: 'Pass' as const, fouls: [f], enforcement: enforce(game, result, [f]) };
  const lines = announcement(p); assert.match(lines.at(-1)!, /^Loss of Down, /);
  if (down === 3) assert.equal(lines.at(-1), 'Loss of Down, 4th Down.');
  f.status = 'Declined'; assert.ok(!announcement({ ...p, enforcement: enforce(game, result, [f]) }).join(' ').includes('Loss of Down'));
 }
});


test('offsets followed by a dead penalty earning a series announce first down', () => {
 const game = baseGame({ down: 4, start: 35, target: 40 }); const result = baseResult({ id: 'incomplete', complete: false, end: 35 });
 const fouls = [foul('motion', 'A', 'At the snap', 35, game, result), foul('roughing', 'B', 'Pass in flight', 33, game, result), foul('late-contact', 'B', 'After play', 35, game, result)];
 const p = { key: '', game, result, action: 'Pass' as const, fouls, enforcement: enforce(game, result, fouls) };
 assert.equal(p.enforcement.down, 1); assert.equal(announcement(p).at(-1), 'First Down.');
});


test('announcement sections label results, prefix, fouls, down and clock with revised wording', () => {
 const game = baseGame({ period: '4th', seconds: 45 }); const result = baseResult({ id: 'touchdown', end: 80, score: 'A' });
 const f = foul('fighting', 'B', 'After play', 80, game, result); f.number = 35;
 const p = { key: '', game, result, action: 'Pass' as const, fouls: [f], enforcement: enforce(game, result, [f]) };
 const sections = announcementSections(p); assert.deepEqual(sections.map(s => s.label), ['Result', 'When', 'Foul', 'Down', 'Clock']);
 assert.equal(sections[0].text, 'The Result of the Play Is a Touchdown.');
 assert.match(sections[2].text, /#35 Is Disqualified/); assert.doesNotMatch(sections[2].text, /The Player/);
 const scoringFoul = foul('holding', 'A', 'Running play', 76, game, result);
 assert.equal(announcementSections({ ...p, fouls: [scoringFoul], enforcement: enforce(game, result, [scoringFoul]) })[0].label, 'Foul');
 scoringFoul.status = 'Declined';
 assert.equal(announcementSections({ ...p, fouls: [scoringFoul], enforcement: enforce(game, result, [scoringFoul]) })[0].label, 'Result');
 const ordinary = baseResult({ id: 'incomplete', complete: false, end: 25 }); const motion = foul('motion', 'A', 'At the snap', 25, game, ordinary);
 const blocked = { ...p, result: ordinary, fouls: [motion], enforcement: enforce(game, ordinary, [motion]) };
 assert.match(announcement(blocked)[0], /5-Yard Penalty/); assert.equal(ballStatus(motion), 'Simultaneous w/ Snap');
 const safety = { ...ordinary, id: 'safety', end: 0, safety: 'B' as const };
 assert.equal(announcementSections({ ...p, result: safety, fouls: [], enforcement: enforce(game, safety, []) })[0].text, 'The Result of the Play Is a Safety.');
 const tb = { ...ordinary, id: 'punt-touchback', label: 'Punt touchback', end: 66, catchSpot: 80, owner: 'B' as const, changed: true };
 assert.equal(announcementSections({ ...p, action: 'Punt', result: tb, fouls: [], enforcement: enforce(game, tb, []) })[0].text, 'The Result of the Play Is a Touchback.');
});


test('reporting omits spots for dead-ball and listed administrative fouls without losing enforcement data', () => {
 const game = baseGame(); const result = baseResult();
 for (const id of ['motion', 'shift', 'formation', 'substitution', 'punt-procedure', 'unified-rush', 'equipment', 'advancement', 'illegal-reception', 'unified-reception', 'tamper', 'fighting']) {
  const f = foul(id, 'A', 'At the snap', 25, game, result); assert.equal(showsFoulSpot(f), false, id); assert.equal(f.spot, 25);
 }
 for (const phase of ['Before snap', 'During down', 'After play'] as const) assert.equal(showsFoulSpot(foul('unsportsmanlike', 'A', phase, 25, game, result)), false);
 for (const id of ['holding', 'flag-guard', 'dpi', 'grounding']) assert.equal(showsFoulSpot(foul(id, 'A', 'Running play', 30, game, result)), true, id);
 const other = foul('contact', 'A', 'Running play', 30, game, result); other.name = 'Nonplayer Flag Pull'; assert.equal(showsFoulSpot(other), false);
 other.name = 'Sideline Contact with Official'; assert.equal(showsFoulSpot(other), false);
});


test('display sections separate timing before fouls, use Preamble and omit single-foul numbering', () => {
 const game = baseGame(); const result = baseResult({ id: 'interception', owner: 'B', changed: true, end: 20, catchSpot: 50 });
 const f = foul('holding', 'A', 'Return', 30, game, result);
 const play = { key: '', game, result, action: 'Pass' as const, fouls: [f], enforcement: enforce(game, result, [f]) };
 const single = announcementSections(play);
 assert.equal(single[0].label, 'When'); assert.equal(single[0].text, 'After the Change of Possession');
 assert.equal(single[1].label, 'Foul'); assert.ok(single[1].text.startsWith('Holding,')); assert.ok(!single[1].text.includes('Change of Possession'));
 const dead = foul('late-contact', 'B', 'After play', 20, game, result);
 const fouls = [f, dead]; const multiple = announcementSections({ ...play, fouls, enforcement: enforce(game, result, fouls) });
 assert.equal(multiple[0].label, 'Preamble');
 assert.deepEqual(multiple.filter(s => s.label.startsWith('Foul')).map(s => s.label), ['Foul 1', 'Foul 2']);
 assert.ok(multiple.some(s => s.label === 'When' && s.text === 'After the Play'));
 const snapResult = baseResult({ id: 'no-snap', end: 25 }); const fs = foul('false-start', 'A', 'Before snap', 25, game, snapResult);
 const pre = announcementSections({ ...play, result: snapResult, fouls: [fs], enforcement: enforce(game, snapResult, [fs]) });
 assert.equal(pre[0].label, 'Foul'); assert.ok(pre.every(s => s.label !== 'When'));
});


test('time manipulation and accepted delay take priority over ordinary clock mechanics', () => {
 for (const seconds of [60, 400]) for (const variant of variants) {
  const game = baseGame({ variant, length: variant === 'Unified' ? 40 : 80, seconds });
  for (const [timeIntent, restart] of [['Conserve', 'Ready for Play'], ['Consume', 'Snap']] as const) {
   const result = baseResult({ timeIntent });
   const f = foul('holding', 'A', 'Running play', 28, game, result);
   assert.equal(enforce(game, result, [f]).restart, restart);
   if (seconds === 60) assert.match(announcement({ key: '', game, result, action: 'Pass', fouls: [f], enforcement: enforce(game, result, [f]) }).at(-1)!, timeIntent === 'Conserve' ? /Ready for Play/ : /Snap/);
  }
  const result = baseResult({ id: 'no-snap', end: game.start });
  const delay = foul('delay', 'A', 'Before snap', game.start, game, result);
  assert.equal(enforce(game, result, [delay]).restart, 'Snap');
  delay.status = 'Declined';
  if (seconds === 400) assert.notEqual(enforce(game, result, [delay]).restart, 'Snap');
 }
});

test('Unified audit covers illegal actions, dead interceptions and handoff rush exceptions', () => {
 const random = rng(823); const ids = new Set<string>(); let touchbacks = 0;
 for (let i = 0; i < 6000; i++) {
  const p = generatePlay({ variant: 'Unified' }, new Set(), random)!;
  ids.add(p.result.id);
  if (p.result.handoff) assert.ok(!p.fouls.some(f => f.id === 'unified-rush'));
  if (p.result.catchSpot === 40 && p.result.changed) { touchbacks++; assert.equal(p.result.end, 35); assert.match(summarizePlay(p).title, /Touchback/); }
  if (p.result.id === 'unified-short-catch') assert.ok(p.fouls.some(f => f.id === 'unified-reception' && f.lossOfDown));
  if (p.result.id === 'unified-no-belt') assert.match(p.result.label, /Immediately Dead/);
  if (p.fouls.some(f => f.id === 'unified-rush')) assert.ok(p.fouls.find(f => f.id === 'unified-rush')!.automaticFirst);
 }
 for (const id of ['unified-backward', 'unified-qb', 'unified-short-catch', 'unified-no-belt']) assert.ok(ids.has(id), id);
 assert.ok(touchbacks > 0);
 const game = baseGame({ variant: 'Unified', length: 40, start: 22, target: 40, down: 1 });
 const result = baseResult({ id: 'no-snap', end: 22 });
 const f = foul('false-start', 'A', 'Before snap', 22, game, result);
 const e = enforce(game, result, [f]); assert.equal(e.target, 40); assert.equal(e.down, 1);
});


test('treated-dead equipment, mandatory conduct and linked interference reports stay consistent', () => {
 const random = rng(198); let linked = 0, stacked = 0;
 for (let i = 0; i < 12000; i++) {
  const p = generatePlay({ fouls: i % 2 ? 'Two' : 'Three' }, new Set(), random)!;
  for (const f of p.fouls) {
   assert.doesNotMatch(f.name, /Additional/);
   if (f.id === 'equipment') { assert.equal(f.timing, 'Dead ball'); assert.ok(f.signals.includes(7)); }
   if (['unsportsmanlike', 'false-start'].includes(f.id)) assert.notEqual(f.status, 'Declined');
   if (f.linkedTo) {
    linked++;
    assert.equal(f.name, 'Unsportsmanlike Conduct');
    const sections = announcementSections(p); const text = sections.findIndex(s => s.text.startsWith('Unsportsmanlike Conduct'));
    assert.ok(text >= 0); assert.notEqual(sections[text - 1]?.label, 'When');
   }
  }
  if (p.fouls.filter(f => f.timing === 'Dead ball' && f.status === 'Accepted').length >= 2) stacked++;
  if (['illegal-bat', 'illegal-kick'].includes(p.result.id)) assert.deepEqual(summarizePlay(p).details, []);
 }
 assert.ok(linked > 0); assert.ok(stacked > 0);
 const game = baseGame(); const result = baseResult();
 const fouls = [foul('holding', 'A', 'Running play', 30, game, result), foul('unsportsmanlike', 'A', 'After play', 32, game, result), foul('late-contact', 'A', 'After play', 32, game, result)];
 enforce(game, result, fouls);
 assert.ok(fouls.every(f => f.status === 'Accepted'));
 const falseStart = generatePlay({ action: 'Before snap', fouls: 'One' }, new Set(), rng(1))!;
 assert.notEqual(falseStart.fouls.find(f => f.id === 'false-start')?.status, 'Declined');
});


test('offsets and cancelled dead yardage have separate Outcome rows after the fouls', () => {
 const game = baseGame(); const result = baseResult();
 const make = (fouls: Foul[]) => ({ key: '', game, result, action: 'Pass' as const, fouls, enforcement: enforce(game, result, fouls) });
 for (const count of [2, 3]) {
  const fs = [foul('holding', 'A', 'Running play', 30, game, result), foul('contact', 'B', 'Running play', 31, game, result)];
  if (count === 3) fs.push(foul('help', 'A', 'Running play', 31, game, result));
  const p = make(fs); const sections = announcementSections(p);
  const outcome = sections.findIndex(s => s.label === 'Outcome');
  assert.equal(sections[outcome].text, count === 2 ? 'Both Fouls Offset.' : 'All Fouls Offset.');
  assert.match(sections[outcome - 1].label, /Foul/); assert.equal(sections[outcome + 1].label, 'Down');
  assert.ok(sections.filter(s => s.label.startsWith('Foul')).every(s => !/Offset|Cancelled/.test(s.text)));
 }
 const fs = [foul('unsportsmanlike', 'A', 'After play', 32, game, result), foul('unsportsmanlike', 'B', 'After play', 32, game, result)];
 const sections = announcementSections(make(fs));
 assert.deepEqual(sections.filter(s => s.label === 'Outcome').map(s => s.text), ['The Dead Ball Foul Yardage Cancels Out.']);
 assert.ok(sections.every(s => !/Penalty.*Cancelled/.test(s.text)));
 const same = make([foul('unsportsmanlike', 'A', 'After play', 32, game, result), foul('unsportsmanlike', 'A', 'After play', 32, game, result)]);
 assert.equal(announcementSections(same).filter(s => s.label === 'Outcome').length, 0);
});


test('generated declines only accompany another accepted live foul; dead penalties are never declined', () => {
 const random = rng(892371); let declines = 0, cancellations = 0;
 for (const variant of variants) for (let i = 0; i < 7000; i++) {
  const p = generatePlay({ variant, fouls: (['One', 'Two', 'Three', 'Four'] as const)[i % 4] }, new Set(), random)!;
  for (const f of p.fouls) {
   if (f.timing === 'Dead ball') assert.ok(['Accepted', 'Cancelled'].includes(f.status));
   if (f.status === 'Cancelled') cancellations++;
   if (f.status === 'Declined') {
    declines++; assert.equal(f.timing, 'Live ball');
    assert.ok(p.fouls.some(other => other !== f && other.timing === 'Live ball' && other.status === 'Accepted'), JSON.stringify(p));
   }
  }
 }
 assert.ok(declines > 0); assert.ok(cancellations > 0);
});


test('twenty percent of generated drills contain dead fouls across requested foul counts', () => {
 const random = rng(91823);
 for (const fouls of ['One', 'Two', 'Three', 'Four', 'Random'] as const) {
  let dead = 0, multiLive = 0;
  for (let i = 0; i < 5000; i++) {
   const p = generatePlay({ fouls, variant: 'Random' }, new Set(), random)!;
   assert.ok(p);
   if (p.fouls.some(f => f.timing === 'Dead ball')) dead++;
   else { assert.ok(p.fouls.every(f => f.timing === 'Live ball')); if (p.fouls.length > 1) multiLive++; }
  }
  assert.ok(dead > 850 && dead < 1150, `${fouls}: ${dead}/5000`);
  if (!['One', 'Random'].includes(fouls)) assert.ok(multiLive > 3800);
 }
 const before = generatePlay({ action: 'Before snap' }, new Set(), random)!;
 assert.ok(before.fouls.every(f => f.timing === 'Dead ball'));
});


test('When rows appear only at consecutive timing transitions in announcement order', () => {
 const game = baseGame(); const result = baseResult({ changed: true, owner: 'B', catchSpot: 50, end: 30 });
 const make = (phases: Foul['phase'][]) => {
  const fouls = phases.map((phase, i) => foul(['holding', 'contact', 'help', 'flag-guard'][i], 'A', phase, 35, game, result));
  return { key: '', game, result, action: 'Pass' as const, fouls, enforcement: { ...enforce(game, result, structuredClone(fouls)) } };
 };
 const allBefore = announcementSections(make(['At the snap', 'Pass in flight', 'Running play', 'Running play']));
 assert.deepEqual(allBefore.filter(s => s.label === 'When').map(s => s.text), ['Before the Change of Possession']);
 const split = announcementSections(make(['At the snap', 'Pass in flight', 'Return', 'Return']));
 assert.deepEqual(split.filter(s => s.label === 'When').map(s => s.text), ['Before the Change of Possession', 'After the Change of Possession']);
 assert.equal(split[split.findIndex(s => s.text === 'After the Change of Possession') + 1].label, 'Foul 3');
 const transitions = announcementSections(make(['Running play', 'Return', 'Running play', 'Return']));
 assert.equal(transitions.filter(s => s.label === 'When').length, 4);
 const dead = announcementSections(make(['During down', 'During down', 'After play', 'After play']));
 assert.deepEqual(dead.filter(s => s.label === 'When').map(s => s.text), ['During the Down, Dead Ball', 'After the Play']);
});


test('illegal motion and illegal shift never share a generated play', () => {
 const random = rng(601923); const seen = new Set<string>();
 for (const variant of variants) for (const fouls of ['One', 'Two', 'Three', 'Four', 'Random'] as const) for (let i = 0; i < 1000; i++) {
  const p = generatePlay({ variant, fouls }, new Set(), random)!;
  const ids = p.fouls.map(f => f.id); ids.forEach(id => seen.add(id));
  assert.ok(!(ids.includes('motion') && ids.includes('shift')), JSON.stringify(p));
 }
 assert.ok(seen.has('motion')); assert.ok(seen.has('shift'));
});


test('Tries and onside conversions never generate interceptions or in-play possession changes', () => {
 const random = rng(231002);
 for (const variant of variants) for (const action of ['Try', 'Onside conversion'] as const) {
  if (variant === 'Unified' && action === 'Onside conversion') continue;
  for (let i = 0; i < 2500; i++) {
   const p = generatePlay({ variant, action }, new Set(), random)!;
   assert.equal(p.result.changed, false); assert.equal(p.result.owner, 'A');
   assert.ok(!['interception', 'airborne-fumble'].includes(p.result.id));
   assert.ok(p.fouls.every(f => f.phase !== 'Return'));
   assert.doesNotMatch(summarizePlay(p).title, /Interception|Touchback|B Possession/);
   assert.doesNotMatch(announcement(p).join(' '), /Change of Possession|Possession Changes/i);
  }
 }
});
