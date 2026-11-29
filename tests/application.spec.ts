import { test, expect } from '@playwright/test';
test('recorder source, pause, resume, review and application navigation', async ({ page }) => {
  await page.goto('/iframe.html?id=windows-application--live&viewMode=story');
  await page.getByRole('button', { name: 'Aufnehmen', exact: true }).last().click();
  await page.getByRole('button', { name: 'Pausieren', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Fortsetzen', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Fortsetzen', exact: true }).click();
  await page.getByRole('button', { name: 'Beenden', exact: true }).click();
  await expect(page.getByText('Aufnahme abgeschlossen', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Im Editor öffnen' }).click();
  await expect(page.locator('.editor-root')).toBeVisible();
  await page.getByRole('button', { name: 'Einstellungen', exact: true }).click();
  await expect(page.locator('.settings-columns')).toBeVisible();
});
test('theme, accent, locale and native minimum dimensions are orthogonal', async ({ page }) => {
  await page.goto('/iframe.html?id=windows-application--live&viewMode=story');
  await page.getByLabel('Studio theme').selectOption('light');
  await page.getByLabel('Studio accent').selectOption('violet');
  await page.getByLabel('Studio locale').selectOption('en');
  await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeVisible();
  await page.getByLabel('Window preset').selectOption('860×700');
  await expect(page.getByTestId('desktop-viewport')).toHaveCSS('width', '860px');
  await expect(page.getByTestId('desktop-viewport')).toHaveCSS('height', '700px');
  await expect(page.locator('.exo-theme').first()).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('.exo-theme').first()).toHaveAttribute('data-accent', 'violet');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.locator('.settings-columns')).toHaveCSS('grid-template-columns', /\d/);
});
test('logs filter real fixture entries and recoverable diagnostics clear', async ({ page }) => {
  await page.goto('/iframe.html?id=windows-settings-and-diagnostics--degraded&viewMode=story');
  await page.getByRole('button', { name: 'Standardgerät verwenden' }).click();
  await expect(page.getByText('Audiogerät nicht verfügbar', { exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Protokolle', exact: true }).click();
  await page.getByLabel('Schweregrad').selectOption('error');
  await expect(page.locator('.log-line')).toHaveCount(1);
  await page.getByPlaceholder('Suchen').fill('not present');
  await expect(page.getByText('Keine passenden Einträge')).toBeVisible();
});
test('project base path loads original fonts and icons', async ({ page }) => {
  const failed: string[] = [];
  page.on('response', (r) => {
    if (r.status() >= 400 && /assets|\.js|\.css/.test(r.url())) failed.push(r.url());
  });
  await page.goto('/exosnap-design/iframe.html?id=windows-application--live&viewMode=story');
  await expect(page.locator('.record-preview')).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('14px "Hanken Grotesk"'))).toBe(true);
  expect(failed).toEqual([]);
});
for (const theme of ['dark', 'light'])
  test(`visual recorder and editor ${theme}`, async ({ page }, info) => {
    await page.goto(
      `/iframe.html?id=windows-application--live&viewMode=story&globals=theme:${theme};locale:de`,
    );
    await expect(page.locator('.record-preview')).toBeVisible();
    await page.getByLabel('Preview scale').selectOption('100');
    await page.evaluate(() => document.fonts.ready);
    await page
      .getByTestId('desktop-viewport')
      .screenshot({ path: info.outputPath(`recorder-${theme}.png`) });
    await page.getByRole('button', { name: 'Bearbeiten', exact: true }).click();
    await expect(page.locator('.editor-root')).toBeVisible();
    await page
      .getByTestId('desktop-viewport')
      .screenshot({ path: info.outputPath(`editor-${theme}.png`) });
  });
