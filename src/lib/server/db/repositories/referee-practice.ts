import { and, asc, eq, sql } from 'drizzle-orm';
import type { Database } from '../connection';
import { refereePracticeProgress as progress } from '../schema';
import { historyLimit } from '../../../referee-announcement-model';
type Store = Pick<Database, 'select' | 'insert' | 'delete'>;
type Transaction = Parameters<Parameters<Database['transaction']>[0]>[0];
const queues = new WeakMap<Database, Promise<unknown>>();
async function write<T>(db: Database, operation: (tx: Transaction) => Promise<T>): Promise<T> {
 // Local libSQL opens a separate SQLite connection for each transaction. Serialize on the shared
 // client to avoid two requests holding connections needed by the other's commit.
 const run = (queues.get(db) ?? Promise.resolve()).catch(() => undefined).then(async () => {
  for (let attempt = 0; ; attempt++) {
   try { return await db.transaction(operation); }
   catch (error) {
    const code = (error as { code?: string; cause?: { code?: string } }).code ?? (error as { cause?: { code?: string } }).cause?.code;
    if (attempt >= 7 || code !== 'SQLITE_BUSY') throw error;
    await new Promise(resolve => setTimeout(resolve, 5 * 2 ** attempt));
   }
  }
 });
 queues.set(db, run);
 try { return await run; } finally { if (queues.get(db) === run) queues.delete(db); }
}
async function trim(db: Store, accountId: string) {
 await db.delete(progress).where(and(eq(progress.accountId, accountId), sql`(${progress.exerciseKey} NOT LIKE 'p3:%' OR ${progress.exerciseKey} NOT IN (SELECT exercise_key FROM referee_practice_progress WHERE account_id = ${accountId} ORDER BY created_at DESC, exercise_key DESC LIMIT ${historyLimit}))`));
}
async function nextTime(db: Store, accountId: string) {
 const rows = await db.select({ latest: sql<string | null>`max(${progress.createdAt})` }).from(progress).where(eq(progress.accountId, accountId));
 return Math.max(Date.now(), (Date.parse(rows[0]?.latest ?? '') || 0) + 1);
}
export async function readRefereeProgress(db: Database, accountId: string) {
 return write(db, async tx => {
  await trim(tx, accountId);
  const rows = await tx.select({ key: progress.exerciseKey }).from(progress).where(eq(progress.accountId, accountId)).orderBy(asc(progress.createdAt), asc(progress.exerciseKey)).limit(historyLimit);
  return rows.map(row => row.key);
 });
}
export async function mergeRefereeProgress(db: Database, accountId: string, keys: readonly string[]) {
 if (!keys.length) return;
 const unique = [...new Set(keys)].slice(-historyLimit);
 await write(db, async tx => {
  const base = await nextTime(tx, accountId);
  for (let i = 0; i < unique.length; i += 100) await tx.insert(progress).values(unique.slice(i, i + 100).map((exerciseKey, offset) => ({ accountId, exerciseKey, createdAt: new Date(base + i + offset).toISOString() }))).onConflictDoNothing();
  await trim(tx, accountId);
 });
}
export async function claimRefereeExercise(db: Database, accountId: string, exerciseKey: string) {
 return write(db, async tx => {
  const time = await nextTime(tx, accountId);
  const inserted = await tx.insert(progress).values({ accountId, exerciseKey, createdAt: new Date(time).toISOString() }).onConflictDoNothing().returning({ key: progress.exerciseKey });
  await trim(tx, accountId);
  return inserted.length === 1;
 });
}
