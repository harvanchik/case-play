import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile, mkdir, rm } from 'node:fs/promises';
import { randomUUID } from 'node:crypto';
import { createDatabase } from '../src/lib/server/db/connection';
import { claimRefereeExercise, mergeRefereeProgress, readRefereeProgress } from '../src/lib/server/db/repositories/referee-practice';
const key = (n: number) => `p3:${n.toString(16).padStart(32, '0')}`;
test('account history is capped at 1,000 in storage and read order, dedupes claims, and isolates owners', async () => {
 await mkdir('tmp', { recursive: true });
 const file = `tmp/referee-repo-${randomUUID()}.db`;
 const { db, client } = createDatabase({ url: `file:${file}` });
 try {
  await client.execute('PRAGMA foreign_keys=ON'); await client.execute('CREATE TABLE caseplay_accounts (id TEXT PRIMARY KEY NOT NULL)');
  await client.execute(await readFile(new URL('../drizzle/0010_referee_practice_progress.sql', import.meta.url), 'utf8'));
  await client.execute("INSERT INTO caseplay_accounts VALUES ('one'), ('two')");
  await mergeRefereeProgress(db, 'one', Array.from({ length: 500 }, (_, i) => key(i)));
  await mergeRefereeProgress(db, 'one', Array.from({ length: 500 }, (_, i) => key(i + 500)));
  await mergeRefereeProgress(db, 'one', Array.from({ length: 200 }, (_, i) => key(i + 1000)));
  const saved = await readRefereeProgress(db, 'one'); assert.equal(saved.length, 1000); assert.equal(saved[0], key(200)); assert.equal(saved.at(-1), key(1199));
  const rows = await client.execute("SELECT count(*) AS total FROM referee_practice_progress WHERE account_id='one'"); assert.equal(Number(rows.rows[0].total), 1000);
  assert.deepEqual(await readRefereeProgress(db, 'two'), []);
  const claims = await Promise.all([claimRefereeExercise(db, 'one', key(2000)), claimRefereeExercise(db, 'one', key(2000))]); assert.equal(claims.filter(Boolean).length, 1);
  assert.equal((await readRefereeProgress(db, 'one')).length, 1000);
  assert.equal(await claimRefereeExercise(db, 'one', key(200)), true); // evicted combinations may recur
  await client.execute("INSERT INTO referee_practice_progress VALUES ('two','v2/nirsa-1','2026-01-01')");
  assert.deepEqual(await readRefereeProgress(db, 'two'), []);
  await client.execute("DELETE FROM caseplay_accounts WHERE id='one'"); assert.deepEqual(await readRefereeProgress(db, 'one'), []);
 } finally { client.close(); await rm(file, { force: true }).catch(() => undefined); }
});
