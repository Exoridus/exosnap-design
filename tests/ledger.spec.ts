import { expect, test } from '@playwright/test';

test('shared LedgerCard exposes native geometry, independent evidence actions and controlled disclosures', async ({
  page,
}) => {
  await page.goto(
    'iframe.html?id=components-ledger-card--live&viewMode=story&globals=locale:en;theme:dark',
  );
  const live = page.getByTestId('live-component');
  const card = live.locator('.exo-ledger-card');
  const header = card.getByRole('button', {
    name: 'Warning. Audio device lost — recording continues',
    exact: true,
  });
  await expect(card).toHaveCSS('height', '44px');
  await expect(card).toHaveCSS('background-color', 'rgb(48, 44, 36)');
  await header.focus();
  await header.press('Enter');
  await expect(header).toHaveAttribute('aria-expanded', 'false');
  await header.press('Space');
  await expect(header).toHaveAttribute('aria-expanded', 'true');
  await header.press('Tab');
  await expect(card.getByRole('button', { name: '00:03', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(live.getByRole('status')).toHaveText('Open Editor at 3000 ms');
  await expect(header).toHaveAttribute('aria-expanded', 'true');
  await card.getByRole('button', { name: 'Log excerpt', exact: true }).click();
  await expect(card.locator('.exo-ledger-log')).toContainText('[fixture]');
  await header.click();
  await expect(card).toHaveCSS('height', '44px');
  await header.click();
  await expect(card.getByRole('button', { name: 'Log excerpt', exact: true })).toHaveAttribute(
    'aria-expanded',
    'true',
  );
  await card.getByRole('button', { name: 'Show in log', exact: true }).click();
  await expect(live.getByRole('status')).toHaveText('Show in log: rec.audio.degraded');
  await card.getByRole('button', { name: 'Check audio devices', exact: true }).click();
  await expect(live.getByRole('status')).toHaveText('Assisted action: fix.audio.check_devices');

  await page.goto(
    'iframe.html?id=components-ledger-card--live&viewMode=story&globals=locale:en;theme:light&args=active:false;expanded:true;count:3',
  );
  await expect(header).toHaveAttribute('aria-expanded', 'true');
  await expect(card).toHaveCSS('background-color', 'rgb(244, 245, 248)');
  await expect(card).toHaveCSS('border-top-color', 'rgb(167, 118, 26)');
  await expect(header).toHaveAccessibleDescription(/3× observed.*last/);
});

test('Diagnostics ledger retains evidence, filters logs, seeks Editor and routes assisted settings with scaled layouts', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(
    'iframe.html?id=windows-diagnostics-ledger--current&viewMode=story&globals=locale:de;theme:dark;scale:100',
  );
  const ledger = page.locator('.diagnostics-ledger');
  const audio = ledger.locator('[data-ledger-id="rec.audio.degraded"]');
  const gpu = ledger.locator('[data-ledger-id="rec.gpu.contention"]');
  await expect(audio).toHaveAttribute('data-active', 'true');
  await expect(gpu).toHaveCSS('height', '44px');
  await expect(gpu).toHaveCSS('background-color', 'rgb(21, 21, 23)');
  await page.evaluate(() => document.fonts.ready);
  await page.getByLabel('Studio locale').focus();
  await page
    .getByTestId('desktop-viewport')
    .screenshot({ path: info.outputPath('ledger-current-dark-1280x800.png') });
  await page.getByLabel('Studio theme').selectOption('light');
  await expect(audio).toHaveCSS('background-color', 'rgb(229, 220, 204)');
  await page
    .getByTestId('desktop-viewport')
    .screenshot({ path: info.outputPath('ledger-current-light-1280x800.png') });
  await page.getByLabel('Studio locale').selectOption('en');
  await audio.getByRole('button', { name: 'Show in log', exact: true }).click();
  await expect(page.getByPlaceholder('Search', { exact: true })).toHaveValue('rec.audio.degraded');
  await expect(page.getByPlaceholder('Search', { exact: true })).toBeFocused();
  await expect(page.locator('.log-line')).toHaveCount(1);
  await expect(page.locator('.log-line')).toHaveAttribute(
    'data-log-entry-id',
    'rec.audio.degraded',
  );
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await audio.getByRole('button', { name: '00:03', exact: true }).click();
  await expect(
    page.getByRole('textbox', { name: 'Playhead (mm:ss.mmm)', exact: true }),
  ).toHaveValue('00:03.000');
  const nav = page.getByRole('navigation', { name: 'Page navigation', exact: true });
  await nav.getByRole('button', { name: 'Diagnostics', exact: true }).click();
  await audio.getByRole('button', { name: 'Check audio devices', exact: true }).click();
  await expect
    .poll(() =>
      page
        .locator('[data-editable-id="settings.audio"]')
        .evaluate((element) => element.contains(document.activeElement)),
    )
    .toBe(true);
  await nav.getByRole('button', { name: 'Diagnostics', exact: true }).click();
  await expect(audio).toHaveAttribute('data-active', 'true');
  await ledger.getByRole('button', { name: 'Simulate condition settling', exact: true }).click();
  await expect(audio).toHaveAttribute('data-active', 'false');
  await expect(audio).toHaveCSS('background-color', 'rgb(244, 245, 248)');
  await expect(ledger.locator('[data-ledger-id]')).toHaveCount(2);
  await ledger.getByRole('button', { name: 'Stop fixture session', exact: true }).click();
  await expect(ledger.getByRole('button', { name: 'Reset fixture', exact: true })).toBeFocused();
  await expect(ledger.getByRole('heading', { name: 'Last session', exact: true })).toBeVisible();
  await expect(ledger.locator('[data-ledger-id]').first()).toHaveAttribute(
    'data-ledger-id',
    'rec.gpu.contention',
  );
  await expect(
    ledger.getByRole('button', { name: 'Check audio devices', exact: true }),
  ).toHaveCount(0);
  await page.getByLabel('Window width', { exact: true }).fill('860');
  await page.getByLabel('Window height', { exact: true }).fill('700');
  const viewport = page.getByTestId('desktop-viewport');
  await expect(viewport).toHaveCSS('width', '860px');
  await expect(viewport).toHaveCSS('height', '700px');
  await page.getByLabel('Preview scale').selectOption('50');
  // ScaledStage applies the footprint's new size through a ResizeObserver.
  await expect(page.locator('.reference-stage-native')).toHaveCSS(
    'transform',
    'matrix(0.5, 0, 0, 0.5, 0, 0)',
  );
  const logicalWidth = await gpu.evaluate((element) => element.clientWidth + 2);
  expect((await gpu.boundingBox())!.width / logicalWidth).toBeCloseTo(0.5, 2);
  expect(await ledger.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(
    true,
  );
  await gpu.getByRole('button', { name: 'Log excerpt', exact: true }).click();
  await expect(gpu.locator('.exo-ledger-log')).toBeVisible();
  await page.getByLabel('Window width', { exact: true }).fill('1280');
  await page.getByLabel('Window height', { exact: true }).fill('800');
  await page.getByLabel('Preview scale').selectOption('100');
  await page.getByLabel('Studio locale').selectOption('de');
  await page
    .getByTestId('desktop-viewport')
    .screenshot({ path: info.outputPath('ledger-stopped-light-1280x800.png') });
  expect(errors).toEqual([]);
});
