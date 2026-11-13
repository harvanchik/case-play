import assert from 'node:assert/strict';
import test from 'node:test';
import { generatePlay } from '../src/lib/referee-announcement';
import { practiceCombinations, multiPracticeDefaults, generatorFilters } from '../src/lib/referee-multi-filters';
import { auditPlay } from './helpers/referee-audit';

test('before/after possession foul plays exceed five percent in default generator and UI mixtures, including PSK', () => {
 let seed = 2026111271; const random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; };
 const combos = practiceCombinations(multiPracticeDefaults);
 for (const mode of ['generator', 'ui']) {
  let both = 0; let psk = 0; let kept = 0; const actions = new Set<string>();
  for (let i = 0; i < 5000; i++) {
   const filters = mode === 'generator' ? { variant: 'Random' as const } : generatorFilters(combos[Math.floor(random() * combos.length)]);
   const p = generatePlay(filters, new Set(), random); assert.ok(p); assert.deepEqual(auditPlay(p, i), []);
   const live = p.fouls.filter(f => f.timing === 'Live ball');
   if (p.result.changed && live.some(f => f.phase !== 'Return' && f.special !== 'psk') && live.some(f => f.phase === 'Return')) { both++; actions.add(p.action); }
   if (live.some(f => f.special === 'psk') && live.some(f => f.team === 'A')) psk++;
   if (p.enforcement.label.startsWith('Clean hands')) {
    kept++; assert.equal(p.enforcement.owner, p.enforcement.safety === 'A' ? 'A' : 'B'); assert.ok(live.filter(f => f.team === 'A').every(f => f.status === 'Declined'));
    assert.ok(live.filter(f => f.team === 'B').every(f => f.phase === 'Return' || f.special === 'psk'));
    assert.equal(live.filter(f => f.status === 'Accepted').length, 1);
   }
  }
  assert.ok(both >= 250, `${mode}: ${both}/5000 before/after possession plays`);
  assert.ok(psk > 0 && kept > 0); for (const action of ['Pass', 'Run', 'Punt']) assert.ok(actions.has(action), action);
  console.log(`${mode}: ${both}/5000 before/after possession, ${psk} opposing-foul PSK drills, ${kept} clean-hands enforcements`);
 }
});
