import { test, expect } from '@playwright/test';
import { setView, studioAction } from './studio-toolbar';
test('recorder source, pause, resume, review and application navigation', async ({ page }) => {
  await page.goto('iframe.html?id=windows-application--live&viewMode=story');
  const mark = page.locator('.app-brand .exo-brand');
  await expect(mark).toHaveAttribute('data-mark-state', 'idle');
  await expect(mark.locator('.exo-brand-wordmark svg')).toHaveAttribute(
    'viewBox',
    '1.09 -18.118 93.2 23.418',
  );
  await page.getByRole('button', { name: 'Aufnehmen', exact: true }).last().click();
  await expect(mark).toHaveAttribute('data-mark-state', 'recording');
  await page.getByRole('button', { name: 'Pausieren', exact: true }).click();
  await expect(mark).toHaveAttribute('data-mark-state', 'paused');
  await expect(page.getByRole('button', { name: 'Fortsetzen', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Fortsetzen', exact: true }).click();
  await expect(mark).toHaveAttribute('data-mark-state', 'recording');
  await page.getByRole('button', { name: 'Beenden', exact: true }).click();
  await expect(page.locator('.recording-review')).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Aufnahme durchsuchen' })).toBeVisible();
  await page.getByRole('button', { name: 'Im Editor öffnen' }).click();
  await expect(page.locator('.editor-root')).toBeVisible();
  await page.getByRole('button', { name: 'Einstellungen', exact: true }).click();
  await expect(page.locator('.settings-columns')).toBeVisible();
});
test('theme, accent, locale and native minimum dimensions are orthogonal', async ({ page }) => {
  await page.goto('iframe.html?id=windows-application--live&viewMode=story');
  await setView(page, 'Studio theme', 'light');
  await setView(page, 'Studio accent', 'violet');
  await setView(page, 'Studio locale', 'en');
  await expect(page.getByRole('button', { name: 'Settings', exact: true })).toBeVisible();
  await setView(page, 'Window preset', '860×700');
  await expect(page.getByTestId('desktop-viewport')).toHaveCSS('width', '860px');
  await expect(page.getByTestId('desktop-viewport')).toHaveCSS('height', '700px');
  await expect(page.locator('.exo-theme').first()).toHaveAttribute('data-theme', 'light');
  await expect(page.locator('.exo-theme').first()).toHaveAttribute('data-accent', 'violet');
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(page.locator('.settings-columns')).toHaveCSS('grid-template-columns', /\d/);
});
test('logs filter fixture entries and assisted diagnostics retain session evidence', async ({
  page,
}) => {
  await page.goto('iframe.html?id=windows-settings-and-diagnostics--degraded&viewMode=story');
  await page.getByRole('button', { name: 'Audiogeräte prüfen' }).click();
  await expect(page.locator('[data-editable-id="settings.audio"]')).toBeVisible();
  await page
    .locator('.app-titlebar')
    .getByRole('button', { name: 'Diagnose', exact: true })
    .click();
  await expect(page.getByRole('region', { name: 'Synthetisches Sitzungsprotokoll' })).toBeVisible();
  await page.getByRole('button', { name: 'Logs öffnen', exact: true }).click();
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
      `iframe.html?id=windows-application--live&viewMode=story&globals=theme:${theme};locale:de`,
    );
    await expect(page.locator('.record-preview')).toBeVisible();
    await setView(page, 'Preview scale', '100');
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

test('serialized edit:false keeps the application in interactive Preview', async ({ page }) => {
  await page.goto(
    'iframe.html?id=windows-application--live&viewMode=story&globals=edit:false;locale:en',
  );
  await expect(page.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'current');
  await expect(page.getByRole('complementary', { name: 'Design inspector' })).toHaveCount(0);
  const microphone = page
    .locator('[data-editable-id="recorder.sources"]')
    .getByRole('checkbox', { name: 'Microphone', exact: true });
  const before = await microphone.getAttribute('aria-checked');
  await microphone.click();
  await expect(microphone).toHaveAttribute('aria-checked', before === 'true' ? 'false' : 'true');
});

test('compact updater uses its 480 by 176 native size and saves a valid share document', async ({
  page,
}) => {
  await page.goto('iframe.html?id=windows-auxiliary--updater&viewMode=story');
  await expect(page.getByTestId('desktop-viewport')).toHaveCSS('width', '480px');
  await expect(page.getByTestId('desktop-viewport')).toHaveCSS('height', '176px');
  await expect(page.getByLabel('Window width')).toHaveValue('480');
  await expect(page.getByLabel('Window height')).toHaveValue('176');
  const view = page.getByRole('button', { name: 'View settings', exact: true });
  await view.click();
  await expect(
    page.getByRole('link', { name: 'ExoSnap v0.11.0 · cee33654', exact: true }),
  ).toHaveAttribute(
    'href',
    'https://github.com/Exoridus/exosnap/tree/cee33654a26bb10e3ad020e62f75e2c4756d337b',
  );
  await expect(page.locator('.workbench-source small')).toHaveText('Browser simulation');
  await view.click();
  await studioAction(page, 'Share');
  await expect(page).toHaveURL(/#design=/);
  await page.reload();
  await expect(page.getByTestId('desktop-viewport')).toHaveCSS('width', '480px');
  await expect(page.getByTestId('desktop-viewport')).toHaveCSS('height', '176px');
});

test('reference comparison preserves paused recorder state and normal navigation', async ({
  page,
}) => {
  await page.goto('iframe.html?id=windows-application--live&viewMode=story');
  await page.getByRole('button', { name: 'Aufnehmen', exact: true }).last().click();
  await page.getByRole('button', { name: 'Pausieren', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Fortsetzen', exact: true })).toBeVisible();
  for (const mode of ['side-by-side', 'overlay', 'difference', 'off']) {
    await setView(page, 'Reference comparison', mode);
    await expect(page.getByRole('button', { name: 'Fortsetzen', exact: true })).toBeVisible();
    if (mode !== 'off')
      await expect(
        page.getByRole('region', { name: 'Native reference comparison', exact: true }),
      ).toBeVisible();
  }
  await page.getByRole('button', { name: 'Einstellungen', exact: true }).click();
  await expect(page.locator('.settings-columns')).toBeVisible();
  await page.getByRole('button', { name: 'Aufnehmen', exact: true }).first().click();
  await expect(page.getByRole('button', { name: 'Fortsetzen', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Fortsetzen', exact: true }).click();
  await page.getByRole('button', { name: 'Beenden', exact: true }).click();
  await expect(page.locator('.recording-review')).toBeVisible();
  await expect(page.getByRole('slider', { name: 'Aufnahme durchsuchen' })).toBeVisible();
});

test('standalone studio loads project assets and retains settings across navigation', async ({
  page,
}) => {
  const failures: string[] = [];
  page.on('pageerror', (error) => failures.push(error.message));
  page.on('response', (response) => {
    if (response.status() >= 400 && /assets|\.js|\.css|\.ttf/.test(response.url()))
      failures.push(response.url());
  });
  await page.goto('studio/');
  await setView(page, 'Studio locale', 'en');
  await expect(
    page.getByRole('heading', { level: 1, name: 'ExoSnap Design Studio' }),
  ).toBeAttached();
  await page
    .locator('.app-titlebar')
    .getByRole('button', { name: 'Settings', exact: true })
    .click();
  await page.getByRole('combobox', { name: 'Container', exact: true }).selectOption('MP4');
  await page.locator('.app-titlebar').getByRole('button', { name: 'Record', exact: true }).click();
  await page
    .locator('.app-titlebar')
    .getByRole('button', { name: 'Settings', exact: true })
    .click();
  await expect(page.getByRole('combobox', { name: 'Container', exact: true })).toHaveValue('MP4');
  await page.getByRole('button', { name: 'Resize application window' }).focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect(page.getByLabel('Window width')).toHaveValue('1290');
  await page.evaluate(() => document.fonts.ready);
  expect(await page.evaluate(() => document.fonts.check('14px "Hanken Grotesk"'))).toBe(true);
  expect(failures).toEqual([]);
});
