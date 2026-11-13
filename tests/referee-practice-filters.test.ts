import assert from 'node:assert/strict';
import test from 'node:test';
import { practiceDefaults, updatePracticeFilters } from '../src/lib/referee-practice-filters';

test('changing rules resets unsupported play, down and the whole penalty selection', () => {
 const next = updatePracticeFilters({ ...practiceDefaults, action: 'Punt', down: 'Onside conversion', penalties: ['kci', 'holding'], clock: 'Run Clock' }, 'variant', 'Unified');
 assert.equal(next.variant, 'Unified'); assert.equal(next.action, 'Any'); assert.equal(next.down, 'Any'); assert.deepEqual(next.penalties, ['*']); assert.equal(next.clock, 'Run Clock');
});
test('the latest play or foul count wins and compatible controls remain selected', () => {
 let next = updatePracticeFilters({ ...practiceDefaults, fouls: 'Four', down: 3 }, 'action', 'Before snap');
 assert.equal(next.action, 'Before snap'); assert.equal(next.fouls, 'Random'); assert.equal(next.down, 3);
 next = updatePracticeFilters(next, 'fouls', 'Four'); assert.equal(next.action, 'Any'); assert.equal(next.fouls, 'Four');
});
test('punt and attempt choices reset the other control in either direction', () => {
 assert.equal(updatePracticeFilters({ ...practiceDefaults, action: 'Punt' }, 'down', 'Try').action, 'Any');
 assert.equal(updatePracticeFilters({ ...practiceDefaults, down: 'Try' }, 'action', 'Punt').down, 'Any');
});
test('penalty changes reset conflicting play and count; play changes reset conflicting penalties', () => {
 const next = updatePracticeFilters({ ...practiceDefaults, action: 'Run', fouls: 'Four', down: 2 }, 'penalties', ['false-start']);
 assert.equal(next.action, 'Any'); assert.equal(next.fouls, 'Random'); assert.equal(next.down, 2); assert.deepEqual(next.penalties, ['false-start']);
 assert.deepEqual(updatePracticeFilters(next, 'action', 'Run').penalties, ['*']);
 assert.equal(updatePracticeFilters({ ...practiceDefaults, action: 'Run' }, 'penalties', ['dpi']).action, 'Any');
 assert.equal(updatePracticeFilters({ ...practiceDefaults, action: 'Run' }, 'penalties', ['holding']).action, 'Run');
});
test('rules shared by a grouped penalty and unrelated clock changes preserve valid selections', () => {
 const filters = { ...practiceDefaults, variant: 'Co-Rec' as const, action: 'Pass' as const, penalties: ['unified-reception'] };
 assert.deepEqual(updatePracticeFilters(filters, 'variant', 'Unified').penalties, ['unified-reception']);
 assert.deepEqual(updatePracticeFilters(filters, 'clock', '2-Minute Mechanics'), { ...filters, clock: '2-Minute Mechanics' });
});

test('Random rules preserve selections spanning mutually exclusive rulesets', () => {
 const filters = { ...practiceDefaults, penalties: ['diving', 'advancement'] };
 assert.deepEqual(updatePracticeFilters(filters, 'clock', 'Run Clock'), { ...filters, clock: 'Run Clock' });
});

test('selecting a single-opportunity penalty resets multi-foul counts and vice versa', () => {
 for (const id of ['roughing', 'dpi', 'kci', 'punt-procedure', 'tackle']) {
  const next = updatePracticeFilters({ ...practiceDefaults, fouls: 'Four' }, 'penalties', [id]);
  assert.equal(next.fouls, 'Random', id); assert.deepEqual(next.penalties, [id]);
  assert.deepEqual(updatePracticeFilters(next, 'fouls', 'Two').penalties, ['*'], id);
 }
});
