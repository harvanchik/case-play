import { test } from 'node:test';
import assert from 'node:assert/strict';
import { auditBatch } from './helpers/referee-audit';
for (const seed of [20261501, 20261502, 20261503, 20261504, 20261505, 20261506, 20261507, 20261601]) {
 test(`500-play rules, physics and signal audit (seed ${seed})`, () => {
  const result = auditBatch(seed);
  assert.equal(result.plays.length, 500);
  assert.deepEqual(result.findings, []);
 });
}
