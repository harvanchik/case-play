import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditPlay } from './helpers/referee-audit';
import { announcementFouls, createFoul, downLabel, enforce, generatePlay, variantKey, variants, penaltyTitleCase, summarizePlay, foulOn, ballStatus, announcementSignals, showsFoulSpot, announcementSections, rulesBadge, announcement, playType, penaltyAvailable, foulDefinitions, penaltyGroups, foulSpot } from '../src/lib/referee-announcement';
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
   if (f.timing === 'Dead ball') assert.ok(['Before snap', 'During down', 'After play'].includes(f.phase));
   if (f.id === 'grounding') { assert.equal(p.result.id, 'grounding'); assert.ok(f.spot < p.game.start); }
   if (f.special === 'psk') { assert.equal(p.action, 'Punt'); assert.equal(p.result.owner, 'B'); assert.ok(p.result.kickEnd > p.game.start); }
  }
  assert.ok(!(p.fouls.some(f => f.id === 'dpi') && p.fouls.some(f => f.id === 'opi')), JSON.stringify(p));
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
 assert.equal(downLabel(baseGame({ stage: 'Try', tryPoints: 3 })), 'Try for 3');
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
 assert.equal(downLabel(baseGame({ down: 4 }), 'Punt'), '4th Down (Punt)');
 assert.equal(downLabel(baseGame({ down: 3 }), 'Punt'), '3rd Down');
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
 for (const name of ['1st Down', '2nd Down', '3rd Down', '4th Down', 'Try for 1', 'Try for 2', 'Try for 3', 'Onside Conversion']) assert.ok(stages.has(name));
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

test('announcement puts declines first, followed by accepted live and dead fouls', () => {
 const game = baseGame(); const result = baseResult();
 const accepted = foul('motion', 'A', 'At the snap', 25, game, result);
 const declined = foul('holding', 'A', 'Running play', 30, game, result); declined.status = 'Declined';
 const after = foul('late-contact', 'B', 'After play', 32, game, result);
 const during = foul('illegal-equipment', 'A', 'During down', 30, game, result);
 const fouls = [accepted, after, declined, during]; const p = { key: '', game, result, action: 'Pass' as const, fouls, enforcement: enforce(game, result, fouls) };
 const text = announcement(p); assert.match(text[1], /^Holding.*Declined/); assert.ok(!text[1].includes('Yards'));
 assert.match(text[2], /^Illegal Motion.*Accepted/);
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
 assert.equal(sections[0].text, `The Result of the Play Is a Touchdown. The Offense Elects to Go for ${game.tryPoints}.`);
 assert.match(sections[2].text, /#35 Is Disqualified/); assert.doesNotMatch(sections[2].text, /The Player/);
 const scoringFoul = foul('holding', 'A', 'Running play', 76, game, result);
 assert.equal(announcementSections({ ...p, fouls: [scoringFoul], enforcement: enforce(game, result, [scoringFoul]) })[0].label, 'When');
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


test('equipment timing, mandatory conduct and linked interference reports stay consistent', () => {
 const random = rng(198); let linked = 0, stacked = 0;
 for (let i = 0; i < 12000; i++) {
  const p = generatePlay({ fouls: i % 2 ? 'Two' : 'Three' }, new Set(), random)!;
  for (const f of p.fouls) {
   assert.doesNotMatch(f.name, /Additional/);
   if (f.id === 'equipment') { assert.equal(f.timing === 'Dead ball', ['Before snap', 'During down', 'After play'].includes(f.phase)); assert.equal(f.signals.includes(7), f.timing === 'Dead ball'); }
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
  assert.ok(sections.filter(s => s.label.startsWith('Foul')).every(s => !/Offset|Cancelled|Yard Penalty|Half the Distance/.test(s.text)));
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
 assert.equal(transitions.filter(s => s.label === 'When').length, 2);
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


test('acceptance precedes yardage after declines and personal foul is reserved for dead titles', () => {
 for (const start of [5, 25]) {
  const game = baseGame({ start }); const result = baseResult({ end: start + 2 });
  const fs = [foul('holding', 'A', 'Running play', start, game, result), foul('contact', 'A', 'Running play', start, game, result), foul('fighting', 'A', 'After play', start + 2, game, result)];
  fs[0].status = 'Declined';
  const play = { key: '', game, result, action: 'Pass' as const, fouls: fs, enforcement: enforce(game, result, fs) };
  const lines = announcementSections(play).filter(s => s.label.startsWith('Foul')).map(s => s.text);
  assert.match(lines[0], /That Penalty Is Declined/); assert.doesNotMatch(lines[0], /Yard Penalty/);
  assert.match(lines[1], /^Illegal Contact, Offense, That Penalty Is Accepted\. (Half the Distance to the Goal|10-Yard Penalty)\./);
  assert.match(lines[2], /^Personal Foul · Fighting,.*That Penalty Is Accepted\. /);
  assert.equal(fs[1].name, 'Illegal Contact');
 }
});


test('final signals follow all foul reports and unsuccessful attempts end with no score', () => {
 const game = baseGame({ stage: 'Onside conversion', start: 60, target: 80, down: 1 });
 const result = baseResult({ id: 'illegal-kick', end: 58, catchSpot: 58, complete: false });
 const fs = [foul('illegal-kick', 'A', 'Running play', 58, game, result), foul('illegal-equipment', 'A', 'After play', 58, game, result)];
 const p = { key: '', game, result, action: 'Onside conversion' as const, fouls: fs, enforcement: enforce(game, result, fs) };
 assert.deepEqual(announcementSignals(p), [31, 7, 27, 9, 10]);
 const ordinary = baseGame(); const ordinaryResult = baseResult();
 const rough = foul('roughing', 'B', 'Pass in flight', 23, ordinary, ordinaryResult);
 const dead = foul('late-contact', 'A', 'After play', 32, ordinary, ordinaryResult);
 const fouls = [rough, dead];
 assert.deepEqual(announcementSignals({ ...p, game: ordinary, result: ordinaryResult, action: 'Pass', fouls, enforcement: enforce(ordinary, ordinaryResult, fouls) }), [34, 7, 38, 8]);
});

test('offsetting foul signals finish the group with one declination and omit down consequences', () => {
 const game = baseGame(); const result = baseResult();
 const fouls = [foul('motion', 'A', 'At the snap', 25, game, result), foul('roughing', 'B', 'Pass in flight', 23, game, result)];
 const p = { key: '', game, result, action: 'Pass' as const, fouls, enforcement: enforce(game, result, fouls) };
 assert.deepEqual(announcementSignals(p), [20, 34, 10]);
});


test('foul signals match the NIRSA penalty summary on pages 91–93', () => {
 const game = baseGame(); const result = baseResult();
 const expected: Record<string, number[]> = {
  delay: [7, 21], encroachment: [7, 18], 'false-start': [7, 19], 'illegal-snap': [7, 19], disconcerting: [7, 23],
  substitution: [22], formation: [19], motion: [20], shift: [20], advancement: [19],
  'illegal-backward': [35, 9], 'illegal-forward': [35, 9], grounding: [36, 9], 'illegal-reception': [19, 9], help: [44],
  'illegal-equipment': [7, 27], 'punt-procedure': [19], kci: [33], 'repeated-encroachment': [7, 18], opi: [33], dpi: [33],
  unsportsmanlike: [7, 27], strip: [38], hurdle: [38], 'late-contact': [7, 38], contact: [38], roughing: [34, 8],
  interlock: [38, 44], 'flag-removal': [38], 'flag-guard': [24], holding: [42], 'psk-holding': [42],
  'illegal-bat': [31], 'illegal-kick': [31], participation: [28], tamper: [38, 9, 47],
  'official-contact': [7, 27, 47], tackle: [38, 47], fighting: [7, 38, 47], equipment: [7, 23]
 };
 for (const [id, signals] of Object.entries(expected)) {
  const phase = signals[0] === 7 ? 'After play' : 'Running play';
  assert.deepEqual(foul(id, id === 'roughing' ? 'B' : 'A', phase, 25, game, result).signals, signals, id);
 }
});


test('completed attempts announce their result before fouls and finish with first down', () => {
 for (const stage of ['Try', 'Onside conversion'] as const) for (const good of [false, true]) {
  const game = baseGame({ stage, down: 1, start: 70, target: 80 });
  const result = baseResult({ id: good ? 'touchdown' : 'incomplete', end: good ? 80 : 70, complete: good, score: good ? 'A' : null });
  const fouls = [foul('fighting', 'B', 'After play', result.end, game, result)];
  const p = { key: '', game, result, action: stage, fouls, enforcement: enforce(game, result, fouls) };
  const sections = announcementSections(p);
  assert.equal(sections[0].label, 'Result'); assert.match(sections[0].text, good ? /Is Good/ : /Is No Good/);
  assert.equal(sections.find(s => s.label === 'Down')?.text, 'First Down.');
 }
});

test('turnovers and first downs omit team letters and retain punt roles', () => {
 const game = baseGame({ down: 4 });
 for (const [action, changed, expected] of [['Pass', false, 'Turnover on Downs.'], ['Pass', true, 'First Down.'], ['Punt', true, 'First Down, Receiving Team.']] as const) {
  const result = baseResult({ id: changed ? 'interception' : 'incomplete', complete: false, end: 30, owner: changed ? 'B' : 'A', changed, newSeries: changed });
  const fouls: Foul[] = [];
  const sections = announcementSections({ key: '', game, result, action, fouls, enforcement: enforce(game, result, fouls) });
  assert.equal(sections.find(s => s.label === 'Down')?.text, expected);
 }
});

test('Traditional gains survive spot enforcement while Unified uses LOS and loss of down', () => {
 const game = baseGame({ down: 3, start: 6, target: 20 }); const result = baseResult({ id: 'touchdown', end: 80, catchSpot: 11, score: 'A' });
 const f = foul('interlock', 'A', 'Running play', 72, game, result);
 const e = enforce(game, result, [f]); assert.equal(e.spot, 62); assert.equal(e.down, 1); assert.equal(f.lossOfDown, false);
 const unified = baseGame({ variant: 'Unified', length: 40, down: 3, start: 6, target: 20 });
 const ur = baseResult({ id: 'touchdown', end: 40, catchSpot: 11, score: 'A' });
 const uf = foul('interlock', 'A', 'Running play', 32, unified, ur);
 const ue = enforce(unified, ur, [uf]); assert.equal(ue.spot, 3); assert.equal(ue.down, 4); assert.equal(uf.lossOfDown, true);
});

test('a new Unified series sets its line to gain after succeeding-spot penalties', () => {
 const game = baseGame({ variant: 'Unified', length: 40, start: 14, target: 20, down: 1 }); const result = baseResult({ end: 13 });
 const fouls = [foul('shift', 'A', 'At the snap', 14, game, result), foul('illegal-equipment', 'B', 'During down', 13, game, result), foul('unsportsmanlike', 'B', 'After play', 13, game, result)];
 const e = enforce(game, result, fouls); assert.equal(e.spot, 29); assert.equal(e.down, 1); assert.equal(e.target, 40);
});

test('100 reproducible drills satisfy audited geometry, foul consequences and announcement invariants', () => {
 const random = rng(20261112);
 for (let i = 0; i < 100; i++) {
  const variant = variants[i % 3]; let action = (['Pass', 'Run', 'Try', 'Punt', 'Onside conversion'] as const)[Math.floor(i / 3) % 5];
  if (variant === 'Unified' && ['Punt', 'Onside conversion'].includes(action)) action = 'Pass';
  const p = generatePlay({ variant, action, fouls: (['One', 'Two', 'Three', 'Four'] as const)[i % 4] }, new Set(), random)!;
  assert.ok(p, 'drill ' + (i + 1));
  if (p.result.complete && !p.result.changed) assert.ok(p.result.catchSpot <= p.result.end, 'catch beyond dead ball: ' + (i + 1));
  assert.ok(p.enforcement.down >= 1 && p.enforcement.down <= 4);
  if (!p.enforcement.score && !p.enforcement.safety && p.enforcement.owner === 'A') assert.ok(p.enforcement.target > p.enforcement.spot);
  for (const f of p.fouls) {
   if (variant === 'Unified' && f.phase === 'At the snap') { assert.equal(f.lossOfDown, false); assert.equal(f.automaticFirst, false); }
   if (f.status !== 'Accepted') assert.equal(f.effectiveYards, 0);
   if (variant !== 'Unified' && p.game.stage !== 'Onside conversion' && ['holding', 'interlock', 'contact'].includes(f.id)) assert.equal(f.lossOfDown, false);
  }
  const sections = announcementSections(p); assert.ok(!announcement(p).join(' ').includes('First Down, Defense'));
  if (p.game.stage === 'Try' && p.enforcement.owner === 'B') { assert.equal(sections[0].label, 'Result'); assert.match(sections.find(s => s.label === 'Down')!.text, /First Down/); }
 }
});


test('clean hands handles three and four live fouls and selects the best receiving-team penalty', () => {
 for (const count of [3, 4]) {
  const game = baseGame(); const result = baseResult({ id: 'interception', changed: true, owner: 'B', end: 30, catchSpot: 55, newSeries: true });
  const fouls = [foul('holding', 'A', 'Return', 40, game, result), foul('help', 'B', 'Return', 40, game, result), foul('flag-guard', 'B', 'Return', 45, game, result)];
  if (count === 4) fouls.push(foul('contact', 'A', 'Return', 40, game, result));
  const e = enforce(game, result, fouls); assert.equal(e.owner, 'B'); assert.equal(e.spot, 55); assert.equal(e.down, 1);
  assert.equal(fouls[2].status, 'Accepted'); assert.ok(fouls.filter(f => f !== fouls[2]).every(f => f.status === 'Declined'));
 }
 const game = baseGame(); const result = baseResult({ id: 'interception', changed: true, owner: 'B', end: 66, catchSpot: 80 });
 const fouls = [foul('flag-guard', 'B', 'Return', 80, game, result), foul('holding', 'A', 'Return', 70, game, result)];
 const e = enforce(game, result, fouls); assert.equal(e.owner, 'A'); assert.ok(fouls.every(f => f.status === 'Offset'));
});

test('kicking-team snap fouls can enforce at the succeeding spot without returning possession to K', () => {
 const game = baseGame({ down: 4 }); const result = baseResult({ id: 'punt-return', owner: 'B', changed: true, newSeries: true, complete: false, end: 50, catchSpot: 60, kickEnd: 60 });
 for (const id of ['motion', 'shift', 'formation', 'participation']) {
  const f = foul(id, 'A', 'At the snap', 25, game, result); const e = enforce(game, result, [f]);
  assert.equal(e.owner, 'B'); assert.equal(e.spot, 50 - f.yards); assert.equal(e.down, 1);
 }
});

test('missing equipment at the snap is live and nullifies a successful Try when accepted', () => {
 const game = baseGame({ stage: 'Try', down: 1, start: 70, target: 80 }); const result = baseResult({ id: 'touchdown', end: 80, score: 'A' });
 const f = foul('equipment', 'A', 'At the snap', 70, game, result); assert.equal(f.timing, 'Live ball'); assert.deepEqual(f.signals, [23]);
 const e = enforce(game, result, [f]); assert.equal(e.score, null); assert.equal(e.owner, 'A'); assert.equal(e.spot, 65);
 const dead = foul('equipment', 'A', 'After play', 80, game, result); assert.deepEqual(dead.signals, [7, 23]);
});

test('Unified treated-dead conduct changes yardage without adding down consequences', () => {
 const game = baseGame({ variant: 'Unified', length: 40, stage: 'Try', start: 34, target: 40, down: 1 }); const result = baseResult({ id: 'incomplete', end: 34, complete: false });
 const fouls = [foul('motion', 'A', 'At the snap', 34, game, result), foul('roughing', 'B', 'Pass in flight', 32, game, result), foul('illegal-equipment', 'A', 'During down', 34, game, result)];
 const e = enforce(game, result, fouls); assert.equal(e.down, 1); assert.equal(e.owner, 'A'); assert.equal(e.spot, 24);
 assert.equal(fouls[2].lossOfDown, false); assert.equal(fouls[2].automaticFirst, false);
 assert.doesNotMatch(announcement({ key: '', game, result, action: 'Try', fouls, enforcement: e }).join(' '), /Loss of Down/);
});

test('200 additional seeded drills obey expanded physics and enforcement checks', () => {
 const random = rng(20261113); let blocked = 0, clean = 0;
 for (let i = 0; i < 200; i++) {
  const variant = variants[i % 3]; let action = (['Pass', 'Run', 'Try', 'Punt', 'Onside conversion'] as const)[Math.floor(i / 3) % 5];
  if (variant === 'Unified' && ['Punt', 'Onside conversion'].includes(action)) action = 'Pass';
  const p = generatePlay({ variant, action, fouls: (['One', 'Two', 'Three', 'Four'] as const)[i % 4] }, new Set(), random)!;
  const { game: g, result: r, enforcement: e } = p;
  if (r.id === 'punt-blocked') { blocked++; assert.equal(r.catchSpot, r.end); assert.equal(r.kickEnd, r.catchSpot); assert.ok(r.catchSpot < g.start); }
  if (r.complete && !r.changed) assert.ok(r.catchSpot <= r.end);
  for (const event of r.events) if (/^(Deflagged at|Out at) /.test(event)) assert.ok(event.endsWith(spot(r.end, 'A', 'B', g.length)), event);
  assert.ok(e.spot >= 0 && e.spot <= g.length); assert.ok(e.down >= 1 && e.down <= 4);
  if (!e.score && !e.safety) assert.ok(e.owner === 'A' ? e.target > e.spot : e.target < e.spot);
  if (r.intrinsic) assert.ok(p.fouls.some(f => f.id === r.intrinsic));
  for (const f of p.fouls) {
   if (g.variant === 'Unified' && f.timing === 'Dead ball') { assert.equal(f.lossOfDown, false); assert.equal(f.automaticFirst, false); }
   if (g.variant === 'Unified') assert.ok(!(f.id === 'tamper' && f.team === 'B'));
   if (f.id === 'equipment' && f.phase === 'At the snap') assert.equal(f.timing, 'Live ball');
   if (action === 'Punt' && r.owner === 'B' && !r.score && f.timing === 'Live ball' && f.team === 'A' && f.phase !== 'Return' && f.id !== 'kci') assert.equal(f.special, 'kick-option');
  }
  const live = p.fouls.filter(f => f.timing === 'Live ball');
  if (g.stage === 'Scrimmage' && r.changed && live.length > 2 && live.some(f => f.team === 'A') && live.some(f => f.team === 'B') && live.filter(f => f.team === 'B').every(f => f.phase === 'Return' || f.special === 'psk')) { clean++; if (live.every(f => f.status === 'Offset')) { assert.equal(e.owner, 'A'); assert.ok(live.some(f => f.team === 'B' && f.base === g.length && f.possessionAtFoul === 'B')); } else { assert.equal(e.owner, 'B'); assert.ok(live.filter(f => f.team === 'A').every(f => f.status === 'Declined')); } }
 }
 assert.ok(clean > 0);
 const puntRandom = rng(3917);
 for (let i = 0; i < 1000 && blocked === 0; i++) {
  const p = generatePlay({ action: 'Punt', fouls: 'One' }, new Set(), puntRandom)!;
  if (p.result.id === 'punt-blocked') { blocked++; assert.equal(p.result.catchSpot, p.result.end); assert.equal(p.result.kickEnd, p.result.end); assert.ok(p.result.catchSpot < p.game.start); }
 }
 assert.ok(blocked > 0);
});


test('Unified dead penalties crossing midfield award a new series after a consumed down', () => {
 const game = baseGame({ variant: 'Unified', length: 40, down: 1, start: 18, target: 20 });
 const result = baseResult({ id: 'unified-short-catch', end: 17, catchSpot: 17, passCrossesLine: false });
 const fouls = [foul('unified-reception', 'A', 'Running play', 17, game, result), foul('late-contact', 'B', 'After play', 17, game, result), foul('illegal-equipment', 'B', 'During down', 17, game, result)];
 const e = enforce(game, result, fouls); assert.equal(e.spot, 28); assert.equal(e.down, 1); assert.equal(e.target, 40);
});

test('overtime touchdowns announce the score and next Try with the opening score signal', () => {
 const game = baseGame({ stage: 'Overtime', start: 70, target: 80 }); const result = baseResult({ id: 'touchdown', end: 80, score: 'A' });
 const fouls = [foul('unsportsmanlike', 'B', 'After play', 80, game, result)];
 const p = { key: '', game, result, action: 'Pass' as const, fouls, enforcement: enforce(game, result, fouls) };
 assert.equal(announcementSections(p)[0].text, `The Result of the Play Is a Touchdown. The Offense Elects to Go for ${game.tryPoints}.`);
 assert.match(announcementSections(p).find(s => s.label === 'Down')!.text, /Try for 1/); assert.equal(announcementSignals(p)[0], 5);
});

test('a nullified Co-Rec possession change opens a closed down after a positive prior run', () => {
 const game = baseGame({ variant: 'Co-Rec', coStatus: 'Closed' });
 const result = baseResult({ id: 'airborne-fumble', complete: false, changed: true, owner: 'B', catchSpot: 50, end: 35 });
 const fouls = [foul('contact', 'B', 'Running play', 30, game, result), foul('holding', 'A', 'Return', 40, game, result)];
 const e = enforce(game, result, fouls); assert.equal(e.owner, 'A'); assert.equal(e.coStatus, 'Open'); assert.ok(fouls.every(f => f.status === 'Offset'));
});

test('goal-line safety enforcement omits impossible half-distance wording and signals the safety', () => {
 const game = baseGame({ start: 4, down: 2 }); const result = baseResult({ id: 'grounding', end: 0, catchSpot: 0, complete: false });
 const fouls = [foul('grounding', 'A', 'Running play', 0, game, result)];
 const p = { key: '', game, result, action: 'Pass' as const, fouls, enforcement: enforce(game, result, fouls) };
 assert.equal(p.enforcement.safety, 'B'); assert.doesNotMatch(announcement(p).join(' '), /Half the Distance/);
 assert.deepEqual(announcementSignals(p), [36, 9, 6, 8]);
});

test('result and earned-first-down signals follow announcement sections and clock includes 2:00', () => {
 const game = baseGame({ seconds: 120, clock: '2:00' }); const result = baseResult({ end: 45 });
 const fouls = [foul('unsportsmanlike', 'A', 'After play', 45, game, result)];
 const p = { key: '', game, result, action: 'Pass' as const, fouls, enforcement: enforce(game, result, fouls) };
 assert.deepEqual(announcementSignals(p), [7, 27, 8]); assert.ok(announcementSections(p).some(s => s.label === 'Clock'));
 for (const good of [true, false]) {
  const g = baseGame({ stage: 'Try', start: 70, target: 80, down: 1 }); const r = baseResult({ id: good ? 'touchdown' : 'incomplete', end: good ? 80 : 70, score: good ? 'A' : null, complete: good });
  const fs = [foul('fighting', 'B', 'After play', r.end, g, r)];
  const play = { key: '', game: g, result: r, action: 'Try' as const, fouls: fs, enforcement: enforce(g, r, fs) };
  if (good) assert.equal(announcementSignals(play)[0], 5); else assert.equal(announcementSignals(play).at(-1), 10);
 }
});


test('combined rules, down, clock, play and penalty filters strictly confine generated drills', () => {
 const random = rng(2026111201); const divisions = new Set<string>();
 for (let i = 0; i < 300; i++) {
  const p = generatePlay({ variant: "Men's/Women's", down: 3, action: 'Run', fouls: 'Four', clock: '2-Minute Mechanics', penalties: ['holding', 'contact'] }, new Set(), random)!;
  assert.ok(p); assert.equal(p.game.variant, 'Traditional'); divisions.add(p.game.division!);
  assert.equal(p.game.down, 3); assert.equal(p.action, 'Run'); assert.equal(p.fouls.length, 4); assert.ok(p.game.seconds < 120);
  assert.ok(p.fouls.every(f => ['holding', 'contact'].includes(f.id))); assert.ok(!p.game.coStatus);
 }
 assert.equal(divisions.size, 2);
 for (let i = 0; i < 50; i++) {
  const p = generatePlay({ variant: 'Unified', action: 'Run', down: 4, fouls: 'Four', penalties: ['holding'] }, new Set(), random)!;
  assert.ok(p); assert.ok(p.fouls.every(f => f.id === 'holding')); assert.equal(p.fouls.length, 4); assert.equal(p.game.down, 4);
 }
});

test('penalty selection never injects unselected intrinsic or disqualification penalties', () => {
 const random = rng(67123);
 for (const id of ['grounding', 'false-start', 'fighting', 'kci', 'psk-holding', 'illegal-reception', 'unified-reception']) {
  const variant = id === 'unified-reception' ? 'Unified' : id === 'illegal-reception' ? 'Co-Rec' : 'Traditional';
  const p = generatePlay({ variant, penalties: [id], fouls: 'One' }, new Set(), random)!;
  assert.ok(p, id); assert.deepEqual(p.fouls.map(f => f.id), [id]);
 }
 assert.equal(generatePlay({ variant: 'Unified', penalties: ['psk-holding'] }), null);
 assert.equal(generatePlay({ penalties: ['false-start'], fouls: 'Four' }), null);
 assert.equal(generatePlay({ penalties: ['false-start'], action: 'Pass' }), null);
 assert.equal(generatePlay({ action: 'Try', down: 3 }), null);
 assert.equal(generatePlay({ penalties: ['unknown'] }), null);
});

test('Unified penalty eligibility excludes punt and Co-Rec-only penalties', () => {
 for (const id of ['psk-holding', 'kci', 'punt-procedure', 'illegal-reception']) assert.equal(penaltyAvailable(id, 'Unified'), false);
 for (const id of ['holding', 'contact', 'unified-rush', 'unified-reception', 'diving', 'grounding']) assert.equal(penaltyAvailable(id, 'Unified'), true);
 assert.equal(penaltyAvailable('unified-rush', "Men's/Women's"), false);
 assert.equal(penaltyAvailable('illegal-reception', "Men's/Women's"), false);
 for (const f of foulDefinitions) assert.equal(penaltyAvailable(f.id, 'Random'), true);
});

test('accepted loss-of-down turnover uses the requested wording with no team letters', () => {
 const game = baseGame({ variant: 'Unified', length: 40, start: 10, target: 20, down: 4 });
 const result = baseResult({ id: 'incomplete', complete: false, end: 10 });
 const fouls = [foul('holding', 'B', 'Pass in flight', 13, game, result), foul('opi', 'A', 'Pass in flight', 13, game, result)];
 fouls[0].status = 'Declined';
 const p = { key: '', game, result, action: 'Pass' as const, fouls, enforcement: enforce(game, result, fouls) };
 assert.equal(announcementSections(p).find(s => s.label === 'Down')?.text, 'Loss of Down, Resulting in a Turnover on Downs.');
 assert.doesNotMatch(announcement(p).join(' '), /Team [AB]\b/);
});


test('every enabled penalty option produces only that penalty under compatible rules', () => {
 const random = rng(88812026);
 for (const variant of variants) for (const definition of foulDefinitions.filter(f => penaltyAvailable(f.id, variant))) {
  const p = generatePlay({ variant, penalties: [definition.id], fouls: 'One' }, new Set(), random);
  assert.ok(p, variant + ': ' + definition.id);
  assert.deepEqual(p.fouls.map(f => f.id), [definition.id]);
  assert.deepEqual(auditPlay(p, 1), [], variant + ': ' + definition.id);
  assert.doesNotMatch(announcement(p).join(' '), /Team [AB]\b/);
 }
});


test('attempts in the down filter honor run/pass and pre-snap play choices', () => {
 const random = rng(551180);
 for (const variant of variants) for (const action of ['Pass', 'Run', 'Before snap'] as const) {
  const p = generatePlay({ variant, down: 'Try', action, fouls: 'One' }, new Set(), random)!;
  assert.ok(p); assert.equal(p.game.stage, 'Try'); assert.equal(p.action, action); assert.equal(p.game.down, 1);
  if (action === 'Before snap') { assert.equal(p.result.id, 'no-snap'); assert.equal(p.enforcement.owner, 'A'); assert.match(announcement(p).join(' '), /Replay Try for/); }
 }
 const onside = generatePlay({ down: 'Onside conversion', action: 'Run', fouls: 'One' }, new Set(), random)!;
 assert.equal(onside.game.stage, 'Onside conversion'); assert.equal(onside.action, 'Run');
 assert.equal(generatePlay({ variant: 'Unified', down: 'Onside conversion' }), null);
 assert.equal(generatePlay({ down: 'Try', action: 'Punt' }), null);
});

test('simultaneous snap practice contains only snap-time fouls and respects selected penalties', () => {
 const random = rng(711200);
 for (const variant of variants) for (let i = 0; i < 100; i++) {
  const p = generatePlay({ variant, action: 'Simultaneous w/ Snap', down: 3, fouls: 'One', penalties: ['motion'] }, new Set(), random)!;
  assert.ok(p); assert.equal(p.game.down, 3); assert.equal(p.fouls.length, 1); assert.equal(p.fouls[0].phase, 'At the snap'); assert.equal(p.fouls[0].id, 'motion');
  assert.deepEqual(auditPlay(p, 1), []);
 }
 assert.equal(generatePlay({ action: 'Simultaneous w/ Snap', fouls: 'Two' }), null);
 assert.equal(generatePlay({ action: 'Simultaneous w/ Snap', penalties: ['holding'] }), null);
});

test('penalty menu groups base titles without losing team/rules enforcement variants', () => {
 const groups = penaltyGroups(); assert.equal(new Set(groups.map(g => g.label)).size, groups.length);
 assert.deepEqual(groups.find(g => g.label === 'Pass Interference')!.ids.sort(), ['dpi', 'opi']);
 assert.deepEqual(groups.find(g => g.label === 'Holding')!.ids.sort(), ['holding', 'psk-holding']);
 assert.ok(groups.find(g => g.label === 'Illegal Reception')!.rules.includes('Co-Rec'));
 assert.ok(groups.find(g => g.label === 'Diving')!.rules.includes('Unified'));
 assert.ok(groups.filter(g => g.rules.includes('Co-Rec')).every(g => ['Illegal Advancement', 'Illegal Reception'].includes(g.label)));
 assert.ok(!groups.some(g => /Receiving Team|Offense|Defense/.test(g.label)));
});


test('multiple and repeated selected fouls independently sample sensible yard lines', () => {
 const random = rng(2026111221); let varied = 0;
 for (let i = 0; i < 500; i++) {
  const p = generatePlay({ variant: 'Traditional', action: 'Run', fouls: 'Four', penalties: ['holding'] }, new Set(), random)!;
  assert.ok(p); assert.equal(p.fouls.length, 4); assert.ok(p.fouls.every(f => f.id === 'holding'));
  if (new Set(p.fouls.map(f => f.spot)).size > 1) varied++;
  assert.deepEqual(auditPlay(p, i + 1), []);
 }
 assert.ok(varied > 400, varied + '/500 have varied spots');
});

test('pass interference varies beyond the line and can occur in the receiving end zone', () => {
 const random = rng(2026111222); let endZone = 0; const offsets = new Set<number>();
 for (let i = 0; i < 1000; i++) {
  const p = generatePlay({ variant: 'Traditional', action: 'Pass', fouls: 'One', penalties: ['dpi', 'opi'] }, new Set(), random)!;
  const f = p.fouls[0]; assert.ok(f.spot > p.game.start); assert.ok(p.result.passCrossesLine); offsets.add(f.spot - p.game.start);
  if (!p.enforcement.score) assert.equal(f.base, p.game.start); else assert.equal(f.baseLabel, 'Try spot'); assert.equal(p.enforcement.safety, null);
  if (f.spot === p.game.length) endZone++;
 }
 assert.ok(offsets.size > 10); assert.ok(endZone > 0);
});

test('end-zone enforcement distinguishes the offense, defense, interference and a touchback', () => {
 const game = baseGame({ down: 3, start: 10, target: 20 }); const result = baseResult({ end: 30 });
 const holding = foul('holding', 'A', 'Running play', 0, game, result); const safety = enforce(game, result, [holding]);
 assert.equal(holding.base, 0); assert.equal(safety.safety, 'B'); assert.equal(safety.spot, 50);
 assert.match(announcement({ key: '', game, result, action: 'Run', fouls: [holding], enforcement: safety }).join(' '), /by Rule, This Is a Safety/i);
 assert.equal(foulSpot({ key: '', game, result, action: 'Run', fouls: [holding], enforcement: safety }, holding), 'A’s End Zone');
 for (const [id, team, at] of [['dpi', 'B', 80], ['opi', 'A', 80]] as const) {
  const f = foul(id, team, 'Pass in flight', at, game, result); const e = enforce(game, result, [f]);
  assert.equal(f.base, 10); assert.equal(e.safety, null); assert.equal(e.spot, id === 'dpi' ? 20 : 5);
 }
 const tb = baseResult({ id: 'interception', label: 'Interception · touchback', owner: 'B', changed: true, complete: false, catchSpot: 80, end: 66, newSeries: true });
 const againstA = foul('contact', 'A', 'Return', 80, game, tb); const a = enforce(game, tb, [againstA]);
 assert.equal(againstA.base, 66); assert.equal(a.owner, 'B'); assert.equal(a.spot, 56); assert.equal(a.safety, null);
 const againstB = foul('contact', 'B', 'Return', 75, game, tb); const b = enforce(game, tb, [againstB]);
 assert.equal(againstB.base, 75); assert.equal(b.spot, 77.5); assert.equal(b.safety, null);
 const guard = foul('flag-guard', 'B', 'Return', 80, game, tb); const c = enforce(game, tb, [guard]);
 assert.equal(c.safety, 'A'); assert.equal(c.spot, 30); assert.equal(c.owner, 'A');
 const retreat = baseResult({ id: 'safety', end: 0, safety: 'B', complete: false });
 const defense = foul('contact', 'B', 'Running play', 0, game, retreat); const d = enforce(game, retreat, [defense]);
 assert.equal(defense.base, 0); assert.equal(d.spot, 10); assert.equal(d.down, 3); assert.equal(d.safety, null);
 const punt = baseResult({ id: 'punt-return', owner: 'B', changed: true, complete: false, kickEnd: 50, catchSpot: 50, end: 35, newSeries: true });
 const ownK = foul('holding', 'A', 'During punt', 0, game, punt); const k = enforce(game, punt, [ownK]);
 assert.equal(ownK.base, 0); assert.equal(k.safety, 'B');
});

test('PSK fouls can occur in R’s own end zone while kick-catching interference stays at the catch', () => {
 const random = rng(2026111223); let endZone = 0;
 for (let i = 0; i < 300; i++) {
  const p = generatePlay({ action: 'Punt', variant: 'Traditional', fouls: 'One', penalties: ['psk-holding'] }, new Set(), random)!;
  const f = p.fouls[0]; assert.ok(f.spot > p.game.start + 1);
  if (f.spot === p.game.length) { endZone++; assert.equal(p.enforcement.safety, 'A'); }
 }
 assert.ok(endZone > 0);
 for (let i = 0; i < 100; i++) {
  const p = generatePlay({ action: 'Punt', fouls: 'One', penalties: ['kci'] }, new Set(), random)!;
  assert.equal(p.fouls[0].spot, p.result.kickEnd); assert.ok(p.fouls[0].spot < p.game.length);
 }
});

test('touchdown announcements state the elected Try and foul timing before each report', () => {
 for (const points of [1, 2, 3] as const) {
  const game = baseGame({ tryPoints: points }); const result = baseResult({ id: 'touchdown', score: 'A', end: 80 });
  const f = foul('roughing', 'B', 'Pass in flight', 30, game, result);
  const p = { key: '', game, result, action: 'Pass' as const, fouls: [f], enforcement: enforce(game, result, [f]) };
  const sections = announcementSections(p);
  assert.equal(sections[0].text, `The Result of the Play Is a Touchdown. The Offense Elects to Go for ${points}.`);
  assert.deepEqual(sections.slice(1, 3).map(s => s.label), ['When', 'Foul']);
  assert.equal(sections[1].text, 'During the Play');
  assert.equal(sections.find(s => s.label === 'Down')!.text, `Try for ${points}.`);
 }
 const game = baseGame(); const result = baseResult({ id: 'interception', changed: true, owner: 'B', score: 'B', end: 0 });
 const before = foul('roughing', 'B', 'Pass in flight', 30, game, result);
 const after = foul('holding', 'A', 'Return', 15, game, result);
 const dead = foul('late-contact', 'A', 'After play', 0, game, result);
 for (const [f, expected] of [[before, 'Before the Change of Possession'], [after, 'After the Change of Possession'], [dead, 'After the Play']] as const) {
  const p = { key: '', game, result, action: 'Pass' as const, fouls: [f], enforcement: enforce(game, result, [f]) };
  const sections = announcementSections(p); const index = sections.findIndex(s => s.label === 'Foul');
  assert.equal(sections[index - 1].label, 'When'); assert.equal(sections[index - 1].text, expected);
 }
});

test('single-opportunity penalties never repeat in filtered drills, including mixed selections', () => {
 const limited = ['roughing', 'dpi', 'opi', 'kci', 'punt-procedure', 'unified-rush', 'tackle', 'grounding', 'illegal-forward', 'illegal-backward', 'illegal-bat', 'illegal-kick', 'advancement', 'illegal-reception', 'unified-reception', 'tamper'];
 const random = rng(2026111241);
 for (const id of limited) {
  const variant = ['unified-rush', 'unified-reception'].includes(id) ? 'Unified' : ['advancement', 'illegal-reception'].includes(id) ? 'Co-Rec' : 'Traditional';
  const action = ['kci', 'punt-procedure'].includes(id) ? 'Punt' : ['advancement', 'illegal-backward', 'illegal-kick', 'illegal-bat', 'tackle'].includes(id) ? 'Run' : 'Pass';
  assert.equal(generatePlay({ variant, action, fouls: 'Two', penalties: [id] }, new Set(), random), null, `${id} cannot fill two slots`);
  for (let i = 0; i < 100; i++) {
   const p = generatePlay({ variant, action, fouls: 'Four', penalties: [id, 'holding', 'unsportsmanlike'] }, new Set(), random);
   assert.ok(p, `${id} mixed drill`);
   for (const singleton of limited) assert.ok(p.fouls.filter(f => f.id === singleton).length <= 1, `${singleton} repeated in ${id} drill`);
   assert.deepEqual(auditPlay(p, i), []);
  }
 }
 for (const id of ['roughing', 'dpi', 'kci', 'punt-procedure', 'unified-rush', 'tackle']) {
  const p = generatePlay({ variant: id === 'unified-rush' ? 'Unified' : 'Traditional', action: ['kci', 'punt-procedure'].includes(id) ? 'Punt' : id === 'tackle' ? 'Run' : 'Pass', fouls: 'Random', penalties: [id] }, new Set(), random);
  assert.ok(p, `${id} Random foul count remains usable`); assert.equal(p.fouls.length, 1); assert.equal(p.fouls[0].id, id);
 }
 for (const id of ['holding', 'contact', 'flag-guard', 'unsportsmanlike']) {
  const p = generatePlay({ variant: 'Traditional', action: 'Run', fouls: 'Four', penalties: [id] }, new Set(), random);
  assert.ok(p); assert.equal(p.fouls.length, 4); assert.ok(p.fouls.every(f => f.id === id));
 }
});

test('replayed Tries announce their chosen point value', () => {
 for (const tryPoints of [1, 2, 3] as const) {
  const game = baseGame({ stage: 'Try', start: 80 - [0, 3, 10, 20][tryPoints], target: 80, down: 1, tryPoints });
  const result = baseResult({ id: 'incomplete', complete: false, end: game.start });
  const f = foul('roughing', 'B', 'Pass in flight', game.start, game, result);
  const p = { key: '', game, result, action: 'Try' as const, fouls: [f], enforcement: enforce(game, result, [f]) };
  assert.equal(announcementSections(p).find(s => s.label === 'Down')!.text, `Replay Try for ${tryPoints}.`);
 }
});

test('Co-Rec reports next-down status after Down and assigns explicit genders to passes', () => {
 const random = rng(2026111251); const pairs = new Set<string>(); const ids = new Set<string>();
 for (let i = 0; i < 1500; i++) {
  const p = generatePlay({ variant: 'Co-Rec', action: 'Pass' }, new Set(), random)!;
  const sections = announcementSections(p); const down = sections.findIndex(s => s.label === 'Down');
  assert.equal(sections[down + 1].label, 'Status'); assert.equal(sections[down + 1].text, `This Down Is ${p.enforcement.coStatus}.`);
  if (p.result.id === 'sack') { assert.equal(p.result.passerGender, undefined); continue; }
  assert.ok(['Man', 'Woman'].includes(p.result.passerGender!)); if (['spike', 'grounding'].includes(p.result.id)) assert.equal(p.result.receiverGender, undefined); else assert.ok(['Man', 'Woman'].includes(p.result.receiverGender!));
  ids.add(p.result.id); if (p.result.receiverGender) pairs.add(`${p.result.passerGender}-${p.result.receiverGender}`);
  if (p.result.coPair === 'man-man') assert.equal(`${p.result.passerGender}-${p.result.receiverGender}`, 'Man-Man');
  if (p.result.coPair === 'woman-involved') assert.ok([p.result.passerGender, p.result.receiverGender].includes('Woman'));
  assert.ok(!summarizePlay(p).details.some(d => /Woman Involved|Man → Man/.test(d)));
 }
 assert.equal(pairs.size, 4); for (const id of ['complete', 'incomplete', 'interception', 'touchdown', 'grounding', 'illegal-forward']) assert.ok(ids.has(id), id);
 const p = generatePlay({ variant: 'Traditional' }, new Set(), random)!;
 assert.ok(!announcementSections(p).some(s => s.label === 'Status'));
});

test('announcements group offensive then defensive live fouls in phase order before chronological dead fouls', () => {
 const game = baseGame(); const result = baseResult();
 const late = foul('late-contact', 'A', 'After play', 32, game, result);
 const runA = foul('help', 'A', 'Running play', 31, game, result);
 const snap = foul('shift', 'A', 'At the snap', 25, game, result);
 const passB = foul('roughing', 'B', 'Pass in flight', 23, game, result);
 const runB = foul('flag-removal', 'B', 'Running play', 30, game, result);
 const during = foul('unsportsmanlike', 'B', 'During down', 30, game, result);
 const fouls = [late, runA, runB, during, passB, snap];
 assert.deepEqual(announcementFouls(fouls), [snap, runA, passB, runB, during, late]);
 const p = { key: '', game, result, action: 'Pass' as const, fouls, enforcement: enforce(game, result, fouls) };
 const rows = announcementSections(p).filter(s => s.label.startsWith('Foul'));
 assert.match(rows[0].text, /^Illegal Shift/); assert.match(rows[1].text, /^Helping the Runner/);
 assert.equal(announcementSignals(p)[0], 20);
});

test('clean hands and PSK require declining opponent fouls and enforce only the retained-team penalty', () => {
 const game = baseGame({ down: 3, start: 25 });
 const result = baseResult({ id: 'interception', changed: true, complete: false, owner: 'B', catchSpot: 60, end: 40 });
 const first = foul('shift', 'A', 'At the snap', 25, game, result);
 const returnFoul = foul('holding', 'B', 'Return', 50, game, result);
 const fouls = [returnFoul, first]; const e = enforce(game, result, fouls);
 assert.equal(e.owner, 'B'); assert.equal(e.down, 1); assert.equal(first.status, 'Declined'); assert.equal(returnFoul.status, 'Accepted'); assert.equal(e.spot, 60);
 const dirty = [foul('opi', 'A', 'Pass in flight', 45, game, result), foul('roughing', 'B', 'Pass in flight', 23, game, result), foul('holding', 'B', 'Return', 50, game, result)];
 const offset = enforce(game, result, dirty); assert.equal(offset.owner, 'A'); assert.ok(dirty.every(f => f.status === 'Offset')); assert.equal(offset.spot, game.start);
 const punt = { ...result, id: 'punt-return', label: 'Punt return', kickEnd: 60 };
 const k = foul('punt-procedure', 'A', 'During punt', 25, game, punt); const r = foul('psk-holding', 'B', 'During punt', 55, game, punt);
 const psk = enforce(game, punt, [k, r]); assert.equal(psk.owner, 'B'); assert.equal(k.status, 'Declined'); assert.equal(r.status, 'Accepted'); assert.equal(psk.spot, 70);
 const p = { key: '', game, result, action: 'Pass' as const, fouls, enforcement: e };
 assert.deepEqual(announcementSections(p).filter(s => s.label === 'When').map(s => s.text), ['Before the Change of Possession', 'After the Change of Possession']);
 for (const stage of ['Try', 'Overtime'] as const) {
  const g = { ...game, stage }; const fs = [foul('shift', 'A', 'At the snap', 25, g, result), foul('holding', 'B', 'Return', 50, g, result)];
  enforce(g, result, fs); assert.ok(fs.every(f => f.status === 'Offset'));
 }
});

test('Co-Rec status ends the signal sequence with the rulebook Open or Closed image', () => {
 for (const coStatus of ['Open', 'Closed'] as const) {
  const game = baseGame({ variant: 'Co-Rec', coStatus }); const result = baseResult({ id: 'incomplete', complete: false }); const f = foul('shift', 'A', 'At the snap', 25, game, result);
  const p = { key: '', game, result, action: 'Pass' as const, fouls: [f], enforcement: enforce(game, result, [f]) };
  assert.equal(announcementSignals(p).at(-1), coStatus === 'Open' ? 40 : 41);
 }
});

test('all declined fouls precede accepted fouls in stable occurrence order across teams', () => {
 const game = baseGame(); const result = baseResult();
 const accepted = foul('formation', 'A', 'At the snap', 25, game, result);
 const early = foul('roughing', 'B', 'Pass in flight', 24, game, result); early.status = 'Declined';
 const later = foul('help', 'A', 'Running play', 30, game, result); later.status = 'Declined';
 const samePhase = foul('holding', 'B', 'Running play', 31, game, result); samePhase.status = 'Declined';
 const dead = foul('unsportsmanlike', 'B', 'After play', 32, game, result);
 const fouls = [accepted, later, early, samePhase, dead];
 assert.deepEqual(announcementFouls(fouls), [early, later, samePhase, accepted, dead]);
 const p = { key: '', game, result, action: 'Pass' as const, fouls, enforcement: enforce(game, result, fouls) };
 const rows = announcementSections(p).filter(s => s.label.startsWith('Foul'));
 assert.ok(rows.slice(0, 3).every(s => s.text.includes('That Penalty Is Declined')));
 assert.ok(rows.slice(3).every(s => s.text.includes('That Penalty Is Accepted')));
 assert.equal(announcementSignals(p)[0], 34);
});
