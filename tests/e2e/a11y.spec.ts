import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';

const PAGES = [
  '/',
  '/classic',
  '/?app=me',
  '/?app=experience',
  '/?app=projects',
  '/?app=pensieve',
  '/?app=messages',
  '/?app=settings',
  '/?app=arcade',
  '/projects/nope',
];

for (const colorScheme of ['light', 'dark'] as const) {
  for (const path of PAGES) {
    test(`${path} has no accessibility violations in ${colorScheme}`, async ({ page }) => {
      await page.emulateMedia({ reducedMotion: 'reduce', colorScheme });
      await page.goto(path);
      await page.waitForFunction(() => !document.querySelector('[data-boot-cover]'));
      const { violations } = await new AxeBuilder({ page }).exclude('iframe').analyze();
      expect(
        violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(' | ')}`),
      ).toEqual([]);
    });
  }
}
