import { test, expect, type Page, type BrowserContext } from '@playwright/test';
import { createClient } from '@libsql/client';
import { createHash, createHmac, randomBytes, randomUUID } from 'node:crypto';
const key = (n: number) => `p3:${n.toString(16).padStart(32, '0')}`;
async function ready(page: Page) {
 await expect(page.getByRole('button', { name: 'Next play', exact: true })).toBeEnabled();
 await expect(page.getByRole('region', { name: 'Play outcome' })).toBeVisible();
 const consent = page.getByRole('button', { name: /^Essential Cookies Only/ }); if (await consent.isVisible()) await consent.click();
}
async function selectControl(page: Page, label: string, value: string) {
 if (label === 'Play type' && ['Try', 'Onside conversion'].includes(value)) return selectControl(page, 'Down filter', value);
 if (label === 'Play type' && ['Punt', 'Run', 'Pass'].includes(value) && /Try|Onside/.test(await page.getByRole('combobox', { name: 'Down filter' }).innerText())) await selectControl(page, 'Down filter', 'Any');
 const names: Record<string, string> = { One: 'One Foul', Two: 'Two Fouls', Three: 'Three Fouls', Four: 'Four Fouls', 'Before snap': 'Pre-Snap', 'Onside conversion': 'Onside Conversion', '3': '3rd Down', Any: label === 'Down filter' ? 'Random Down' : 'Random Play' };
 await page.getByRole('combobox', { name: label, exact: true }).click();
 const list = page.getByRole('listbox', { name: label, exact: true });
 const text = names[value] ?? value;
 if (['Rules variant', 'Play type', 'Fouls on the play', 'Down filter', 'Period filter'].includes(label)) {
  const all = list.getByRole('option').first();
  if (text === await all.innerText()) { if (await all.getAttribute('aria-selected') !== 'true') await all.click(); }
  else { if (await all.getAttribute('aria-selected') !== 'true') await all.click(); await all.click(); await list.getByRole('option', { name: text, exact: true }).click(); }
  await page.getByRole('combobox', { name: label, exact: true }).press('Escape');
 } else await list.getByRole('option', { name: text, exact: true }).click();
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
 await selectControl(page, 'Fouls on the play', 'One');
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
 await page.getByRole('combobox', { name: 'Rules variant' }).click();
 expect((await page.getByRole('listbox', { name: 'Rules variant' }).getByRole('option').allTextContents()).map(s => s.trim())).toEqual(['Random', 'Traditional', "Men's/Women's", 'Co-Rec', 'Unified']);
 await page.getByRole('combobox', { name: 'Rules variant' }).press('Escape');
 await page.getByRole('combobox', { name: 'Fouls on the play' }).click(); await expect(page.getByRole('listbox', { name: 'Fouls on the play' }).getByRole('option', { name: /No foul/ })).toHaveCount(0); await page.getByRole('combobox', { name: 'Fouls on the play' }).press('Escape');
 await selectControl(page, 'Fouls on the play', 'Four'); await next(page);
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
 await selectControl(page, 'Rules variant', 'Unified'); await next(page);
 await page.getByRole('combobox', { name: 'Play type' }).click(); await expect(page.getByRole('listbox', { name: 'Play type' }).getByRole('option', { name: 'Punt', exact: true })).toHaveAttribute('aria-disabled', 'true'); await page.getByRole('combobox', { name: 'Play type' }).press('Escape');
 await selectControl(page, 'Rules variant', 'Traditional');
 await selectControl(page, 'Clock mechanics', '2-Minute Mechanics'); await next(page); await expect(page.locator('.period-value')).toHaveText(/2nd|4th/); await expect(page.locator('.clock-value')).toHaveText(/^1:|^0:/);
 await selectControl(page, 'Clock mechanics', 'Run Clock');
 await selectControl(page, 'Play type', 'Try'); await next(page); await expect(page.locator('.down-value')).toHaveText(/^Try for [123]$/);
 await selectControl(page, 'Play type', 'Onside conversion'); await next(page); await expect(page.locator('.down-value')).toHaveText('Onside Conversion');
 await selectControl(page, 'Play type', 'Punt'); await next(page);
 for (const row of await page.locator('.foul-row').all()) await expect(row.locator('.foul-facts > div').first()).toContainText(/Kicking Team|Receiving Team/);
 expect((await page.locator('.scoreboard, .result-facts, .foul-facts, .next-state').allTextContents()).join(' ')).not.toMatch(/[AB]’s/);
 await selectControl(page, 'Play type', 'Run'); await selectControl(page, 'Fouls on the play', 'Two');
 for (let i = 0; i < 50; i++) { await next(page); if (await page.locator('.foul-facts > div:nth-child(5)').getByText('Declined', { exact: true }).count()) break; }
 await expect(page.locator('.foul-facts > div:nth-child(5)').getByText('Declined', { exact: true })).toBeVisible();
 expect((await page.locator('.foul-facts > div:nth-child(4)').allTextContents()).join(' ')).not.toContain('Declined');
 await expect(page.locator('.next-state')).toHaveCount(0);
 await expect(page.getByRole('button', { name: 'Hide enforcement', exact: true })).toHaveText('');
 await expect(page.getByRole('button', { name: 'Hide enforcement', exact: true }).locator('svg')).toHaveCount(1);
 await expect(page.locator('.spoken-announcement p').last()).toBeVisible();
 await expect(page.locator('.section-badge').last()).toHaveText(/Down|Clock/);
 const typeSizes = await page.locator('.announcement-line').first().evaluate(row => [getComputedStyle(row.querySelector('.section-badge')!).fontSize, getComputedStyle(row.querySelector('p')!).fontSize]);
 expect(typeSizes[0]).toBe(typeSizes[1]);
 await expect(page.locator('.result-facts > :first-child')).toHaveClass(/rules-badge/);
 await expect(page.locator('.rules-badge')).toContainText(/Men's|Women's/);
 const numbers = await page.locator('.signal-strip figure').evaluateAll(nodes => nodes.map(node => Number(node.getAttribute('data-signal'))));
 expect(numbers.indexOf(10)).toBeGreaterThan(0); expect(numbers.length).toBeGreaterThanOrEqual(2);
 await selectControl(page, 'Fouls on the play', 'One'); await selectControl(page, 'Play type', 'Before snap'); await next(page);
 await expect(page.locator('.foul-facts > div:nth-child(3) dd')).toHaveText('—');
 await expect(page.locator('.section-badge[data-section="Foul"]')).toHaveCount(1);
 await expect(page.locator('.section-badge[data-section="Foul 1"]')).toHaveCount(0);

 await expect(page.locator('[data-app-version]')).toBeVisible();
});

test('one- through four-foul layouts fit the tool while the full-size footer scrolls below it', async ({ page }) => {
 await page.addInitScript(() => { let seed = 20261112; Math.random = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296; }; });
 await page.goto('/tools/referee-announcement'); await ready(page);
 await selectControl(page, 'Rules variant', 'Traditional');
 await selectControl(page, 'Play type', 'Pass');
 for (const [width, height] of [[1440, 900], [1366, 768], [1024, 768], [390, 844], [360, 740], [844, 390]]) {
  await page.setViewportSize({ width, height });
  let rowHeight = 0;
  for (const amount of ['One', 'Two', 'Three', 'Four']) {
   await selectControl(page, 'Fouls on the play', amount); await next(page);
   await page.locator('main.referee-screen').evaluate(main => main.scrollTop = 0);
   await page.screenshot({ path: `tmp/referee-publish-final-${width}x${height}-${amount}.png` });
   const sizes = await page.evaluate(() => {
    const main = document.querySelector('main')!;
    const rects = [...document.querySelectorAll('.foul-row h3, .foul-facts, .outcome-panel, .result-facts, .signal-strip, .play-navigation button')].map(node => ({ text: node.textContent?.trim().slice(0, 45), top: node.getBoundingClientRect().top, bottom: node.getBoundingClientRect().bottom }));
    return { scrollHeight: main.scrollHeight, clientHeight: main.clientHeight, scrollWidth: main.scrollWidth, width: innerWidth, rects, headerTop: document.querySelector('.dashboard-header')!.getBoundingClientRect().top, navBottom: document.querySelector('[data-public-site-nav]')!.getBoundingClientRect().bottom, outcome: document.querySelector('.outcome-panel')!.scrollHeight, outcomeHeight: document.querySelector('.outcome-panel')!.clientHeight, cards: [...document.querySelectorAll('.foul-row')].map(node => ({ height: node.clientHeight, content: node.scrollHeight, text: node.querySelector('h3')?.textContent })) };
   });
   expect(sizes.scrollHeight, `${width}x${height} ${amount}: footer scroll space`).toBeGreaterThan(sizes.clientHeight);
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
  await page.screenshot({ path: `tmp/referee-publish-final-${width}x${height}-final.png` });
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


test('penalty and down filters combine with rules and disable unsupported Unified penalties', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 await selectControl(page, 'Rules variant', "Men's/Women's"); await selectControl(page, 'Play type', 'Run'); await selectControl(page, 'Down filter', '3'); await selectControl(page, 'Fouls on the play', 'Four');
 const penalty = page.getByRole('combobox', { name: 'Penalty filter' }); await penalty.click();
 const list = page.getByRole('listbox', { name: 'Penalty filter' });
 await list.getByRole('option', { name: 'All Penalties', exact: true }).click();
 await list.getByRole('option').filter({ has: page.locator('.option-name', { hasText: /^Holding$/ }) }).click(); await penalty.press('Escape');
 await next(page); await expect(page.locator('.down-value')).toHaveText('3rd Down'); await expect(page.locator('.rules-badge')).toHaveText(/Men's|Women's/);
 await expect(page.locator('.foul-row')).toHaveCount(4); for (const row of await page.locator('.foul-description h3').all()) await expect(row).toHaveText('Holding');
 await selectControl(page, 'Rules variant', 'Unified'); await penalty.click();
 for (const name of ['Kick Catching Interference', 'Illegal Punt Procedure']) await expect(list.getByRole('option').filter({ has: page.locator('.option-name', { hasText: new RegExp('^' + name + '$') }) })).toHaveAttribute('aria-disabled', 'true');
 await penalty.press('Escape'); await next(page); await expect(page.locator('.rules-badge')).toHaveText('Unified'); await expect(page.locator('.foul-row')).toHaveCount(4);
 await page.screenshot({ path: 'tmp/referee-custom-controls-desktop.png', fullPage: true });
 await page.setViewportSize({ width: 390, height: 844 }); await penalty.click();
 const box = await list.boundingBox(); expect(box!.x).toBeGreaterThanOrEqual(0); expect(box!.x + box!.width).toBeLessThanOrEqual(390);
 await list.getByRole('option', { name: 'All Penalties', exact: true }).click();
 await list.getByRole('option', { name: 'All Penalties', exact: true }).click();
 await list.getByRole('option').filter({ has: page.locator('.option-name', { hasText: /^False Start$/ }) }).click(); await penalty.press('Escape');
 await expect(page.getByRole('combobox', { name: 'Play type' })).toContainText('Random Play');
 await expect(page.getByRole('combobox', { name: 'Fouls on the play' })).toContainText('Random');
 await next(page); await expect(page.locator('.foul-row')).toHaveCount(1);
 await expect(page.locator('.foul-description h3')).toHaveText('False Start');
 await expect(page.getByRole('status')).toHaveCount(0);
});

test('hidden enforcement conceals disqualification yardage until revealed', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 const penalty = page.getByRole('combobox', { name: 'Penalty filter' }); await penalty.click();
 const list = page.getByRole('listbox', { name: 'Penalty filter' });
 await list.getByRole('option', { name: 'All Penalties', exact: true }).click();
 await list.getByRole('option').filter({ has: page.locator('.option-name', { hasText: /^Fighting$/ }) }).click(); await penalty.press('Escape');
 await next(page); await expect(page.locator('.foul-facts [aria-label="Disqualification"]').first()).toBeVisible();
 await page.getByRole('button', { name: 'Hide enforcement', exact: true }).click();
 for (const indicator of await page.locator('.foul-facts [aria-label="Disqualification"]').all()) await expect(indicator).not.toBeVisible();
 for (const yardage of await page.locator('.foul-facts > div:nth-child(4) dd').all()) await expect(yardage).toHaveText('—');
 await page.getByRole('button', { name: 'Show enforcement', exact: true }).click();
 await expect(page.locator('.foul-facts [aria-label="Disqualification"]').first()).toBeVisible();
});
