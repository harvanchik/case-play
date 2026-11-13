import assert from 'node:assert/strict';
import test from 'node:test';
import { multiPracticeDefaults, updateMultiPracticeFilters, practiceCombinations, generatorFilters } from '../src/lib/referee-multi-filters';
import { generatePlay } from '../src/lib/referee-announcement';

test('multiple rules, plays and counts confine generated drills to legal selected combinations', () => {
 const state = { ...multiPracticeDefaults, variants: ['Traditional', 'Unified'], actions: ['Pass', 'Punt'], foulCounts: ['One', 'Three'], downs: ['3'], periods: ['2nd'] };
 const combinations = practiceCombinations(state);
 assert.equal(combinations.length, 6);
 let seed = 2026111261; const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
 for (const filters of combinations) for (let i = 0; i < 20; i++) {
  const p = generatePlay(generatorFilters(filters), new Set(), random); assert.ok(p);
  assert.ok(state.variants.includes(p.game.variant)); assert.ok(state.actions.includes(p.action)); assert.ok([1, 3].includes(p.fouls.length));
  assert.ok(p.game.variant !== 'Unified' || p.action !== 'Punt');
 }
});
test('incompatible controls reset, while compatible multi-selections survive', () => {
 const current = { ...multiPracticeDefaults, variants: ['Traditional'], actions: ['Punt'], foulCounts: ['Two', 'Four'] };
 const next = updateMultiPracticeFilters(current, 'variants', ['Unified']);
 assert.deepEqual(next.actions, ['*']); assert.deepEqual(next.foulCounts, ['Two', 'Four']);
 const pre = updateMultiPracticeFilters(current, 'actions', ['Before snap']); assert.deepEqual(pre.foulCounts, ['*']);
 assert.deepEqual(updateMultiPracticeFilters(current, 'actions', ['Pass', 'Punt']).foulCounts, ['Two', 'Four']);
});
test('empty selection never falls back to unselected rules, plays or counts', () => {
 for (const field of ['variants', 'actions', 'foulCounts', 'downs', 'periods', 'penalties'] as const) assert.deepEqual(practiceCombinations({ ...multiPracticeDefaults, [field]: [] }), []);
});

test('Random select-all includes four fouls and simultaneous-snap choices', () => {
 const combinations = practiceCombinations(multiPracticeDefaults);
 assert.ok(combinations.some(f => f.fouls === 'Four'));
 assert.ok(combinations.some(f => f.action === 'Simultaneous w/ Snap'));
 assert.ok(!combinations.some(f => f.action === 'Punt' && f.variant === 'Unified'));
 assert.ok(!combinations.some(f => ['Before snap', 'Simultaneous w/ Snap'].includes(f.action) && f.fouls !== 'One'));
});

test('Down and Period multi-selects generate the chosen periods and legal attempt combinations', () => {
 const state = { ...multiPracticeDefaults, variants: ['Traditional'], actions: ['Pass'], foulCounts: ['One'], downs: ['2', 'Try'], periods: ['1st', '4th'] };
 const combos = practiceCombinations(state); assert.equal(combos.length, 4);
 for (const filters of combos) {
  const p = generatePlay(generatorFilters(filters)); assert.ok(p); assert.equal(p.game.period, filters.period);
  assert.equal(p.game.stage, filters.down === 'Try' ? 'Try' : 'Scrimmage'); if (filters.down === 2) assert.equal(p.game.down, 2);
 }
 const ot = practiceCombinations({ ...state, downs: ['1', '3'], periods: ['Overtime'] }); assert.equal(ot.length, 2);
 for (const filters of ot) { const p = generatePlay(generatorFilters(filters)); assert.ok(p); assert.equal(p.game.stage, 'Overtime'); assert.equal(p.game.period, 'Overtime'); assert.equal(p.game.down, filters.down); assert.equal(p.game.clock, '—'); }
 assert.deepEqual(practiceCombinations({ ...state, variants: ['Unified'], periods: ['Overtime'] }), []);
 const changed = updateMultiPracticeFilters({ ...state, periods: ['Overtime'] }, 'clock', 'Run Clock'); assert.deepEqual(changed.periods, ['*']);
 const rules = updateMultiPracticeFilters({ ...state, periods: ['Overtime'] }, 'variants', ['Unified']); assert.deepEqual(rules.periods, ['*']);
});
