import { chromium, devices } from 'playwright';
import { mkdirSync } from 'node:fs';
const SP = process.argv[2];
mkdirSync('public/screenshots', { recursive: true });
const b = await chromium.launch();
const perf = {};
for (const [label, file, shots] of [['600 workouts', `${SP}/syn600.json`, true], ['2000 workouts', `${SP}/syn2000.json`, false]]) {
  const ctx = await b.newContext({ ...devices['Pixel 7'], locale: 'en-GB', deviceScaleFactor: shots ? 2 : 1 });
  const p = await ctx.newPage();
  await p.goto('http://localhost:4173/'); await p.getByRole('button', { name: 'Skip' }).click();
  await p.goto('http://localhost:4173/profile');
  let t = Date.now();
  await p.locator('input[type=file]').setInputFiles(file);
  await p.getByRole('button', { name: 'Replace my data' }).click();
  await p.getByText('Backup restored').waitFor();
  perf[`${label}: restore`] = Date.now() - t;
  for (const path of ['/', '/progress', '/history', '/exercises/bb_bench']) {
    t = Date.now(); await p.goto('http://localhost:4173' + path); await p.waitForLoadState('networkidle');
    await p.waitForTimeout(50);
    perf[`${label}: load ${path}`] = Date.now() - t;
  }
  // log a set with large history present
  await p.goto('http://localhost:4173/start'); await p.getByRole('button', { name: 'Empty workout' }).click();
  t = Date.now();
  await p.getByRole('button', { name: 'Add exercise' }).click(); await p.getByLabel('Search exercises').fill('bench'); await p.getByRole('button', { name: /^Bench Press/ }).first().click(); await p.getByRole('button', { name: /^Add 1/ }).click();
  await p.getByLabel('Set 1 kg').fill('100'); await p.getByLabel('Set 1 Reps').fill('5'); await p.getByRole('button', { name: 'Complete set 1' }).click();
  await p.getByRole('button', { name: 'Undo set 1' }).waitFor();
  perf[`${label}: add exercise + log set`] = Date.now() - t;
  if (shots) {
    await p.waitForTimeout(600);
    await p.screenshot({ path: 'public/screenshots/workout.png' });
    await p.getByRole('button', { name: 'Discard' }).click(); await p.getByRole('dialog').getByRole('button', { name: 'Discard' }).click();
    await p.waitForURL('http://localhost:4173/');
    for (const s of ['home', 'progress', 'routines']) { await p.goto(`http://localhost:4173/${s === 'home' ? '' : s}`); await p.waitForLoadState('networkidle'); await p.waitForTimeout(400); await p.screenshot({ path: `public/screenshots/${s}.png` }); }
  }
  await ctx.close();
}
await b.close();
console.log(JSON.stringify(perf, null, 2));
