import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { createClient } from '@libsql/client';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
const key = (n: number) => `p3:${n.toString(16).padStart(32, '0')}`;
async function ready(page: Page) {
 await expect(page.getByRole('button', { name: 'Next play', exact: true })).toBeEnabled();
 await expect(page.getByRole('region', { name: 'Play outcome' })).toBeVisible();
 const consent = page.getByRole('button', { name: /^Essential Cookies Only/ }); if (await consent.isVisible()) await consent.click();
}
const currentKey = (page: Page) => page.getByRole('region', { name: 'Play fouls' }).getAttribute('data-play-key');
async function next(page: Page) { await page.getByRole('button', { name: 'Next play', exact: true }).click(); await ready(page); }
async function browserProgress(page: Page, owner = 'guest', seen?: string[]) {
 return page.evaluate(({ owner, seen }) => new Promise<{ seen: string[] }>((resolve, reject) => {
  const open = indexedDB.open('caseplay-referee-practice', 2);
  open.onsuccess = () => {
   const db = open.result; const tx = db.transaction('progress', seen ? 'readwrite' : 'readonly');
   if (seen) tx.objectStore('progress').put({ version: 3, seen, pending: [] }, owner);
   const get = tx.objectStore('progress').get(owner); let value: { seen: string[] };
   get.onsuccess = () => { value = get.result; }; tx.oncomplete = () => { db.close(); resolve(value); }; tx.onerror = () => { db.close(); reject(tx.error); };
  }; open.onerror = () => reject(open.error);
 }), { owner, seen });
}

test('compact play facts, enforcement reveal, signals and previous/next shortcuts', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 await expect(page.locator('textarea')).toHaveCount(0);
 let first = await currentKey(page);
 await page.getByLabel('Fouls on the play').selectOption('One');
 for (let i = 0; i < 30; i++) { first = await currentKey(page); await next(page); if (await page.getByRole('region', { name: 'Referee signals' }).getByRole('img').count()) break; }
 await expect(page.getByRole('article', { name: 'Foul 1', exact: true })).toBeVisible();
 await expect(page.getByRole('region', { name: 'Referee signals' }).getByRole('img').first()).toBeVisible();
 expect(await page.locator('.signal-strip image').evaluateAll(async images => {
  for (const image of images) { const decoded = new Image(); decoded.src = (image as SVGImageElement).href.baseVal; await decoded.decode(); if (!decoded.naturalWidth) return false; }
  return true;
 })).toBe(true);
 await expect(page.locator('.signal-strip figcaption')).toHaveCount(0);
 const second = await currentKey(page); expect(second).not.toBe(first);
 await page.getByRole('button', { name: 'Previous play' }).click(); expect(await currentKey(page)).toBe(first);
 await page.getByRole('heading', { name: 'Referee Announcement', exact: true }).click();
 await page.keyboard.press('ArrowRight'); expect(await currentKey(page)).toBe(second);
 await page.keyboard.press('Space'); await ready(page); const third = await currentKey(page); expect(third).not.toBe(second);
 await page.keyboard.press('Backspace'); expect(await currentKey(page)).toBe(second);
 await page.keyboard.press('Enter');
 await expect(page.locator('.signal-strip')).toHaveClass(/unrevealed/);
 await expect(page.locator('.signal-image').first()).toBeVisible();
 expect(await page.locator('.signal-strip figure').first().evaluate(node => getComputedStyle(node).filter)).toContain('blur');
 await expect(page.locator('.foul-facts > div:nth-child(4)')).not.toContainText('Yards');
 await expect(page.locator('.foul-facts > div:nth-child(5)')).toContainText(/Accepted|Declined|Offset|Cancelled/);
 await page.keyboard.press('Enter'); await expect(page.getByRole('region', { name: 'Referee signals' }).getByRole('img').first()).toBeVisible();
 await page.getByRole('button', { name: 'Next play', exact: true }).focus();
 const beforeShortcut = await currentKey(page); await page.keyboard.press('ArrowRight'); await ready(page); expect(await currentKey(page)).not.toBe(beforeShortcut);
 expect(await page.getByLabel('Rules variant').locator('option').allTextContents()).toEqual(['Random', 'Traditional', 'Co-Rec', 'Unified']);
 await expect(page.getByLabel('Fouls on the play').locator('option', { hasText: /No foul/ })).toHaveCount(0);
 await page.getByLabel('Fouls on the play').selectOption('Four'); await next(page);
 await expect(page.getByRole('region', { name: 'Play fouls' }).getByRole('article')).toHaveCount(4);
 await expect(page.getByRole('button', { name: 'Recent variant history' })).toHaveCount(0);
 await expect(page.locator('.play-result')).toHaveCount(0);
 await expect(page.locator('.foul-row .penalty-bullet')).toHaveCount(4);
 await expect(page.locator('.foul-description .disqualified')).toHaveCount(0);
 for (const row of await page.locator('.foul-row').all()) {
  await expect(row.getByText('Calling Official', { exact: true })).toBeVisible();
  await expect(row.getByText('Enforcement spot', { exact: true })).toHaveCount(0);
  const hasDQ = await row.locator('[aria-label="Disqualification"]').count();
  expect((await row.locator('.foul-facts > div').first().textContent())!.includes('#')).toBe(Boolean(hasDQ));
 }
 await page.getByLabel('Rules variant').selectOption('Unified'); await next(page);
 await expect(page.getByLabel('Play type').locator('option[value="Punt"]')).toHaveCount(0);
 await page.getByLabel('Rules variant').selectOption('Traditional');
 await page.getByLabel('Clock mechanics').selectOption('2-Minute Mechanics'); await next(page); await expect(page.locator('.period-value')).toHaveText(/2nd|4th/); await expect(page.locator('.clock-value')).toHaveText(/^1:|^0:/);
 await page.getByLabel('Clock mechanics').selectOption('Run Clock');
 await page.getByLabel('Play type').selectOption('Try'); await next(page); await expect(page.locator('.down-value')).toHaveText('Try');
 await page.getByLabel('Play type').selectOption('Onside conversion'); await next(page); await expect(page.locator('.down-value')).toHaveText('Onside Conversion');
 await page.getByLabel('Play type').selectOption('Punt'); await next(page);
 for (const row of await page.locator('.foul-row').all()) await expect(row.locator('.foul-facts > div').first()).toContainText(/Kicking Team|Receiving Team/);
 expect((await page.locator('.scoreboard, .result-facts, .foul-facts, .next-state').allTextContents()).join(' ')).not.toMatch(/[AB]’s/);
 await page.getByLabel('Play type').selectOption('Run'); await page.getByLabel('Fouls on the play').selectOption('Two');
 for (let i = 0; i < 50; i++) { await next(page); if (await page.locator('.foul-facts > div:nth-child(5)').getByText('Declined', { exact: true }).count()) break; }
 await expect(page.locator('.foul-facts > div:nth-child(5)').getByText('Declined', { exact: true })).toBeVisible();
 expect((await page.locator('.foul-facts > div:nth-child(4)').allTextContents()).join(' ')).not.toContain('Declined');
 await expect(page.locator('.next-state')).toHaveCount(0);
 await expect(page.locator('.enforcement-toggle')).toHaveText('');
 await expect(page.locator('.enforcement-toggle svg')).toHaveCount(1);
 await expect(page.locator('.spoken-announcement p').last()).toBeVisible();
 await expect(page.locator('.section-badge').last()).toHaveText(/Down|Clock/);
 const typeSizes = await page.locator('.announcement-line').first().evaluate(row => [getComputedStyle(row.querySelector('.section-badge')!).fontSize, getComputedStyle(row.querySelector('p')!).fontSize]);
 expect(typeSizes[0]).toBe(typeSizes[1]);
 await expect(page.locator('.result-facts > :first-child')).toHaveClass(/rules-badge/);
 await expect(page.locator('.rules-badge')).toContainText(/Men's|Women's/);
 const numbers = await page.locator('.signal-strip figure').evaluateAll(nodes => nodes.map(node => Number(node.getAttribute('data-signal'))));
 expect(numbers.indexOf(10)).toBeGreaterThan(0); expect(numbers.length).toBeGreaterThanOrEqual(2);
 await page.getByLabel('Fouls on the play').selectOption('One'); await page.getByLabel('Play type').selectOption('Before snap'); await next(page);
 await expect(page.locator('.foul-facts > div:nth-child(3) dd')).toHaveText('—');
 await expect(page.locator('.section-badge[data-section="Foul"]')).toHaveCount(1);
 await expect(page.locator('.section-badge[data-section="Foul 1"]')).toHaveCount(0);

 await expect(page.locator('[data-app-version]')).toBeVisible();
});

test('one- through four-foul layouts fit the entire screen without scrolling or clipped facts', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 await page.getByLabel('Rules variant').selectOption('Traditional');
 await page.getByLabel('Play type').selectOption('Pass');
 for (const [width, height] of [[1440, 900], [1366, 768], [1024, 768], [390, 844], [360, 740], [844, 390]]) {
  await page.setViewportSize({ width, height });
  let rowHeight = 0;
  for (const amount of ['One', 'Two', 'Three', 'Four']) {
   await page.getByLabel('Fouls on the play').selectOption(amount); await next(page);
   await page.screenshot({ path: `tmp/referee-release-${width}x${height}-${amount}.png` });
   const sizes = await page.evaluate(() => {
    const main = document.querySelector('main')!;
    const rects = [...document.querySelectorAll('.foul-row h3, .foul-facts, .outcome-panel, .result-facts, .signal-strip, .play-navigation button, [data-public-site-footer]')].map(node => ({ text: node.textContent?.trim().slice(0, 45), top: node.getBoundingClientRect().top, bottom: node.getBoundingClientRect().bottom }));
    return { scrollHeight: main.scrollHeight, clientHeight: main.clientHeight, scrollWidth: main.scrollWidth, width: innerWidth, rects, headerTop: document.querySelector('.dashboard-header')!.getBoundingClientRect().top, navBottom: document.querySelector('[data-public-site-nav]')!.getBoundingClientRect().bottom, outcome: document.querySelector('.outcome-panel')!.scrollHeight, outcomeHeight: document.querySelector('.outcome-panel')!.clientHeight, cards: [...document.querySelectorAll('.foul-row')].map(node => ({ height: node.clientHeight, content: node.scrollHeight, text: node.querySelector('h3')?.textContent })) };
   });
   expect(sizes.scrollHeight, `${width}x${height} ${amount}: ${JSON.stringify(sizes)}`).toBeLessThanOrEqual(sizes.clientHeight + 1);
   const firstHeight = sizes.cards[0].height;
   if (!rowHeight) rowHeight = firstHeight; else expect(Math.abs(firstHeight - rowHeight), 'foul-count independent row height').toBeLessThanOrEqual(1);
   expect(sizes.scrollWidth).toBeLessThanOrEqual(width);
   const announcement = await page.locator('.outcome-panel').boundingBox(); const signals = await page.locator('.signal-strip').boundingBox();
   expect(signals!.x).toBeGreaterThanOrEqual(announcement!.x + announcement!.width); expect(Math.abs(signals!.height - announcement!.height)).toBeLessThanOrEqual(1);
   expect(sizes.outcome, `${width}x${height} ${amount}: announcement fit`).toBeLessThanOrEqual(sizes.outcomeHeight + 1);
   expect(sizes.headerTop).toBeGreaterThanOrEqual(sizes.navBottom);
   for (const rect of sizes.rects) { expect(rect.top, JSON.stringify(rect)).toBeGreaterThanOrEqual(0); expect(rect.bottom, `${width}x${height}: ${JSON.stringify(rect)}`).toBeLessThanOrEqual(height + 1); }
   for (const card of sizes.cards) expect(card.content, `${width}x${height} ${amount}: ${JSON.stringify(card)}`).toBeLessThanOrEqual(card.height + 1);
  }
  await page.screenshot({ path: `tmp/referee-release-${width}x${height}-final.png` });
 }
});

test('invisible browser history retains the latest 1,000 variants across reloads', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 await browserProgress(page, 'guest', Array.from({ length: 1200 }, (_, i) => key(i)));
 await next(page);
 const saved = await browserProgress(page); expect(saved.seen.length).toBe(1000); expect(saved.seen).not.toContain(key(200));
 await page.reload(); await ready(page);
 const reloaded = await browserProgress(page); expect(reloaded.seen.length).toBe(1000); expect(reloaded.seen).toContain(await currentKey(page));
});

test('account cap applies to stored rows, cross-device claims and private account history', async ({ browser, baseURL }) => {
 const db = createClient({ url: process.env.REFEREE_BROWSER_DATABASE_URL ?? 'file:caseplay-animation-test.db' });
 const secret = process.env.REFEREE_BROWSER_SESSION_SECRET ?? process.env.ACCOUNT_SESSION_SECRET ?? 'local-browser-test-session-secret-not-for-production';
 const accounts: string[] = []; const contexts: BrowserContext[] = [];
 async function account() {
  const id = randomUUID(); accounts.push(id); const token = randomBytes(32).toString('base64url'); const now = new Date().toISOString();
  await db.execute({ sql: 'INSERT INTO caseplay_accounts (id,email,created_at,updated_at) VALUES (?,?,?,?)', args: [id, `${id}@example.invalid`, now, now] });
  await db.execute({ sql: 'INSERT INTO caseplay_account_sessions (id,account_id,session_hash,expires_at,created_at) VALUES (?,?,?,?,?)', args: [randomUUID(), id, createHash('sha256').update(token).digest('hex'), new Date(Date.now() + 600000).toISOString(), now] });
  return { id, token };
 }
 async function device(token: string) {
  const context = await browser.newContext({ baseURL }); contexts.push(context);
  await context.addCookies([{ name: 'caseplay_account_session', value: `${token}.${createHmac('sha256', secret).update(token).digest('hex')}`, url: baseURL! }]); return context;
 }
 try {
  const user = await account(); const first = await device(user.token); const second = await device(user.token);
  const headers = { origin: baseURL!, 'x-caseplay-csrf': createHmac('sha256', secret).update(`csrf\0${user.token}`).digest('hex') };
  for (let offset = 0; offset < 1500; offset += 500) expect((await first.request.post('/api/account/referee-progress', { headers, data: { seen: Array.from({ length: 500 }, (_, i) => key(offset + i)) } })).status()).toBe(200);
  const saved = await (await first.request.get('/api/account/referee-progress')).json(); expect(saved.seen.length).toBe(1000); expect(saved.seen[0]).toBe(key(500));
  const stored = await db.execute({ sql: 'SELECT count(*) AS total FROM referee_practice_progress WHERE account_id=?', args: [user.id] }); expect(Number(stored.rows[0].total)).toBe(1000);
  const claims = await Promise.all([first.request.post('/api/account/referee-progress', { headers, data: { seen: [key(9000)], claim: true } }), second.request.post('/api/account/referee-progress', { headers, data: { seen: [key(9000)], claim: true } })]);
  expect(claims.map(r => r.status()).sort()).toEqual([200, 409]);
  const a = await first.newPage(); const b = await second.newPage();
  await a.goto('/tools/referee-announcement'); await ready(a); await b.goto('/tools/referee-announcement'); await ready(b);
  expect(await currentKey(a)).not.toBe(await currentKey(b));
  expect((await browserProgress(b, user.id)).seen.length).toBe(1000);
  await a.route('**/api/account/referee-progress', route => route.abort()); await next(a);
  const offlineKey = await currentKey(a); await a.unroute('**/api/account/referee-progress'); await next(a);
  const restored = await (await first.request.get('/api/account/referee-progress')).json(); expect(restored.seen).toContain(offlineKey); expect(restored.seen.length).toBe(1000);
  expect((await first.request.post('/api/account/referee-progress', { data: { seen: [key(12)] } })).status()).toBe(403);
  expect((await first.request.post('/api/account/referee-progress', { headers, data: { seen: ['bad'] } })).status()).toBe(400);
  const other = await account(); const isolated = await device(other.token); expect((await (await isolated.request.get('/api/account/referee-progress')).json()).seen).toEqual([]);
  expect((await first.request.get('/api/account/referee-progress')).headers()['cache-control']).toContain('no-store');
 } finally {
  for (const context of contexts) await context.close();
  for (const id of accounts) { await db.execute({ sql: 'DELETE FROM caseplay_account_sessions WHERE account_id=?', args: [id] }); await db.execute({ sql: 'DELETE FROM referee_practice_progress WHERE account_id=?', args: [id] }); await db.execute({ sql: 'DELETE FROM caseplay_accounts WHERE id=?', args: [id] }); }
  db.close();
 }
});
