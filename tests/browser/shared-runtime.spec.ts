import { test, expect } from '@playwright/test';

test('shared palette reacts to preview eligibility without changing tools or authoring data', async ({ page }) => {
	await page.goto('/diagram/flag-football');
	await page.waitForSelector('.tutorial-launch-bouncing');
	const consent = page.getByRole('button', { name: /^Essential Cookies Only/ });
	if (await consent.isVisible()) await consent.click();
	await page.getByRole('button', { name: 'Set up default play', exact: true }).click();
	await page.getByRole('button', { name: 'Animate play', exact: true }).click();
	await page.getByRole('button', { name: 'Add animation step', exact: true }).click();
	const participant = page.getByRole('button', { name: 'Team A', exact: true }),
		laser = page.getByRole('button', { name: 'Laser Pointer', exact: true });
	await expect(participant).toBeEnabled();
	const before = await page.locator('[data-field-kind="team-a"]').count();
	await page.getByRole('slider', { name: 'Animation playhead', exact: true }).evaluate((node) => {
		(node as HTMLInputElement).value = '.5';
		node.dispatchEvent(new Event('input', { bubbles: true }));
	});
	await expect(participant).toBeDisabled();
	await expect(laser).toBeEnabled();
	await expect(participant).toHaveClass(/animation-tool-disabled/);
	await page.keyboard.press('2');
	await expect(participant).toBeEnabled();
	await expect(page.locator('[data-field-kind="team-a"]')).toHaveCount(before);
});
