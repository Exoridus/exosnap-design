import { expect, test } from '@playwright/test';
import { setView } from './studio-toolbar';

test('Recorder pointer cancellation discards both movement and resize drafts', async ({
  page,
}, info) => {
  await page.goto('iframe.html?id=windows-recorder--live&globals=locale:en;theme:dark;scale:100');
  await page.getByRole('checkbox', { name: 'Webcam', exact: true }).check();
  const webcam = page.getByRole('group', { name: 'Webcam overlay', exact: true });
  const original = (await webcam.boundingBox())!;
  await page.mouse.move(original.x + original.width / 2, original.y + original.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    original.x + original.width / 2 + 60,
    original.y + original.height / 2 + 35,
    {
      steps: 5,
    },
  );
  await expect.poll(async () => (await webcam.boundingBox())!.x).toBeCloseTo(original.x + 60, 0);
  await webcam.dispatchEvent('pointercancel', { pointerId: 1, pointerType: 'mouse' });
  await page.mouse.up();
  await expect.poll(async () => (await webcam.boundingBox())!.x).toBeCloseTo(original.x, 0);
  await expect.poll(async () => (await webcam.boundingBox())!.y).toBeCloseTo(original.y, 0);

  const grip = (await webcam.locator('[data-corner="2"]').boundingBox())!;
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x + grip.width / 2 + 45, grip.y + grip.height / 2 + 30, { steps: 5 });
  await expect
    .poll(async () => (await webcam.boundingBox())!.width)
    .toBeGreaterThan(original.width);
  await webcam.dispatchEvent('pointercancel', { pointerId: 1, pointerType: 'mouse' });
  await page.mouse.up();
  await expect.poll(async () => (await webcam.boundingBox())!.width).toBeCloseTo(original.width, 0);
  await expect
    .poll(async () => (await webcam.boundingBox())!.height)
    .toBeCloseTo(original.height, 0);
  await page
    .getByTestId('desktop-viewport')
    .screenshot({ path: info.outputPath('scene-cancel.png') });
});

for (const fixture of [
  {
    locale: 'en',
    theme: 'light',
    trigger: 'Save a copy…',
    title: 'Save preset',
    field: 'Preset name',
    save: 'Save',
  },
  {
    locale: 'de',
    theme: 'dark',
    trigger: 'Kopie speichern…',
    title: 'Preset speichern',
    field: 'Preset-Name',
    save: 'Speichern',
  },
]) {
  test(`Preset keyboard entry, validation and dismissal at native minimum in ${fixture.locale}`, async ({
    page,
  }, info) => {
    await page.goto(
      `iframe.html?id=windows-settings-sections--standard&globals=locale:${fixture.locale};theme:${fixture.theme}`,
    );
    await setView(page, 'Window preset', '860×700');
    const opener = page.getByRole('button', { name: fixture.trigger, exact: true });
    await opener.click();
    const dialog = page.getByRole('dialog', { name: fixture.title });
    const field = dialog.getByRole('textbox', { name: fixture.field });
    await expect(field).toBeFocused();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    await page.keyboard.type('Keyboard preset');
    await page.keyboard.press('Enter');
    await expect(dialog).toBeHidden();
    await expect(page.getByRole('combobox', { name: 'Preset', exact: true })).toHaveValue(
      'Keyboard preset',
    );
    await expect(opener).toBeFocused();
    await opener.click();
    await page.keyboard.type('Keyboard preset');
    await expect(field).toHaveAttribute('aria-invalid', 'true');
    await expect(dialog.getByRole('button', { name: fixture.save, exact: true })).toBeDisabled();
    await page.keyboard.press('Enter');
    await expect(dialog).toBeVisible();
    await page
      .getByTestId('desktop-viewport')
      .screenshot({ path: info.outputPath(`preset-${fixture.locale}.png`) });
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(opener).toBeFocused();
  });
}

for (const fixture of [
  { locale: 'en', theme: 'dark', empty: 'No matching entries', copy: 'Copy' },
  { locale: 'de', theme: 'light', empty: 'Keine passenden Einträge', copy: 'Kopieren' },
]) {
  test(`Native empty and long Logs scenes remain readable at 860×700 in ${fixture.locale}`, async ({
    page,
  }, info) => {
    await page.goto(
      `iframe.html?id=windows-settings-and-diagnostics--logs-empty&globals=locale:${fixture.locale};theme:${fixture.theme}`,
    );
    await setView(page, 'Window preset', '860×700');
    await expect(page.getByRole('log')).toContainText(fixture.empty);
    await expect(page.getByRole('button', { name: fixture.copy, exact: true })).toBeDisabled();
    await page.goto(
      `iframe.html?id=windows-settings-and-diagnostics--logs-long-message&globals=locale:${fixture.locale};theme:${fixture.theme}`,
    );
    await setView(page, 'Window preset', '860×700');
    const log = page.getByRole('log');
    await expect(log).toContainText('CaptureTargetDiscovery');
    await expect(log).toContainText(
      '<output folder>/Very/Long/Path/That/Still/Needs/To/Be/Readable',
    );
    await expect(page.getByRole('button', { name: fixture.copy, exact: true })).toBeEnabled();
    expect(await log.evaluate((element) => element.scrollWidth <= element.clientWidth + 1)).toBe(
      true,
    );
    const category = log.locator('.log-line > span:not(.exo-badge)');
    expect(
      await category.evaluate((element) => element.scrollWidth <= element.clientWidth + 1),
    ).toBe(true);
    await page.screenshot({ path: info.outputPath(`logs-long-${fixture.locale}.png`) });
  });
}
