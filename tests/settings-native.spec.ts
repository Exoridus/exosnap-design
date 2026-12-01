import { expect, test } from '@playwright/test';
import { setView } from './studio-toolbar';

test('Settings expert mode follows codec visibility and source assignment at native minimum width', async ({
  page,
}) => {
  await page.goto('iframe.html?id=windows-settings-sections--expert&globals=locale:en;theme:light');
  await setView(page, 'Window preset', '860×700');
  await expect(page.getByRole('spinbutton', { name: 'Frame rate', exact: true })).toHaveValue('60');
  await expect(page.getByRole('combobox', { name: 'Quality', exact: true })).toHaveCount(0);
  await page.getByRole('combobox', { name: 'Audio codec', exact: true }).selectOption('FLAC');
  await expect(page.getByRole('spinbutton', { name: 'Audio bitrate', exact: true })).toHaveCount(0);
  await expect(
    page.getByRole('spinbutton', { name: 'FLAC compression', exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Track', exact: true }).click();
  await page.getByRole('button', { name: 'Choose sources for Audio 2' }).click();
  const chooser = page.getByRole('dialog', { name: 'Add source to Audio 2' });
  await chooser.getByRole('checkbox', { name: 'Assign System to Audio 2' }).check();
  await chooser.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Gain and assignment for System on Audio 2' }),
  ).toBeVisible();
  expect(
    await page.locator('.settings-content').evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
  ).toBe(true);
});

test('Settings hotkey conflict, preset save and reset remain interactive through German narrow layout', async ({
  page,
}) => {
  await page.goto(
    'iframe.html?id=windows-settings-sections--standard&globals=locale:de;theme:dark',
  );
  await setView(page, 'Window preset', '860×700');
  const start = page.getByRole('textbox', { name: 'Start Tastenkürzel' });
  await start.click();
  await start.press('Control+R');
  await page.getByRole('textbox', { name: 'Pause Tastenkürzel' }).click();
  await page.keyboard.press('Control+R');
  await expect(page.getByRole('textbox', { name: 'Pause Tastenkürzel' })).toHaveAttribute(
    'aria-invalid',
    'true',
  );
  await page.getByRole('button', { name: 'Kopie speichern…', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Preset speichern' });
  await dialog.getByRole('textbox', { name: 'Preset-Name' }).fill('Deutsch schmal');
  await dialog.getByRole('button', { name: 'Speichern', exact: true }).click();
  await expect(page.getByRole('combobox', { name: 'Preset', exact: true })).toHaveValue(
    'Deutsch schmal',
  );
});

test('Settings update checks retain package-manager ownership after completion and preset changes', async ({
  page,
}) => {
  await page.goto(
    'iframe.html?id=windows-settings-sections--managed-updates&globals=locale:en;theme:light',
  );
  const guidance = page.getByText(
    'Package-managed installation. Update through your package manager.',
  );
  await expect(guidance).toBeVisible();
  await expect(page.getByText('ExoSnap 0.11.0 is up to date')).toHaveCount(0);
  await page.getByRole('button', { name: 'Check for updates', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Checking…', exact: true })).toBeDisabled();
  await expect(guidance).toBeVisible();
  await expect(page.getByText('ExoSnap 0.11.0 is up to date')).toBeVisible();
  await expect(guidance).toBeVisible();
  await page.getByRole('combobox', { name: 'Preset', exact: true }).selectOption('Quality');
  await expect(guidance).toBeVisible();
  await expect(page.getByText('ExoSnap 0.11.0 is up to date')).toBeVisible();
});

test('About copies the actual released reference identity with an explicit fixture boundary', async ({
  page,
}) => {
  await page.addInitScript(() =>
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        writeText: async () => {
          throw new Error('fixture denial');
        },
      },
    }),
  );
  await page.goto(
    'iframe.html?id=windows-settings-and-diagnostics--about&globals=locale:en;theme:light',
  );
  await expect(page.getByRole('link', { name: 'cee33654', exact: true })).toHaveAttribute(
    'href',
    /cee33654a26bb10e3ad020e62f75e2c4756d337b$/,
  );
  await page.getByRole('button', { name: 'Copy details', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Details to copy' })).toHaveValue(
    /browser reference fixture/,
  );
  await expect(page.locator('.about-copy-status')).toContainText('Clipboard unavailable');
});
