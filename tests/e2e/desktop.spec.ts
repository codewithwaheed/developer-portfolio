import { test, expect } from '@playwright/test';

test.beforeEach(({ page }) => page.emulateMedia({ reducedMotion: 'reduce' }));

test('a project URL opens the OS on that project, with its own preview', async ({ page }) => {
  await page.goto('/projects/vaffa-cosmo');
  const win = page.getByRole('dialog', { name: 'projects/' });
  await expect(win.getByRole('heading', { name: /Vaffa Cosmo/ })).toBeVisible();
  await expect(page).toHaveTitle(/Vaffa Cosmo/);
  await expect(page.locator('meta[property="og:image"]')).toHaveAttribute(
    'content',
    /\/og\/vaffa-cosmo$/,
  );
});

test('a window resizes from its corner, maximises and restores', async ({ page }) => {
  await page.goto('/?app=me');
  const win = page.getByRole('dialog', { name: 'me.md' });
  const before = (await win.boundingBox())!;
  await page.mouse.move(before.x + before.width, before.y + before.height);
  await page.mouse.down();
  await page.mouse.move(before.x + before.width + 120, before.y + before.height + 60, { steps: 5 });
  await page.mouse.up();
  await expect
    .poll(async () => Math.round((await win.boundingBox())!.width - before.width))
    .toBe(120);

  await win.getByRole('button', { name: 'Maximize me.md' }).click();
  await expect.poll(async () => (await win.boundingBox())!.width).toBeGreaterThan(1200);
  const bar = (await page.getByRole('textbox', { name: 'Ask AgentOS' }).boundingBox())!;
  const max = (await win.boundingBox())!;
  expect(max.y + max.height).toBeLessThanOrEqual(bar.y);
  await win.getByRole('button', { name: 'Restore me.md' }).click();
  await expect
    .poll(async () => Math.round((await win.boundingBox())!.width - before.width))
    .toBe(120);
});

test('wallpaper and theme choices survive a reload', async ({ page }) => {
  await page.goto('/?app=settings');
  await page.getByRole('tab', { name: 'Appearance' }).click();
  await page.getByText('Ember').click();
  await page.getByText('Dark', { exact: true }).click();
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-wallpaper', 'ember');
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('images are served resized, not as multi-megabyte originals', async ({ page }) => {
  const heavy: string[] = [];
  page.on('response', async (res) => {
    if (res.request().resourceType() !== 'image') return;
    const size = (await res.body().catch(() => Buffer.alloc(0))).length;
    if (size > 200_000) heavy.push(`${res.url()} ${size}`);
  });
  await page.goto('/?app=projects', { waitUntil: 'networkidle' });
  expect(heavy).toEqual([]);
});
