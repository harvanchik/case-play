import { historyLimit } from './referee-announcement-model';
export { historyLimit };
export const progressFormat = 'caseplay-referee-progress';
export const progressStorageKey = 'caseplay-referee-announcement-v3';
export const isVariantKey = (key: unknown): key is string => typeof key === 'string' && /^p3:[a-f0-9]{32}$/.test(key);
export type Progress = { format: typeof progressFormat; version: 3; seen: string[]; pending: string[] };
export function recentKeys(keys: Iterable<string>): string[] {
 const ordered = new Set<string>();
 for (const key of keys) { ordered.delete(key); ordered.add(key); }
 return [...ordered].slice(-historyLimit);
}
export function parseProgress(value: unknown): Progress {
 if (!value || typeof value !== 'object' || !('seen' in value) || !Array.isArray(value.seen)) throw new Error('Choose a Referee Announcement history file.');
 if ('version' in value && value.version !== 3) throw new Error('This history file uses the previous case-play format. Generate new plays to start compact history.');
 if ('format' in value && value.format !== progressFormat) throw new Error('Choose a Referee Announcement history file.');
 if (value.seen.length > 10000 || !value.seen.every(isVariantKey)) throw new Error('Invalid variant history.');
 const seen = recentKeys(value.seen);
 const pending = 'pending' in value && Array.isArray(value.pending) ? value.pending.filter(isVariantKey).filter(key => seen.includes(key)) : [];
 return { format: progressFormat, version: 3, seen, pending: recentKeys(pending) };
}
export const progressSnapshot = (seen: Iterable<string>, pending: Iterable<string> = []): Progress => {
 const kept = recentKeys(seen);
 return { format: progressFormat, version: 3, seen: kept, pending: recentKeys(pending).filter(key => kept.includes(key)) };
};
function openHistory(): Promise<IDBDatabase> {
 return new Promise((resolve, reject) => {
  const request = indexedDB.open('caseplay-referee-practice', 2);
  request.onupgradeneeded = () => {
   const store = request.result.objectStoreNames.contains('progress') ? request.transaction!.objectStore('progress') : request.result.createObjectStore('progress');
   const cursor = store.openCursor();
   cursor.onsuccess = () => { const row = cursor.result; if (!row) return; const seen = Array.isArray(row.value?.seen) ? row.value.seen.filter(isVariantKey) : []; row.update(progressSnapshot(seen)); row.continue(); };
  };
  request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error);
 });
}
export async function loadProgress(owner = 'guest'): Promise<Progress> {
 let value: unknown;
 try {
  const db = await openHistory();
  try { value = await new Promise((resolve, reject) => { const request = db.transaction('progress').objectStore('progress').get(owner); request.onsuccess = () => resolve(request.result); request.onerror = () => reject(request.error); }); } finally { db.close(); }
 } catch { /* Local storage remains available as a fallback. */ }
 if (!value) { try { value = JSON.parse(localStorage.getItem(`${progressStorageKey}:${owner}`) ?? 'null'); } catch { /* Storage may be blocked. */ } }
 try { return parseProgress(value); } catch { return progressSnapshot([]); }
}
export async function saveProgress(seen: Iterable<string>, owner = 'guest', pending: Iterable<string> = []) {
 const value = progressSnapshot(seen, pending);
 try {
  const db = await openHistory();
  try { await new Promise<void>((resolve, reject) => { const tx = db.transaction('progress', 'readwrite'); tx.objectStore('progress').put(value, owner); tx.oncomplete = () => resolve(); tx.onerror = () => reject(tx.error); tx.onabort = () => reject(tx.error); }); } finally { db.close(); }
 } catch { localStorage.setItem(`${progressStorageKey}:${owner}`, JSON.stringify(value)); }
 try {
  localStorage.removeItem('caseplay-referee-announcement-v1');
  localStorage.removeItem(`caseplay-referee-announcement-v2:${owner}`);
 } catch { /* No legacy storage to clean up. */ }
}
