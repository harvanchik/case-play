import { test, expect, type Page } from '@playwright/test';
async function ready(page: Page) {
 await expect(page.getByRole('button', { name: 'Next play', exact: true })).toBeEnabled();
 const consent = page.getByRole('button', { name: /^Essential Cookies Only/ }); if (await consent.isVisible()) await consent.click();
}
async function select(page: Page, name: string, text: string) {
 await page.getByRole('combobox', { name, exact: true }).click();
 const list = page.getByRole('listbox', { name, exact: true });
 if (['Rules variant', 'Play type', 'Fouls on the play', 'Down filter', 'Period filter'].includes(name)) {
  const all = list.getByRole('option').first(); const option = list.getByRole('option', { name: text, exact: true });
  if (text === await all.innerText()) { if (await all.getAttribute('aria-selected') !== 'true') await all.click(); }
  else { if (await all.getAttribute('aria-selected') !== 'true') await all.click(); await all.click(); await option.click(); }
  await page.getByRole('combobox', { name, exact: true }).press('Escape');
 } else await list.getByRole('option', { name: text, exact: true }).click();
}
test('custom controls support keyboard, focus, outside click and the reorganized play/down choices', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 await expect(page.locator('.filters select')).toHaveCount(0); await expect(page.getByRole('combobox')).toHaveCount(7);
 const rules = page.getByRole('combobox', { name: 'Rules variant' });
 await rules.focus(); await rules.press('ArrowDown');
 expect((await page.getByRole('listbox', { name: 'Rules variant' }).getByRole('option').allTextContents()).map(text => text.trim())).toEqual(['Random', 'Traditional', "Men's/Women's", 'Co-Rec', 'Unified']);
 await rules.press(' '); await rules.press('ArrowDown'); await rules.press('Enter'); await rules.press('Escape'); await expect(rules).toContainText('Traditional'); await expect(rules).toBeFocused();
 await rules.press('Enter'); await rules.press('Escape'); await expect(rules).toHaveAttribute('aria-expanded', 'false');
 await rules.press('F4'); await expect(rules).toHaveAttribute('aria-expanded', 'true'); await rules.press('Alt+ArrowUp'); await expect(rules).toHaveAttribute('aria-expanded', 'false');
 await rules.press('Enter'); await rules.press('Tab'); await expect(page.getByRole('combobox', { name: 'Play type' })).toBeFocused(); await expect(rules).toHaveAttribute('aria-expanded', 'false');
 await page.getByRole('combobox', { name: 'Play type' }).press('Enter');
 const play = page.getByRole('listbox', { name: 'Play type' });
 expect((await play.getByRole('option').allTextContents()).map(text => text.trim())).toEqual(['Random Play', 'Pass', 'Run', 'Punt', 'Pre-Snap', 'Simultaneous w/ Snap']);
 await page.getByRole('heading', { level: 1 }).click(); await expect(play).not.toBeVisible();
 await select(page, 'Down filter', 'Try'); await select(page, 'Play type', 'Run');
 await page.getByRole('button', { name: 'Next play', exact: true }).click(); await ready(page); await expect(page.locator('.down-value')).toHaveText(/^Try for [123]$/);
 await select(page, 'Play type', 'Pre-Snap'); await select(page, 'Fouls on the play', 'One Foul');
 await page.getByRole('button', { name: 'Next play', exact: true }).click(); await ready(page); await expect(page.locator('.result-facts')).toContainText('Ball Remains Dead');
 await select(page, 'Rules variant', 'Unified'); await expect(rules).toContainText('Unified');
 await select(page, 'Down filter', 'Random Down');
 const down = page.getByRole('combobox', { name: 'Down filter' }); await down.focus(); await down.press('Home'); await down.press(' '); await down.press('End'); await down.press('Enter'); await down.press('Escape'); await expect(down).toContainText('Try');
 const key = await page.locator('.foul-board').getAttribute('data-play-key'); await down.press('ArrowLeft'); expect(await page.locator('.foul-board').getAttribute('data-play-key')).toBe(key);
});
test('penalty options have unique titles, muted rulesets, square green checks and an All Penalties option', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 const trigger = page.getByRole('combobox', { name: 'Penalty filter' }); await trigger.click();
 const list = page.getByRole('listbox', { name: 'Penalty filter' });
 const all = list.getByRole('option', { name: 'All Penalties', exact: true }); await expect(all).toHaveAttribute('aria-selected', 'true');
 await expect(list.locator('.option-name', { hasText: /^Holding$/ })).toHaveCount(1); await expect(list.locator('.option-name', { hasText: /^Pass Interference$/ })).toHaveCount(1);
 await expect(list.getByRole('option').filter({ has: page.locator('.option-name', { hasText: /^Diving$/ }) }).locator('.option-detail')).toHaveText('Unified');
 const holding = list.getByRole('option').filter({ has: page.locator('.option-name', { hasText: /^Holding$/ }) });
 await all.click(); await holding.click(); await expect(holding).toHaveAttribute('aria-selected', 'true'); await expect(all).toHaveAttribute('aria-selected', 'false');
 const checkbox = holding.locator('.checkbox'); expect(await checkbox.evaluate(e => getComputedStyle(e).borderRadius)).toBe('0px');
 expect(await checkbox.locator('svg').evaluate(e => getComputedStyle(e).stroke)).toBe('rgb(21, 128, 61)');
 await all.click(); await expect(all).toHaveAttribute('aria-selected', 'true'); await expect(holding).toHaveAttribute('aria-selected', 'true');
 await all.click(); await expect(holding).toHaveAttribute('aria-selected', 'false');
 await trigger.press('Home'); await trigger.press('ArrowDown'); await trigger.press(' '); await expect(trigger).toContainText('1 Selected');
 await trigger.press('Escape'); await expect(trigger).toBeFocused();
 await select(page, 'Rules variant', 'Unified'); await trigger.click();
 await expect(list.getByRole('option').filter({ has: page.locator('.option-name', { hasText: /^Kick Catching Interference$/ }) })).toHaveAttribute('aria-disabled', 'true');
 await page.setViewportSize({ width: 390, height: 844 });
 const box = await list.boundingBox(); expect(box!.x).toBeGreaterThanOrEqual(0); expect(box!.x + box!.width).toBeLessThanOrEqual(390);
 await page.screenshot({ path: 'tmp/referee-custom-controls-mobile.png', fullPage: true });
});


test('title matches Play Builder and equal-width filter menus open at their input left edges', async ({ page }) => {
 const titleMetrics = async () => page.locator('h1').evaluate(element => {
  const style = getComputedStyle(element); const box = element.getBoundingClientRect(); const header = getComputedStyle(element.parentElement!);
  return { font: style.fontSize, margin: style.margin, padding: style.padding, y: box.y, height: box.height, center: box.x + box.width / 2, headerPadding: header.padding };
 });
 for (const viewport of [{ width: 1440, height: 1100 }, { width: 1200, height: 800 }]) {
  await page.setViewportSize(viewport); await page.goto('/play-builder'); const builder = await titleMetrics();
  await page.goto('/tools/referee-announcement'); await ready(page); const referee = await titleMetrics();
  expect(referee.font).toBe(builder.font); expect(referee.margin).toBe(builder.margin); expect(referee.padding).toBe(builder.padding); expect(referee.headerPadding).toBe(builder.headerPadding);
  expect(Math.abs(referee.y - builder.y)).toBeLessThan(1); expect(Math.abs(referee.center - builder.center)).toBeLessThan(1); expect(referee.height).toBe(builder.height);
 }
 for (const viewport of [{ width: 1440, height: 1100 }, { width: 390, height: 844 }]) {
  await page.setViewportSize(viewport);
  const widths = await page.getByRole('combobox').evaluateAll(elements => elements.map(e => e.getBoundingClientRect().width));
  expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
  for (const name of ['Rules variant', 'Play type', 'Fouls on the play', 'Clock mechanics', 'Down filter', 'Period filter', 'Penalty filter']) {
   const input = page.getByRole('combobox', { name, exact: true }); await input.click();
   const menu = page.getByRole('listbox', { name, exact: true }); const box = await menu.boundingBox(); const field = await input.boundingBox();
   expect(Math.abs(box!.x - field!.x)).toBeLessThan(1); expect(box!.x + box!.width).toBeLessThanOrEqual(viewport.width);
   await input.press('Escape');
  }
  await page.getByRole('combobox', { name: 'Penalty filter' }).click(); await page.screenshot({ path: 'tmp/referee-aligned-filters-' + viewport.width + '.png', fullPage: true }); await page.getByRole('combobox', { name: 'Penalty filter' }).press('Escape');
 }
 await page.goto('/changelog'); await expect(page.getByRole('region', { name: 'Referee Announcement updates in v1.6.0', exact: true })).toBeVisible();
});

test('new dropdown choices reset conflicting controls to defaults in either direction', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 await select(page, 'Fouls on the play', 'Four Fouls'); await select(page, 'Play type', 'Pre-Snap');
 await expect(page.getByRole('combobox', { name: 'Fouls on the play' })).toContainText('Random');
 await select(page, 'Fouls on the play', 'Four Fouls');
 await expect(page.getByRole('combobox', { name: 'Play type' })).toContainText('Random Play');
 await select(page, 'Play type', 'Punt'); await select(page, 'Down filter', 'Try');
 await expect(page.getByRole('combobox', { name: 'Play type' })).toContainText('Random Play');
 await select(page, 'Play type', 'Punt');
 await expect(page.getByRole('combobox', { name: 'Down filter' })).toContainText('Random Down');
 await select(page, 'Clock mechanics', '2-Minute Mechanics'); await select(page, 'Rules variant', 'Unified');
 await expect(page.getByRole('combobox', { name: 'Play type' })).toContainText('Random Play');
 await expect(page.getByRole('combobox', { name: 'Clock mechanics' })).toContainText('2-Minute Mechanics');
 await expect(page.getByRole('combobox', { name: 'Fouls on the play' })).toContainText('Four Fouls');
});

test('All Penalties selects enabled rows, supports exclusions and clears everything', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 await select(page, 'Rules variant', 'Unified');
 const trigger = page.getByRole('combobox', { name: 'Penalty filter' }); await trigger.click();
 const list = page.getByRole('listbox', { name: 'Penalty filter' });
 const all = list.getByRole('option', { name: 'All Penalties', exact: true });
 for (const row of await list.getByRole('option').all()) {
  await expect(row).toHaveAttribute('aria-selected', await row.getAttribute('aria-disabled') === 'true' ? 'false' : 'true');
 }
 const holding = list.getByRole('option').filter({ has: page.locator('.option-name', { hasText: /^Holding$/ }) });
 await holding.click(); await expect(holding).toHaveAttribute('aria-selected', 'false'); await expect(all).toHaveAttribute('aria-selected', 'false');
 await expect(list.getByRole('option').filter({ has: page.locator('.option-name', { hasText: /^Diving$/ }) })).toHaveAttribute('aria-selected', 'true');
 await trigger.press('Escape'); await page.getByRole('button', { name: 'Next play', exact: true }).click(); await ready(page);
 for (const title of await page.locator('.foul-description h3').allTextContents()) expect(title).not.toBe('Holding');
 await trigger.click(); await all.click(); await expect(holding).toHaveAttribute('aria-selected', 'true');
 await all.click(); await expect(list.locator('[aria-selected="true"]')).toHaveCount(0); await expect(trigger).toContainText('No Penalties');
 await trigger.press('Escape'); const previous = await page.locator('.foul-board').getAttribute('data-play-key');
 await page.getByRole('button', { name: 'Next play', exact: true }).click(); await ready(page);
 await expect(page.getByRole('status')).toHaveText('Select at least one penalty to generate a play.');
 expect(await page.locator('.foul-board').getAttribute('data-play-key')).toBe(previous);
 await trigger.click(); await all.click(); await expect(all).toHaveAttribute('aria-selected', 'true'); await expect(trigger).toContainText('All Penalties');
});

test('reset restores every dropdown and foul typography shares sizes, baselines and team colors', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 await select(page, 'Rules variant', 'Unified'); await select(page, 'Play type', 'Pass'); await select(page, 'Fouls on the play', 'Four Fouls'); await select(page, 'Clock mechanics', '2-Minute Mechanics'); await select(page, 'Down filter', '3rd Down');
 const penalty = page.getByRole('combobox', { name: 'Penalty filter' }); await penalty.click();
 const list = page.getByRole('listbox', { name: 'Penalty filter' }); await list.getByRole('option', { name: 'All Penalties', exact: true }).click();
 await list.getByRole('option').filter({ has: page.locator('.option-name', { hasText: /^Holding$/ }) }).click(); await penalty.press('Escape');
 await page.getByRole('button', { name: 'Hide enforcement', exact: true }).click();
 const reset = page.getByRole('button', { name: 'Reset filters', exact: true }); const eye = page.getByRole('button', { name: 'Show enforcement', exact: true });
 const r = await reset.boundingBox(); const e = await eye.boundingBox(); expect(r!.width).toBe(e!.width); expect(r!.height).toBe(e!.height); expect(r!.x + r!.width).toBeLessThan(e!.x);
 await reset.click();
 for (const [name, value] of [['Rules variant','Random'],['Play type','Random Play'],['Fouls on the play','Random'],['Clock mechanics','Random'],['Down filter','Random Down'],['Period filter','Random Period'],['Penalty filter','All Penalties']]) await expect(page.getByRole('combobox', { name, exact: true })).toHaveText(value);
 await expect(eye).toBeVisible(); await eye.click();
 await select(page, 'Play type', 'Run'); await select(page, 'Fouls on the play', 'Four Fouls'); await penalty.click(); await list.getByRole('option', { name: 'All Penalties', exact: true }).click(); await list.getByRole('option').filter({ has: page.locator('.option-name', { hasText: /^Holding$/ }) }).click(); await penalty.press('Escape');
 await page.getByRole('button', { name: 'Next play', exact: true }).click(); await ready(page);
 const metrics = await page.locator('.foul-row').first().evaluate(row => {
  const title = row.querySelector('h3')!; const values = [...row.querySelectorAll('dd')]; const labels = [...document.querySelectorAll('.foul-facts dt, .scoreboard dt, .enforcement-strip h2')];
  return { title: getComputedStyle(title).fontSize, titleY: title.getBoundingClientRect().y, values: values.map(v => ({ size: getComputedStyle(v).fontSize, y: v.getBoundingClientRect().y })), labels: labels.map(l => getComputedStyle(l).fontSize) };
 });
 for (const value of metrics.values) { expect(value.size).toBe(metrics.title); expect(Math.abs(value.y - metrics.titleY)).toBeLessThan(1); }
 expect(new Set(metrics.labels).size).toBe(1); expect(parseFloat(metrics.labels[0])).toBeGreaterThan(9);
 for (const role of await page.locator('.foul-facts > div:first-child dd').all()) expect(await role.evaluate(e => getComputedStyle(e).color)).toBe((await role.innerText()).startsWith('Offense') ? 'rgb(220, 38, 38)' : 'rgb(37, 99, 235)');
 await page.screenshot({ path: 'tmp/referee-foul-typography-desktop.png', fullPage: true });
 await page.setViewportSize({ width: 390, height: 844 }); await page.screenshot({ path: 'tmp/referee-foul-typography-mobile.png', fullPage: true });
});

test('scoreboard identifies Try points and fourth-down punts without a redundant result type', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 await select(page, 'Rules variant', 'Traditional'); await select(page, 'Down filter', 'Try');
 await page.getByRole('button', { name: 'Next play', exact: true }).click(); await ready(page);
 await expect(page.locator('.down-value')).toHaveText(/^Try for [123]$/);
 await expect(page.locator('.result-facts > strong')).toHaveCount(0);
 await expect(page.locator('.result-facts > .rules-badge + span')).toBeVisible();
 await select(page, 'Down filter', '4th Down'); await select(page, 'Play type', 'Punt');
 await page.getByRole('button', { name: 'Next play', exact: true }).click(); await ready(page);
 await expect(page.locator('.down-value')).toHaveText('4th Down (Punt)');
 await expect(page.locator('.result-facts > strong')).toHaveCount(0);
});

test('Co-Rec participants have named genders and colors, with Status immediately after Down', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 await select(page, 'Rules variant', 'Co-Rec'); await select(page, 'Play type', 'Pass');
 let genders = page.getByLabel('Pass participants');
 for (let i = 0; i < 15; i++) { await page.getByRole('button', { name: 'Next play', exact: true }).click(); await ready(page); if (await genders.count()) break; }
 await expect(genders).toBeVisible(); await expect(genders).toContainText('Passer'); await expect(genders).toContainText(/receiver/i);
 for (const gender of await genders.locator('b').all()) expect(await gender.evaluate(e => getComputedStyle(e).color)).toBe(await gender.innerText() === 'Woman' ? 'rgb(234, 179, 8)' : 'rgb(37, 99, 235)');
 await expect(page.locator('.announcement-line').filter({ has: page.locator('[data-section="Down"]') }).locator('+ .announcement-line [data-section="Status"]')).toHaveText('Status');
 await expect(page.locator('.announcement-line').filter({ has: page.locator('[data-section="Status"]') }).locator('p')).toHaveText(/^This Down Is (Open|Closed)\.$/);
 await page.screenshot({ path: 'tmp/referee-corec-participants.png', fullPage: true });
});

test('Rules Play and Fouls support checkbox multi-selection with random select-all and clear-all', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 for (const name of ['Rules variant', 'Play type', 'Fouls on the play']) {
  const trigger = page.getByRole('combobox', { name, exact: true }); await trigger.click();
  const list = page.getByRole('listbox', { name, exact: true }); await expect(list).toHaveAttribute('aria-multiselectable', 'true');
  const all = list.getByRole('option').first(); await expect(all).toHaveAttribute('aria-selected', 'true');
  await all.click(); await expect(list.locator('[aria-selected="true"]')).toHaveCount(0);
  const options = list.getByRole('option'); await options.nth(1).click(); await options.nth(2).click();
  await expect(trigger).toContainText('2 Selected'); await expect(options.nth(1)).toHaveAttribute('aria-selected', 'true'); await expect(options.nth(2)).toHaveAttribute('aria-selected', 'true');
  await expect(options.nth(1).locator('.checkbox svg')).toBeVisible();
  await trigger.press('Escape');
 }
 // Traditional or Men's/Women's, Pass or Run, One or Two reports.
 for (let i = 0; i < 8; i++) {
  await page.getByRole('button', { name: 'Next play', exact: true }).click(); await ready(page);
  await expect(page.locator('.rules-badge')).toHaveText(/Men's|Women's/);
  expect(await page.locator('.foul-row').count()).toBeLessThanOrEqual(2);
  await expect(page.locator('.down-value')).not.toContainText('Punt');
 }
 await page.getByRole('button', { name: 'Reset filters', exact: true }).click();
 for (const name of ['Rules variant', 'Play type', 'Fouls on the play']) {
  const trigger = page.getByRole('combobox', { name, exact: true }); await trigger.click();
  await expect(page.getByRole('listbox', { name, exact: true }).getByRole('option').first()).toHaveAttribute('aria-selected', 'true'); await trigger.press('Escape');
 }
 await page.getByRole('combobox', { name: 'Fouls on the play' }).click(); await page.getByRole('listbox', { name: 'Fouls on the play' }).getByRole('option').first().click(); await page.getByRole('combobox', { name: 'Fouls on the play' }).press('Escape');
 await page.getByRole('button', { name: 'Next play', exact: true }).click(); await ready(page); await expect(page.getByRole('status')).toContainText('Select at least one option');
});

test('multi-select Down and Period constrain plays, show Overtime and keep all controls on one row', async ({ page }) => {
 await page.goto('/tools/referee-announcement'); await ready(page);
 await select(page, 'Rules variant', 'Co-Rec'); await select(page, 'Play type', 'Pass'); await select(page, 'Fouls on the play', 'One Foul');
 for (const [name, choices] of [['Down filter', ['2nd Down', '3rd Down']], ['Period filter', ['2nd Quarter', '4th Quarter']]] as const) {
  const trigger = page.getByRole('combobox', { name, exact: true }); await trigger.click(); const list = page.getByRole('listbox', { name, exact: true });
  await expect(list).toHaveAttribute('aria-multiselectable', 'true'); await list.getByRole('option').first().click();
  for (const choice of choices) await list.getByRole('option', { name: choice, exact: true }).click();
  await expect(trigger).toContainText('2 Selected'); await trigger.press('Escape');
 }
 for (let i = 0; i < 5; i++) {
  await page.getByRole('button', { name: 'Next play', exact: true }).click(); await ready(page);
  await expect(page.locator('.down-value')).toHaveText(/2nd Down|3rd Down/); await expect(page.locator('.period-value')).toHaveText(/2nd|4th/);
  const text = await page.locator('.announcement-line').filter({ has: page.locator('[data-section="Status"]') }).innerText();
  await expect(page.locator('.signal-strip figure').last()).toHaveAttribute('data-signal', text.includes('Open') ? '40' : '41');
 }
 await select(page, 'Period filter', 'Overtime'); await page.getByRole('button', { name: 'Next play', exact: true }).click(); await ready(page);
 await expect(page.locator('.period-value')).toHaveText('Overtime');
 for (const width of [1440, 1100, 768, 390]) {
  await page.setViewportSize({ width, height: 1100 });
  const boxes = await page.locator('.filters [role="combobox"], .filter-actions button').evaluateAll(elements => elements.map(e => { const r=e.getBoundingClientRect(); return { x:r.x,y:r.y,right:r.right,width:r.width }; }));
  expect(boxes.length).toBe(9); expect(Math.max(...boxes.map(b => b.y)) - Math.min(...boxes.map(b => b.y))).toBeLessThanOrEqual(1);
  expect(boxes[0].x).toBeGreaterThanOrEqual(0); expect(boxes.at(-1)!.right).toBeLessThanOrEqual(width);
  expect(Math.max(...boxes.slice(0,7).map(b => b.width))-Math.min(...boxes.slice(0,7).map(b => b.width))).toBeLessThan(1);
  await page.screenshot({ path: `tmp/referee-period-row-${width}.png`, fullPage: true });
 }
});

test('referee footer matches Play Builder size and scrolls below the viewport-height tool', async ({ page }) => {
 const footerStyle = async () => page.locator('[data-public-site-footer]').evaluate(footer => {
  const style = getComputedStyle(footer); const links = getComputedStyle(footer.querySelector('div')!);
  return { paddingTop: style.paddingTop, paddingBottom: style.paddingBottom, font: links.fontSize, gap: links.gap, margin: links.marginTop };
 });
 for (const viewport of [{ width: 1440, height: 1100 }, { width: 1200, height: 800 }]) {
  await page.setViewportSize(viewport); await page.goto('/play-builder'); const reference = await footerStyle();
  await page.goto('/tools/referee-announcement'); await ready(page); expect(await footerStyle()).toEqual(reference);
  const layout = await page.locator('main.referee-screen').evaluate(main => {
   const footer = main.querySelector('[data-public-site-footer]')!.getBoundingClientRect(); const next = main.querySelector('.play-navigation')!.getBoundingClientRect();
   return { scroll: main.scrollHeight, height: main.clientHeight, footerBottom: footer.bottom, nextBottom: next.bottom };
  });
  expect(layout.scroll).toBeGreaterThan(layout.height); expect(layout.footerBottom).toBeGreaterThan(viewport.height); expect(layout.nextBottom).toBeLessThanOrEqual(viewport.height + 1);
  await page.locator('main.referee-screen').evaluate(main => main.scrollTop = main.scrollHeight);
  const box = await page.locator('[data-public-site-footer]').boundingBox(); expect(box!.y + box!.height).toBeLessThanOrEqual(viewport.height + 1);
  await expect(page.locator('[data-public-site-footer] [data-app-version]')).toBeVisible();
 }
});
