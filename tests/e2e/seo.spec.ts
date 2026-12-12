import { test, expect } from '@playwright/test';

test.describe('without JavaScript', () => {
  test.use({ javaScriptEnabled: false });

  test('home is readable server-rendered HTML', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1, name: 'Waheed Ahmed' })).toBeVisible();
    await expect(page.getByText('10Pearls').first()).toBeVisible();
  });

  test('home scrolls and the OS overlay is gone', async ({ page }) => {
    await page.setViewportSize({ width: 1280, height: 600 });
    await page.goto('/');
    const display = await page.evaluate(
      () => getComputedStyle(document.querySelector('.agentos-root')!).display,
    );
    expect(display).toBe('none');
    expect(
      await page.evaluate(() => document.scrollingElement!.scrollHeight > window.innerHeight),
    ).toBe(true);
    await page.evaluate(() => window.scrollTo(0, 99999));
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
    await expect(page.getByRole('heading', { name: 'Contact' })).toBeInViewport();
  });

  test('classic page links to booking', async ({ page }) => {
    await page.goto('/classic');
    await expect(page.getByRole('link', { name: /book/i }).first()).toBeVisible();
  });
});

test('classic page scrolls', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 600 });
  await page.goto('/classic');
  const scrollable = await page.evaluate(
    () => document.scrollingElement!.scrollHeight > window.innerHeight,
  );
  expect(scrollable).toBe(true);
  await page.mouse.wheel(0, 800);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
});

test('taken-down post URLs land on the post list', async ({ request }) => {
  const res = await request.get('/pensieve/dark-mode-toggle', { maxRedirects: 0 });
  expect(res.status()).toBe(308);
  expect(res.headers()['location']).toBe('/?app=pensieve');
});

test('sitemap and robots', async ({ request }) => {
  const sitemap = await request.get('/sitemap.xml');
  expect(sitemap.ok()).toBe(true);
  const xml = await sitemap.text();
  expect(xml).toContain('/classic');
  // Medium articles live on Medium, so no pensieve pages are listed.
  expect(xml).not.toContain('/pensieve/');
  const robots = await request.get('/robots.txt');
  expect(await robots.text()).toContain('sitemap.xml');
});

test('home has canonical and og metadata', async ({ request }) => {
  const html = await (await request.get('/')).text();
  expect(html).toContain('Waheed Ahmed · Staff Software Engineer');
  expect(html).toContain('rel="canonical"');
  expect(html).toContain('og.png');
});

for (const path of ['/', '/classic']) {
  test(`${path} keeps og:image and og:site_name`, async ({ request }) => {
    const html = await (await request.get(path)).text();
    expect(html).toMatch(/<meta property="og:image" content="[^"]*og\.png"/);
    expect(html).toContain('property="og:site_name"');
  });
}
