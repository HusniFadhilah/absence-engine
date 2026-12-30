import { expect, test, type Page } from '@playwright/test';
import { readFileSync } from 'node:fs';

const errorsOf = (page: Page) => { const list: string[] = []; page.on('pageerror', (e) => list.push(e.message)); return list; };
const download = async (page: Page, click: () => Promise<void>) => { const [d] = await Promise.all([page.waitForEvent('download'), click()]); return { name: d.suggestedFilename(), path: await d.path() }; };

test('open, choose, run, inspect, compare, change assumptions, save, export', async ({ page }) => {
  const errors = errorsOf(page);
  await page.goto('/');
  await page.getByTestId('hero-internet').click();
  await page.getByTestId('hero-info').getByRole('link', { name: /Launch/ }).click();
  await expect(page).toHaveURL(/lab\/\?s=internet/);
  await expect(page.getByTestId('retention')).toHaveText('100');
  await page.getByTestId('play').click();
  await expect.poll(async () => Number(await page.getByTestId('retention').innerText())).toBeLessThan(70);
  await page.getByTestId('play').click(); // pause
  const paused = await page.getByTestId('clock').innerText();
  await page.waitForTimeout(800);
  await expect(page.getByTestId('clock')).toHaveText(paused);
  await page.getByRole('slider', { name: 'Timeline' }).fill('40');
  await expect(page.getByTestId('stage')).toHaveText('One year');

  await page.getByTestId('node-picker').selectOption('web');
  await expect(page.getByTestId('inspector')).toContainText('Why it changed');
  await expect(page.getByTestId('inspector')).toContainText('Internet infrastructure');

  const before = await page.getByTestId('retention').innerText();
  await page.getByTestId('tab-params').click();
  await page.getByRole('button', { name: 'High adaptation' }).click();
  await expect(page.getByTestId('retention')).not.toHaveText(before);

  await page.getByTestId('tab-uncertainty').click();
  await page.getByTestId('run-mc').click();
  await expect(page.getByTestId('mc-result')).toContainText('p50', { timeout: 30_000 });

  await page.getByTestId('tab-info').click();
  await expect(page.getByText('B. M. Leiner', { exact: false }).or(page.getByText('Leiner', { exact: false })).first()).toBeVisible();

  await page.getByTestId('tab-exportT').click();
  await page.getByTestId('save').click();
  await expect(page.getByTestId('export-status')).toContainText('Saved');
  const json = await download(page, () => page.getByTestId('export-json').click());
  expect(JSON.parse(readFileSync(json.path, 'utf8')).scenario.slug).toBe('internet');
  const csv = await download(page, () => page.getByTestId('export-csv').click());
  expect(readFileSync(csv.path, 'utf8').split('\n')).toHaveLength(62);
  expect((await download(page, () => page.getByRole('button', { name: 'Report (Markdown)' }).click())).name).toMatch(/\.md$/);
  expect((await download(page, () => page.getByRole('button', { name: 'Graph (SVG)' }).click())).name).toMatch(/graph\.svg$/);
  expect((await download(page, () => page.getByRole('button', { name: 'Graph (PNG)' }).click())).name).toMatch(/graph\.png$/);
  expect((await download(page, () => page.getByRole('button', { name: 'Chart (PNG)' }).click())).name).toMatch(/chart\.png$/);
  expect((await download(page, () => page.getByRole('button', { name: /tiktok/ }).click())).name).toMatch(/tiktok\.png$/);

  await page.goto('/saved/');
  await expect(page.getByTestId('experiments')).toContainText('Internet');
  await page.getByTestId('open-exp').first().click();
  await expect(page).toHaveURL(/lab/);
  expect(errors).toEqual([]);
});

test('parallel worlds and reconstruct', async ({ page }) => {
  const errors = errorsOf(page);
  await page.goto('/worlds/?s=electricity');
  await page.getByRole('slider', { name: 'Timeline' }).fill('50');
  await expect(page.getByTestId('worldA')).toContainText('Retained function: 100');
  await expect(page.getByTestId('compare-table')).toContainText('Disruption');
  await page.goto('/reconstruct/?s=electricity');
  const before = await page.getByTestId('resilience-after').innerText();
  await page.getByTestId('sub-name').fill('Compressed air grid');
  await page.getByTestId('add-sub').click();
  await expect(page.getByTestId('changes')).toContainText('Compressed air grid');
  await expect(page.getByTestId('resilience-after')).not.toHaveText(before);
  await page.reload();
  await expect(page.getByTestId('changes')).toContainText('Compressed air grid');
  expect(errors).toEqual([]);
});

test('custom scenario: build, validate, run, save, export, import, open in lab', async ({ page }) => {
  const errors = errorsOf(page);
  await page.goto('/builder/');
  await page.getByTestId('title').fill('Glass');
  await page.getByTestId('add-node').click();
  await page.getByTestId('node-name').fill('Lenses');
  await page.getByTestId('connect').click();
  await page.locator('[data-node="removed"]').click();
  await page.locator('[data-node="n4"]').click();
  await page.getByTestId('builder-run').click();
  await expect(page.getByTestId('builder-result')).toBeVisible();
  await page.getByTestId('undo').click();
  await page.getByTestId('builder-save').click();
  await expect(page.getByTestId('report')).toContainText('Saved');
  const out = await download(page, () => page.getByTestId('builder-export').click());
  await page.getByTestId('import').setInputFiles({ name: 'x.json', mimeType: 'application/json', buffer: readFileSync(out.path) });
  await expect(page.getByTestId('title')).toHaveValue('Glass');
  await page.getByTestId('import').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"nodes":1}') });
  await expect(page.getByTestId('report')).toContainText('not a valid');
  await page.goto('/saved/');
  await page.locator('li', { hasText: 'Glass' }).getByRole('link', { name: 'Laboratory' }).click();
  await expect(page.getByRole('heading', { name: /Glass/ })).toBeVisible();
  expect(errors).toEqual([]);
});

test('language switch persists; library is honest about unmodelled entries', async ({ page }) => {
  await page.goto('/scenarios/');
  await expect(page.getByTestId('library').locator('li')).toHaveCount(50);
  await page.getByRole('button', { name: 'ID', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Skenario', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Skenario', exact: true })).toBeVisible();
  await page.goto('/scenarios/gps/');
  await expect(page.getByText('Belum dimodelkan', { exact: false }).first()).toBeVisible();
  await expect(page.getByTestId('launch')).toHaveCount(0);
});

test('every route and flagship renders without errors or sideways scrolling', async ({ page }) => {
  const errors = errorsOf(page);
  const paths = ['/', '/scenarios/', '/worlds/', '/reconstruct/', '/builder/', '/saved/', '/methodology/', '/about/',
    ...['internet', 'writing', 'moon', 'electricity', 'zero', 'bees', 'money', 'agriculture', 'smartphones', 'sleep'].map((s) => `/lab/?s=${s}`)];
  for (const path of paths) {
    await page.goto(path);
    await expect(page.locator('main h1').first()).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth - innerWidth), path).toBeLessThanOrEqual(0);
  }
  expect(errors).toEqual([]);
});

test('without WebGL the 3D view falls back to a readable list', async ({ page }) => {
  await page.addInitScript(() => {
    const real = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (this: HTMLCanvasElement, type: string, ...rest: unknown[]) {
      return type.startsWith('webgl') ? null : (real as Function).call(this, type, ...rest);
    } as typeof real;
  });
  await page.goto('/lab/?s=moon');
  await page.getByTestId('tab-world').click();
  await expect(page.locator('.nogl li').first()).toBeVisible();
  // the landing page drops the globe instead of leaving an empty box
  await page.goto('/');
  await expect(page.getByTestId('hero-internet')).toBeVisible();
  await expect(page.locator('.herocanvas')).toHaveCount(0);
});

test('1080×1920 animation export downloads a video', async ({ page }) => {
  await page.goto('/lab/?s=internet');
  await page.getByTestId('tab-exportT').click();
  const file = await download(page, () => page.getByRole('button', { name: /video|animation/i }).click());
  expect(file.name).toMatch(/\.(webm|mp4)$/);
});
