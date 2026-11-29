import { expect, test } from '@playwright/test';
import axe from 'axe-core';

const surfaces = [
  { name: 'Recorder', id: 'windows-recorder--live', selector: '.recorder-root' },
  {
    name: 'Settings',
    id: 'windows-settings-and-diagnostics--settings',
    selector: '.settings-page',
  },
  { name: 'Editor', id: 'windows-editor--workspace', selector: '.editor-root' },
];

for (const theme of ['dark', 'light']) {
  for (const surface of surfaces) {
    test(`accessibility: ${surface.name} in ${theme} appearance`, async ({ page }, testInfo) => {
      await page.goto(
        `iframe.html?id=${surface.id}&viewMode=story&globals=theme:${theme};accent:aqua;locale:en;scale:100`,
      );
      await expect(page.locator(surface.selector)).toBeVisible();
      await page.getByLabel('Studio theme', { exact: true }).selectOption(theme);
      await page.getByLabel('Studio accent', { exact: true }).selectOption('aqua');
      await page.getByLabel('Studio locale', { exact: true }).selectOption('en');
      const renderedAppearance = await page.locator('.app-shell').evaluate((element) => ({
        theme: element.closest('.exo-theme')?.getAttribute('data-theme'),
        accent: element.closest('.exo-theme')?.getAttribute('data-accent'),
        locale: element.closest('.exo-theme')?.getAttribute('lang'),
      }));
      expect(renderedAppearance).toEqual({ theme, accent: 'aqua', locale: 'en' });
      await page.evaluate(() => document.fonts.ready);
      await page.addScriptTag({ content: axe.source });
      const result = await page.evaluate(async () => {
        const engine = (window as typeof window & { axe: typeof axe }).axe;
        // The Storybook accessibility addon can already be scanning the same document.
        for (let attempt = 0; attempt < 40; attempt++) {
          try {
            const scan = await engine.run(document, {
              resultTypes: ['violations', 'incomplete', 'passes', 'inapplicable'],
            });
            return {
              violations: scan.violations,
              incomplete: scan.incomplete,
              passes: scan.passes.map((rule) => rule.id),
              inapplicable: scan.inapplicable.map((rule) => rule.id),
              engine: scan.testEngine,
              environment: scan.testEnvironment,
            };
          } catch (error) {
            if (!String(error).includes('already running') || attempt === 39) throw error;
            await new Promise((resolve) => setTimeout(resolve, 250));
          }
        }
        throw new Error('The accessibility scanner did not return a result.');
      });
      await testInfo.attach(`axe-${surface.name.toLowerCase()}-${theme}.json`, {
        body: JSON.stringify(
          {
            scope:
              'Whole rendered story iframe; all default rules; incomplete checks require manual review.',
            renderedAppearance,
            ...result,
          },
          null,
          2,
        ),
        contentType: 'application/json',
      });
      expect(result.violations, JSON.stringify(result.violations, null, 2)).toEqual([]);
    });
  }
}
