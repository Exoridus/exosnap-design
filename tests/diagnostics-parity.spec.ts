import { expect, test, type Page } from '@playwright/test';
import { setView } from './studio-toolbar';

async function openDiagnostics(
  page: Page,
  story: string,
  scenario: string,
  width = 1280,
  theme = 'dark',
) {
  const preview = process.env.DIAGNOSTICS_PREVIEW_ORIGIN;
  await page.goto(
    preview
      ? `${preview}/diagnostics-review.html?scenario=${scenario}&width=${width}&theme=${theme}`
      : `iframe.html?id=windows-diagnostics--${story}&globals=locale:en;theme:${theme}`,
  );
  if (!preview && width !== 1280)
    await setView(page, 'Window width', String(width), 'fill');
  await expect(page.locator('.diag-workspace')).toBeVisible();
}

test('Diagnostics native readiness, independent In-depth toggle and retained logs', async ({
  page,
}) => {
  await openDiagnostics(page, 'readiness', 'diagnostics-healthy');
  await expect(page.getByRole('heading', { name: 'Ready to record', exact: true })).toBeVisible();
  await expect(page.locator('[data-diagnostic-tile]')).toHaveCount(4);
  await page.getByRole('switch', { name: 'In-depth diagnostics' }).click();
  await expect(page.getByRole('region', { name: 'Measurement sources' })).toBeVisible();
  await page.getByRole('button', { name: 'Open logs', exact: true }).click();
  await page.getByPlaceholder('Search', { exact: true }).fill('Audio');
  await page.getByLabel('Severity', { exact: true }).selectOption('warning');
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await expect(page.getByRole('switch', { name: 'In-depth diagnostics' })).toBeChecked();
  await page.getByRole('button', { name: 'Open logs', exact: true }).click();
  await expect(page.getByPlaceholder('Search', { exact: true })).toHaveValue('Audio');
  await expect(page.getByLabel('Severity', { exact: true })).toHaveValue('warning');
  await expect(page.locator('.log-line')).toHaveCount(1);
});

test('Diagnostics hardware inspection preserves active encoder and narrow layout', async ({
  page,
}) => {
  await openDiagnostics(page, 'hardware', 'diagnostics-device', 860, 'light');
  const active = page.getByRole('button', { name: 'NVIDIA GeForce RTX 5070 Ti', exact: true });
  const secondary = page.getByRole('button', { name: 'Intel UHD Graphics 770', exact: true });
  await secondary.click();
  await expect(active).toHaveAttribute('data-active', 'true');
  await expect(secondary).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByRole('region', { name: 'Adapter capabilities' })).toContainText(
    'Not probed',
  );
  await page.getByRole('button', { name: 'Rescan adapters', exact: true }).click();
  await expect(page.getByRole('status')).toContainText('Fixture scan complete · 2 adapters');
  expect(
    await page
      .locator('.diag-reading-column')
      .evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
  ).toBe(true);
  await page.getByRole('button', { name: 'Create', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Support bundle · fixture' })).toBeVisible();
  const download = page.waitForEvent('download');
  await page.getByRole('link', { name: 'Download fixture bundle', exact: true }).click();
  expect((await download).suggestedFilename()).toBe('exosnap-support-fixture.json');
});

test('Diagnostics native ledger actions retain evidence across Editor and Settings navigation', async ({
  page,
}) => {
  await openDiagnostics(page, 'recording-degraded', 'diagnostics-live-degraded-collapsed');
  const audio = page.locator('[data-ledger-id="rec.audio.degraded"]');
  await audio.getByRole('button', { name: 'Show in log', exact: true }).click();
  await expect(page.getByPlaceholder('Search', { exact: true })).toHaveValue('rec.audio.degraded');
  await expect(page.getByPlaceholder('Search', { exact: true })).toBeFocused();
  await page.getByRole('button', { name: 'Overview', exact: true }).click();
  await audio.getByRole('button', { name: '00:03', exact: true }).click();
  await expect(
    page.getByRole('textbox', { name: 'Playhead (mm:ss.mmm)', exact: true }),
  ).toHaveValue('00:03.000');
  const nav = page.getByRole('navigation', { name: 'Page navigation' });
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
  await page.getByRole('button', { name: 'Simulate condition settling', exact: true }).click();
  await expect(audio).toHaveAttribute('data-active', 'false');
  await page.getByRole('button', { name: 'Stop fixture session', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Reset fixture', exact: true })).toBeFocused();
  await expect(
    page
      .getByRole('region', { name: 'Synthetic session ledger' })
      .getByRole('heading', { name: 'Last session', exact: true }),
  ).toBeVisible();
  await expect(page.locator('[data-ledger-id]').first()).toHaveAttribute(
    'data-ledger-id',
    'rec.gpu.contention',
  );
});
