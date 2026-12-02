import { expect, test } from '@playwright/test';

test('Recorder scene overlays move, resize, hide and remove through actual native controls', async ({
  page,
}, info) => {
  await page.goto('iframe.html?id=windows-recorder--live&globals=locale:en;theme:dark;scale:100');
  await page.getByRole('checkbox', { name: 'Webcam', exact: true }).check();
  const webcam = page.getByRole('group', { name: 'Webcam overlay', exact: true });
  await expect(webcam).toBeVisible();
  const before = (await webcam.boundingBox())!;
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
  await page.mouse.down();
  await page.mouse.move(before.x + before.width / 2 + 60, before.y + before.height / 2 + 35, {
    steps: 8,
  });
  await page.mouse.up();
  await expect.poll(async () => (await webcam.boundingBox())!.x).toBeCloseTo(before.x + 60, 0);
  await expect.poll(async () => (await webcam.boundingBox())!.y).toBeCloseTo(before.y + 35, 0);
  await webcam.focus();
  await page.keyboard.press('Shift+ArrowRight');
  await expect.poll(async () => (await webcam.boundingBox())!.width).toBeGreaterThan(before.width);
  await page.keyboard.press('Shift+F10');
  await page.getByRole('menuitem', { name: 'Hide from recording', exact: true }).click();
  await expect(webcam.getByTitle('Hidden from recording')).toBeVisible();
  await page.getByRole('button', { name: 'Add overlay', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Add controller', exact: true }).click();
  const gamepad = page.getByRole('group', { name: 'Gamepad overlay', exact: true });
  await expect(gamepad).toBeVisible();
  await gamepad.focus();
  await page.keyboard.press('Shift+F10');
  await page.getByRole('menuitem', { name: 'Remove', exact: true }).click();
  await expect(gamepad).toHaveCount(0);
  await page
    .getByTestId('desktop-viewport')
    .screenshot({ path: info.outputPath('scene-placement.png') });
  const frame = (await page.getByTestId('desktop-viewport').boundingBox())!;
  const transport = (await page.locator('.record-transport').boundingBox())!;
  expect(frame.y + frame.height - transport.y - transport.height).toBeCloseTo(16, 0);
});

test('Recorder overlay capture loss discards a drag while a released grip retains its resize', async ({
  page,
}) => {
  await page.goto('iframe.html?id=windows-recorder--live&globals=locale:en;theme:dark;scale:100');
  await page.getByRole('checkbox', { name: 'Webcam', exact: true }).check();
  const webcam = page.getByRole('group', { name: 'Webcam overlay', exact: true });
  const before = (await webcam.boundingBox())!;
  await page.mouse.move(before.x + before.width / 2, before.y + before.height / 2);
  await page.mouse.down();
  await page.mouse.move(before.x + before.width / 2 + 40, before.y + before.height / 2 + 20);
  await expect.poll(async () => (await webcam.boundingBox())!.x).toBeCloseTo(before.x + 40, 0);
  await webcam.evaluate((element) => {
    element.addEventListener(
      'pointermove',
      (event) => element.releasePointerCapture((event as PointerEvent).pointerId),
      { once: true },
    );
  });
  await page.mouse.move(before.x + before.width / 2 + 45, before.y + before.height / 2 + 20);
  await page.mouse.up();
  await expect.poll(async () => (await webcam.boundingBox())!.x).toBeCloseTo(before.x, 0);
  await expect.poll(async () => (await webcam.boundingBox())!.y).toBeCloseTo(before.y, 0);

  const grip = (await webcam.locator('[data-corner="2"]').boundingBox())!;
  await page.mouse.move(grip.x + grip.width / 2, grip.y + grip.height / 2);
  await page.mouse.down();
  await page.mouse.move(grip.x + grip.width / 2 - 30, grip.y + grip.height / 2 - 20);
  const preview = (await webcam.boundingBox())!;
  expect(preview.width).toBeLessThan(before.width);
  await page.mouse.up();
  await expect.poll(async () => (await webcam.boundingBox())!.width).toBeCloseTo(preview.width, 0);
  await expect
    .poll(async () => (await webcam.boundingBox())!.height)
    .toBeCloseTo(preview.height, 0);
});

test('active recording settings retain their snapshot while next-recording edits survive navigation', async ({
  page,
}) => {
  await page.goto('iframe.html?id=windows-application--live&globals=locale:en;theme:dark');
  await page
    .locator('.record-start-split')
    .getByRole('button', { name: 'Record', exact: true })
    .click();
  const nav = page.getByRole('navigation', { name: 'Page navigation' });
  await nav.getByRole('button', { name: 'Settings', exact: true }).click();
  const container = page.getByRole('combobox', { name: 'Container', exact: true });
  await expect(container).toBeDisabled();
  await expect(container).toHaveValue('MKV');
  await page.getByRole('button', { name: 'Edit next recording', exact: true }).click();
  await container.selectOption('MP4');
  await page.getByRole('button', { name: 'Show active recording', exact: true }).click();
  await expect(container).toHaveValue('MKV');
  await expect(container).toBeDisabled();
  await page.getByRole('button', { name: 'Edit next recording', exact: true }).click();
  await expect(container).toHaveValue('MP4');
  await nav.getByRole('button', { name: 'Record', exact: true }).click();
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await nav.getByRole('button', { name: 'Settings', exact: true }).click();
  await expect(container).toHaveValue('MP4');
  await expect(container).toBeEnabled();
});
