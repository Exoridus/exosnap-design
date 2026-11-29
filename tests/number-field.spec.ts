import { expect, test } from '@playwright/test';

test('Settings bitrate accepts a complete draft, rejects invalid edits and retains the committed value', async ({
  page,
}) => {
  await page.goto('iframe.html?id=windows-application--settings-workspace&globals=locale:en');
  const input = page.getByRole('spinbutton', { name: 'Audio bitrate', exact: true });
  const encoding = page.locator('[data-editable-id="settings.encoding"]');
  await expect(input).toHaveValue('160');
  await expect
    .poll(async () => {
      const labels = await encoding.getByText('Audio bitrate', { exact: true }).all();
      return (await Promise.all(labels.map((label) => label.isVisible()))).filter(Boolean).length;
    })
    .toBe(1);
  await input.fill('');
  await input.pressSequentially('96');
  await expect(input).toHaveValue('96');
  await expect(encoding.getByText(/160 kbps/)).toBeVisible();
  await input.press('Enter');
  await expect(encoding.getByText(/96 kbps/)).toBeVisible();
  await input.fill('999');
  await input.press('Enter');
  await expect(input).toHaveValue('96');
  await input.press('ArrowUp');
  await expect(input).toHaveValue('112');
  await expect(encoding.getByText(/112 kbps/)).toBeVisible();
  const navigation = page.locator('.app-titlebar .exo-tabs');
  await navigation.getByRole('button', { name: 'Edit', exact: true }).click();
  await navigation.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(input).toHaveValue('112');
});

test('Editor commits a typed scale once before Undo and keeps fractional duration stepping', async ({
  page,
}) => {
  await page.goto('iframe.html?id=windows-editor--selected-clip-inspector&globals=locale:en');
  await expect(page.locator('.editor-root')).toBeVisible();
  await page.getByRole('button', { name: 'Linked selection', exact: true }).click();
  await page.locator('[data-editable-id="editor.clip.video-3"] .editor-clip-content').click();
  const scale = page.getByRole('spinbutton', { name: 'Scale', exact: true });
  const undo = page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true });
  await expect(undo).toBeDisabled();
  await scale.fill('');
  await scale.pressSequentially('125');
  await expect(undo).toBeEnabled();
  await undo.click();
  await expect(scale).toHaveValue('100');
  await expect(undo).toBeDisabled();
  await page.getByRole('button', { name: 'Redo (Ctrl+Shift+Z)', exact: true }).click();
  await expect(scale).toHaveValue('125');
  await undo.click();
  await expect(scale).toHaveValue('100');
  await expect(undo).toBeDisabled();
  await page.getByRole('button', { name: /^Timing/ }).click();
  const duration = page.getByRole('spinbutton', { name: 'Duration (s)', exact: true });
  const original = Number(await duration.inputValue());
  await duration.press('ArrowUp');
  await expect
    .poll(async () => Number(await duration.inputValue()) - original)
    .toBeGreaterThan(0.03);
  expect(Number(await duration.inputValue()) - original).toBeLessThan(0.04);
  await undo.click();
  await expect(duration).toHaveValue(String(original));
  await expect(undo).toBeDisabled();
});

test('original Number Controls synchronize committed values and expose native stepper geometry', async ({
  page,
}, info) => {
  await page.goto('?path=/story/components-fields--number&globals=locale:en;theme:light');
  const canvas = page.frameLocator('#storybook-preview-iframe');
  const live = canvas.getByTestId('live-component');
  const input = live.getByRole('spinbutton', { name: 'Audio bitrate' });
  await expect(input).toHaveValue('160');
  const showPanel = page.getByRole('button', { name: 'Show addon panel', exact: true });
  if (await showPanel.isVisible()) await showPanel.click();
  await page.getByRole('tab', { name: /^Controls/ }).click();
  const valueControl = page.locator('#control-value');
  await valueControl.fill('192');
  await valueControl.press('Tab');
  await expect(input).toHaveValue('192');
  await input.fill('');
  await input.pressSequentially('96');
  await expect(valueControl).toHaveValue('192');
  await input.press('Enter');
  await expect(valueControl).toHaveValue('96');
  await live.getByRole('button', { name: 'Increase Audio bitrate' }).click();
  await expect(valueControl).toHaveValue('112');
  await expect(live.locator('.exo-number-control')).toHaveCSS('height', '36px');
  await expect(live.locator('.exo-number-steppers')).toHaveCSS('width', '30px');
  await expect(live.locator('.exo-number-steppers > button').first()).toHaveCSS('height', '18px');
  await expect(input).toHaveCSS('font-size', '14px');
  await expect(live.locator('.exo-number-suffix')).toHaveCSS('font-size', '14px');
  await expect(input).toHaveAccessibleDescription('kbps');
  await live.screenshot({ path: info.outputPath('number-field-light-candidate.png') });
  await page.locator('#control-errorText').fill('Choose a supported bitrate.');
  await page.locator('#control-errorText').press('Tab');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(input).toHaveAccessibleDescription('Choose a supported bitrate.');
  const disabled = page.locator('#control-disabled');
  await disabled.focus();
  await disabled.press('Space');
  await expect(input).toBeDisabled();
  await expect(input).toHaveCSS('opacity', '1');
  await expect(live.getByRole('button', { name: 'Increase Audio bitrate' })).toBeDisabled();
});
