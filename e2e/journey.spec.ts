import { expect, test, type Page } from '@playwright/test';

async function skipOnboarding(page: Page) {
  await page.goto('/');
  await page.getByRole('button', { name: 'Skip' }).click();
  await expect(page.getByText('This week')).toBeVisible();
}

test('complete workout journey with restore, PR and summary', async ({ page }) => {
  await skipOnboarding(page);
  await page.getByRole('button', { name: 'Start workout' }).first().click();
  await page.getByRole('button', { name: 'Empty workout' }).click();
  await page.getByRole('button', { name: 'Add exercise' }).click();
  await page.getByLabel('Search exercises').fill('bench press');
  await page.getByRole('button', { name: /^Bench Press/ }).first().click();
  await page.getByRole('button', { name: /^Add 1/ }).click();
  await page.getByLabel('Set 1 kg').fill('62.5');
  await page.getByLabel('Set 1 Reps').fill('8');
  await page.getByRole('button', { name: 'Complete set 1' }).click();
  await expect(page.getByRole('button', { name: 'Skip rest' })).toBeVisible();
  // reload mid-workout: draft and timer must survive
  await page.reload();
  await expect(page.getByLabel('Set 1 kg')).toHaveValue('62.5');
  await expect(page.getByRole('button', { name: 'Undo set 1' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Skip rest' })).toBeVisible();
  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('button', { name: 'Finish' }).last().click();
  await expect(page.getByText('Workout complete')).toBeVisible();
  await expect(page.getByText('Nice work.')).toBeVisible();
  await expect(page.getByText('500', { exact: true })).toBeVisible(); // 62.5 × 8 volume

  // second session, heavier -> PR
  await page.goto('/start');
  await page.getByRole('button', { name: /Morning|Afternoon|Evening/ }).first().click(); // repeat previous
  await page.getByLabel('Set 1 kg').fill('70');
  await page.getByLabel('Set 1 Reps').fill('8');
  await page.getByRole('button', { name: 'Complete set 1' }).click();
  await page.getByRole('button', { name: 'Finish' }).click();
  await page.getByRole('button', { name: 'Finish' }).last().click();
  await expect(page.getByText('Personal records')).toBeVisible();
  await expect(page.getByText('Heaviest weight')).toBeVisible();
});

test('routine creation, duplication and program import', async ({ page }) => {
  await skipOnboarding(page);
  await page.goto('/routines/new');
  await page.getByLabel('Routine name').fill('Leg Day');
  await page.getByRole('button', { name: 'Add exercises' }).click();
  await page.getByLabel('Search exercises').fill('zercher');
  await page.getByRole('button', { name: /Zercher Squat/ }).click();
  await page.getByLabel('Search exercises').fill('rack pull');
  await page.getByRole('button', { name: /Rack Pull/ }).click();
  await page.getByRole('button', { name: /^Add 2/ }).click();
  await page.getByRole('button', { name: 'Save' }).click();
  await expect(page.getByText('Routine created')).toBeVisible();
  await page.goto('/routines');
  await page.getByRole('button', { name: 'Options for Leg Day' }).click();
  await page.getByRole('button', { name: 'Duplicate' }).click();
  await expect(page.getByText('Leg Day (copy)')).toBeVisible();
  await page.goto('/programs/ul4');
  await page.getByRole('button', { name: /Import/ }).click();
  await page.waitForURL('**/routines');
  await expect(page.getByText('Upper A', { exact: true })).toBeVisible();
});

test('works offline after first load', async ({ page, context }) => {
  await skipOnboarding(page);
  await page.waitForFunction(() => navigator.serviceWorker?.controller != null || new Promise((r) => navigator.serviceWorker.ready.then(() => setTimeout(() => r(true), 500))));
  await page.reload();
  await context.setOffline(true);
  await page.goto('/tools/plates');
  await expect(page.getByText('Per side')).toBeVisible();
  await page.goto('/start');
  await page.getByRole('button', { name: 'Empty workout' }).click();
  await expect(page.getByRole('button', { name: 'Add exercise' })).toBeVisible();
  await context.setOffline(false);
});

test('discard requires confirmation', async ({ page }) => {
  await skipOnboarding(page);
  await page.goto('/start');
  await page.getByRole('button', { name: 'Empty workout' }).click();
  await page.getByRole('button', { name: 'Discard' }).click();
  await expect(page.getByText('Discard workout?')).toBeVisible();
  await page.getByRole('button', { name: 'Cancel' }).click();
  await expect(page.getByRole('button', { name: 'Add exercise' })).toBeVisible();
});

for (const width of [320, 360, 375, 390, 412, 430, 768, 1280]) {
  test(`no horizontal overflow at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await skipOnboarding(page);
    for (const path of ['/', '/routines', '/progress', '/profile', '/tools/plates', '/challenge', '/download', '/exercises', '/builder']) {
      await page.goto(path);
      await page.waitForLoadState('networkidle');
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
      expect(overflow, `${path} at ${width}px`).toBeLessThanOrEqual(1);
    }
    await page.goto('/start');
    await page.getByRole('button', { name: 'Empty workout' }).click();
    await page.getByRole('button', { name: 'Add exercise' }).click();
    await page.getByLabel('Search exercises').fill('farmer');
    await page.getByRole('button', { name: /^Farmer's Carry/ }).click();
    await page.getByLabel('Search exercises').fill('lat pulldown');
    await page.getByRole('button', { name: /^Lat Pulldown/ }).click();
    await page.getByRole('button', { name: /^Add 2/ }).click();
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
    expect(overflow, `workout at ${width}px`).toBeLessThanOrEqual(1);
  });
}

test('light mode and reduced motion render', async ({ browser }) => {
  const ctx = await browser.newContext({ colorScheme: 'light', reducedMotion: 'reduce', viewport: { width: 390, height: 844 } });
  const page = await ctx.newPage();
  await skipOnboarding(page);
  await page.goto('/profile');
  await page.getByRole('radio', { name: 'Light' }).click();
  await expect(page.locator('html')).toHaveClass(/light/);
  await expect.poll(() => page.evaluate(() => getComputedStyle(document.body).backgroundColor)).toBe('rgb(244, 245, 244)');
  const bg = await page.evaluate(() => getComputedStyle(document.body).backgroundColor);
  expect(bg).toBe('rgb(244, 245, 244)');
  await ctx.close();
});
