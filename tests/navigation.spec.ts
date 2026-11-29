import { test, expect } from '@playwright/test';

test('native titlebar compacts measured branding while preserving navigation and window controls', async ({
  page,
}, info) => {
  await page.goto('iframe.html?id=windows-application--live&viewMode=story&globals=locale:en');
  await expect(page.locator('.record-preview')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  await page.getByLabel('Preview scale').selectOption('100');
  await page.getByLabel('Window preset').selectOption('1280×800');
  const brand = page.locator('.app-brand');
  await expect(brand).not.toHaveClass(/app-brand-compact/);
  await expect(brand.locator('.exo-brand-wordmark')).toBeVisible();
  const fullBrandWidth = await brand.evaluate((element) => element.getBoundingClientRect().width);
  const nav = page.locator('.app-titlebar .exo-tabs');
  const buttons = nav.getByRole('button');
  await expect(buttons).toHaveCount(5);
  await page.getByLabel('Window preset').selectOption('1000×720');
  await expect(buttons.first()).toHaveCSS('padding-left', '16px');
  const widths = () =>
    buttons.evaluateAll((items) => items.map((item) => item.getBoundingClientRect().width));
  const englishWidths = await widths();
  await buttons.first().focus();
  await page.keyboard.press('ArrowRight');
  await expect(buttons.nth(1)).toBeFocused();
  await expect(buttons.first()).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.record-preview')).toBeVisible();
  await page.keyboard.press('Space');
  await expect(buttons.nth(1)).toHaveAttribute('aria-current', 'page');
  await expect(page.locator('.editor-root')).toBeVisible();
  expect(await widths()).toEqual(englishWidths);

  await page.getByLabel('Studio locale').selectOption('de');
  await expect(buttons.nth(2)).toHaveAccessibleName('Einstellungen');
  const germanWidths = await widths();
  await buttons.nth(2).click();
  await expect(page.locator('.settings-columns')).toBeVisible();
  expect(await widths()).toEqual(germanWidths);
  await buttons.first().click();
  await page
    .locator('.recorder-root')
    .getByRole('button', { name: 'Aufnehmen', exact: true })
    .click();
  await expect(page.locator('.app-ready')).toHaveText('Aufnahme läuft');
  for (const preset of ['860×700', '1000×720']) {
    await page.getByLabel('Window preset').selectOption(preset);
    await expect(brand).toHaveClass(/app-brand-compact/);
    await expect(brand.locator('.exo-brand-wordmark')).toBeHidden();
    await expect(brand.locator('.exo-brand-mark')).toBeVisible();
    await expect(brand).toHaveCSS('padding-right', '0px');
    await expect.poll(async () => fullBrandWidth - (await brand.boundingBox())!.width).toBe(88);
    await expect
      .poll(() => nav.evaluate((element) => element.scrollWidth - element.clientWidth))
      .toBeLessThanOrEqual(1);
    const compactWidths = await widths();
    await buttons.last().click();
    expect(await widths()).toEqual(compactWidths);
    await buttons.first().click();
    const chrome = page.locator('.window-controls');
    await expect(chrome.getByRole('button', { name: 'Fenster schließen', exact: true })).toHaveCSS(
      'width',
      '46px',
    );
    await expect(chrome.getByRole('button', { name: 'Fenster schließen', exact: true })).toHaveCSS(
      'height',
      '40px',
    );
    await expect(page.locator('.app-titlebar .source-confidence')).toBeVisible();
    await expect(page.locator('.app-titlebar .exo-notification-bell')).toHaveCSS('width', '40px');
    const frame = (await page.getByTestId('desktop-viewport').boundingBox())!;
    const right = (await chrome.boundingBox())!;
    expect(right.x + right.width).toBeLessThanOrEqual(frame.x + frame.width + 1);
  }
  await page.getByRole('button', { name: 'Weitere Aufnahmeaktionen', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Pausieren', exact: true }).click();
  await expect(page.locator('.app-ready')).toHaveAttribute('data-status', 'paused');
  await expect(page.locator('.app-ready i')).toHaveCSS('background-color', 'rgb(230, 197, 124)');
  await page.getByLabel('Studio theme').selectOption('light');
  await expect(page.locator('.app-ready i')).toHaveCSS('background-color', 'rgb(167, 118, 26)');
  await page.getByLabel('Window preset').selectOption('860×700');
  await page
    .getByTestId('desktop-viewport')
    .screenshot({ path: info.outputPath('titlebar-minimum-de.png') });
  await page.getByLabel('Window preset').selectOption('1280×800');
  await expect(brand).not.toHaveClass(/app-brand-compact/);
  await expect(brand.locator('.exo-brand-wordmark')).toBeVisible();
});

test('constrained native navigation reveals focused destinations without navigating on arrows', async ({
  page,
}) => {
  await page.goto('iframe.html?id=patterns-native-compositions--navigation&globals=locale:en');
  const nav = page.getByTestId('constrained-navigation').getByRole('navigation');
  const buttons = nav.getByRole('button');
  await expect(buttons).toHaveCount(5);
  await page.evaluate(() => document.fonts.ready);
  await expect
    .poll(() => nav.evaluate((element) => element.scrollWidth > element.clientWidth))
    .toBe(true);
  await buttons.first().focus();
  await page.keyboard.press('ArrowLeft');
  await expect(buttons.last()).toBeFocused();
  await expect(buttons.first()).toHaveAttribute('aria-current', 'page');
  await expect
    .poll(async () => {
      const strip = (await nav.boundingBox())!;
      const focused = (await buttons.last().boundingBox())!;
      return focused.x >= strip.x - 1 && focused.x + focused.width <= strip.x + strip.width + 1;
    })
    .toBe(true);
  await page.keyboard.press('Space');
  await expect(buttons.last()).toHaveAttribute('aria-current', 'page');
  await page.keyboard.press('ArrowRight');
  await expect(buttons.first()).toBeFocused();
  await expect.poll(() => nav.evaluate((element) => element.scrollLeft)).toBe(0);
  await page.keyboard.press('Enter');
  await expect(buttons.first()).toHaveAttribute('aria-current', 'page');
});
