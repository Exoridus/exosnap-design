import { expect, test } from '@playwright/test';

test('NumberField honors its existing input height style without clipping the field or steppers', async ({
  page,
}) => {
  const route = 'iframe.html?id=components-fields--number&globals=locale:en;theme:light';
  await page.goto(`${route}&args=style.height:64`);
  const live = page.getByTestId('live-component');
  const input = live.getByRole('spinbutton', { name: 'Audio bitrate' });
  const control = live.locator('.exo-number-control');
  const column = live.locator('.exo-number-steppers');
  await expect(input).toHaveValue('160');
  // Storybook passes the existing style prop through the real story/component;
  // this is not a test-only DOM style mutation.
  await expect
    .poll(() => input.evaluate((element) => (element as HTMLElement).style.height))
    .toBe('64px');
  const fieldBox = (await control.boundingBox())!;
  const inputBox = (await input.boundingBox())!;
  const columnBox = (await column.boundingBox())!;
  const increaseBox = (await column.locator('button').first().boundingBox())!;
  const decreaseBox = (await column.locator('button').last().boundingBox())!;
  expect(fieldBox.height).toBe(64);
  expect(inputBox.height).toBe(64);
  expect(inputBox.y).toBe(fieldBox.y);
  expect(columnBox.y).toBe(fieldBox.y);
  expect(columnBox.height).toBe(64);
  expect(increaseBox.height).toBe(32);
  expect(decreaseBox.height).toBe(32);
  expect(decreaseBox.y + decreaseBox.height).toBe(fieldBox.y + fieldBox.height);
  await live.getByRole('button', { name: 'Increase Audio bitrate' }).click();
  await expect(input).toHaveValue('176');

  await page.goto(route);
  await expect(input).toHaveValue('160');
  await expect(control).toHaveCSS('height', '36px');
  await expect(column).toHaveCSS('height', '36px');
  await expect(column.locator('button').first()).toHaveCSS('height', '18px');
});
