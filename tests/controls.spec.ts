import { expect, test } from '@playwright/test';

test('typed field Controls update the actual input and canvas editing updates its arg', async ({
  page,
}) => {
  await page.goto('?path=/story/components-fields--text-field&globals=locale:en');
  const canvas = page.frameLocator('#storybook-preview-iframe');
  const input = canvas.getByTestId('live-component').getByRole('textbox', { name: 'Preset name' });
  await expect(input).toHaveValue('Recording preset');
  const showPanel = page.getByRole('button', { name: 'Show addon panel', exact: true });
  if (await showPanel.isVisible()) await showPanel.click();
  await page.getByRole('tab', { name: /^Controls/ }).click();
  const valueControl = page.locator('#control-value');
  await valueControl.fill('From Controls');
  await valueControl.press('Tab');
  await expect(input).toHaveValue('From Controls');
  const disabledControl = page.locator('#control-disabled');
  await disabledControl.focus();
  await disabledControl.press('Space');
  await expect(input).toBeDisabled();
  await disabledControl.press('Space');
  await expect(input).toBeEnabled();
  await input.fill('Canvas edit');
  await expect(valueControl).toHaveValue('Canvas edit');
  await page.locator('#control-error').fill('A name is required.');
  await page.locator('#control-error').press('Tab');
  await expect(input).toHaveAttribute('aria-invalid', 'true');
  await expect(canvas.getByTestId('live-component').getByText('A name is required.')).toBeVisible();
});
