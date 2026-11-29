import { test, expect, type Page } from '@playwright/test';

const emptyRoute = 'iframe.html?id=windows-auxiliary--region-selection-empty&viewMode=story';
const drawnRoute = 'iframe.html?id=windows-auxiliary--region-selection&viewMode=story';
const lockedRoute = 'iframe.html?id=windows-auxiliary--region-selection-locked&viewMode=story';

async function frame(page: Page) {
  const box = await page.locator('.region-selector').boundingBox();
  if (!box) throw new Error('Region selector is not visible.');
  return box;
}
async function selection(page: Page) {
  const outer = await frame(page);
  const box = await page.locator('.region-selection-shell').boundingBox();
  if (!box) throw new Error('No region is selected.');
  return {
    x: (box.x - outer.x) / outer.width,
    y: (box.y - outer.y) / outer.height,
    width: box.width / outer.width,
    height: box.height / outer.height,
  };
}
async function drag(page: Page, from: { x: number; y: number }, to: { x: number; y: number }) {
  const box = await frame(page);
  await page.mouse.move(box.x + from.x * box.width, box.y + from.y * box.height);
  await page.mouse.down();
  await page.mouse.move(box.x + to.x * box.width, box.y + to.y * box.height, { steps: 8 });
  await page.mouse.up();
}
async function resize(page: Page, corner: string, to: { x: number; y: number }) {
  const box = await frame(page);
  const handle = await page.locator(`[data-region-handle="${corner}"]`).boundingBox();
  if (!handle) throw new Error(`Resize corner ${corner} is not visible.`);
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + to.x * box.width, box.y + to.y * box.height, { steps: 8 });
  await page.mouse.up();
}
function near(actual: number, expected: number) {
  expect(Math.abs(actual - expected)).toBeLessThan(0.008);
}

test('region selection draws, moves, resizes every corner and preserves physical minima at scaled logical sizes', async ({
  page,
}) => {
  test.setTimeout(120_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(emptyRoute);
  await page.getByLabel('Studio locale').selectOption('en');
  await page.getByLabel('Window width', { exact: true }).fill('960');
  await page.getByLabel('Window height', { exact: true }).fill('600');
  await page.getByLabel('Preview scale').selectOption('50');
  await expect(
    page.getByRole('button', { name: 'Use selected region', exact: true }),
  ).toBeDisabled();
  await expect(page.locator('.region-instruction')).toBeVisible();

  await test.step('Draw and move a real selection at 50 percent scale', async () => {
    await drag(page, { x: 0.1, y: 0.2 }, { x: 0.65, y: 0.7 });
    let actual = await selection(page);
    near(actual.x, 0.1);
    near(actual.y, 0.2);
    near(actual.width, 0.55);
    near(actual.height, 0.5);
    const dimensions = (await page.locator('.region-dimensions').innerText())
      .match(/\d+/g)!
      .map(Number);
    expect(Math.abs(dimensions[0] - 704)).toBeLessThan(4);
    expect(Math.abs(dimensions[1] - 400)).toBeLessThan(4);
    await expect(page.locator('.region-instruction')).toHaveCount(0);
    await drag(
      page,
      { x: actual.x + actual.width / 2, y: actual.y + actual.height / 2 },
      { x: actual.x + actual.width / 2 + 0.075, y: actual.y + actual.height / 2 + 0.08 },
    );
    actual = await selection(page);
    near(actual.x, 0.175);
    near(actual.y, 0.28);
    near(actual.width, 0.55);
    near(actual.height, 0.5);
  });

  await test.step('Resize all four corners while retaining each opposite anchor', async () => {
    await resize(page, 'nw', { x: 0.1, y: 0.1 });
    let actual = await selection(page);
    near(actual.x, 0.1);
    near(actual.y, 0.1);
    near(actual.x + actual.width, 0.725);
    near(actual.y + actual.height, 0.78);
    await resize(page, 'ne', { x: 0.9, y: 0.15 });
    actual = await selection(page);
    near(actual.x, 0.1);
    near(actual.y, 0.15);
    near(actual.x + actual.width, 0.9);
    near(actual.y + actual.height, 0.78);
    await resize(page, 'sw', { x: 0.15, y: 0.9 });
    actual = await selection(page);
    near(actual.x, 0.15);
    near(actual.y, 0.15);
    near(actual.x + actual.width, 0.9);
    near(actual.y + actual.height, 0.9);
    await resize(page, 'se', { x: 0.8, y: 0.8 });
    actual = await selection(page);
    near(actual.x, 0.15);
    near(actual.y, 0.15);
    near(actual.width, 0.65);
    near(actual.height, 0.65);
  });

  await test.step('Clamp minimum physical pixels and monitor bounds', async () => {
    let actual = await selection(page);
    await resize(page, 'se', { x: actual.x + 0.001, y: actual.y + 0.001 });
    await expect(page.locator('.region-dimensions')).toHaveText('64 × 64 px');
    actual = await selection(page);
    near(actual.width, 0.05);
    near(actual.height, 0.08);
    await drag(
      page,
      { x: actual.x + actual.width / 2, y: actual.y + actual.height / 2 },
      { x: 1.2, y: 1.2 },
    );
    actual = await selection(page);
    near(actual.x, 0.95);
    near(actual.y, 0.92);
    expect(actual.x + actual.width).toBeLessThanOrEqual(1.001);
    expect(actual.y + actual.height).toBeLessThanOrEqual(1.001);
    const box = await frame(page),
      label = await page.locator('.region-dimensions').boundingBox();
    expect(label!.x).toBeGreaterThanOrEqual(box.x);
    expect(label!.x + label!.width).toBeLessThanOrEqual(box.x + box.width + 1);
  });

  await test.step('Use keyboard percentages and lock capture ownership with Enter', async () => {
    const selector = page.getByRole('group', { name: 'Capture region selector', exact: true });
    await selector.focus();
    await selector.press('ArrowLeft');
    await selector.press('Control+ArrowUp');
    await selector.press('Shift+ArrowRight');
    await selector.press('Control+Shift+ArrowDown');
    const before = await selection(page);
    near(before.x, 0.93);
    near(before.y, 0.91);
    near(before.width, 0.07);
    near(before.height, 0.09);
    await expect(page.locator('.region-dimensions')).toHaveText('90 × 72 px');
    await selector.press('Enter');
    await expect(selector).toHaveAttribute('data-phase', 'locked');
    await expect(page.locator('[data-region-handle]')).toHaveCount(0);
    await expect(page.locator('.region-dimensions')).toHaveCount(0);
    await expect(
      page.getByRole('button', { name: 'Use selected region', exact: true }),
    ).toBeDisabled();
    await selector.press('ArrowLeft');
    await selector.press('Escape');
    await drag(page, { x: 0.2, y: 0.2 }, { x: 0.6, y: 0.6 });
    expect(await selection(page)).toEqual(before);
  });
  expect(errors).toEqual([]);
});

test('region native presets render both themes, Apply locks, and Escape dismisses only an unlocked overlay', async ({
  page,
}) => {
  await page.goto(drawnRoute);
  await page.getByLabel('Preview scale').selectOption('100');
  await expect(page.locator('.region-dimensions')).toHaveText('768 × 480 px');
  await page.evaluate(() => document.fonts.ready);
  await page
    .locator('.region-window')
    .screenshot({ path: test.info().outputPath('region-drawn-dark.png') });
  await page.getByLabel('Studio theme').selectOption('light');
  await page
    .locator('.region-window')
    .screenshot({ path: test.info().outputPath('region-drawn-light.png') });
  await page.getByLabel('Studio locale').selectOption('en');
  await page.getByRole('button', { name: 'Use selected region', exact: true }).click();
  await expect(page.locator('.region-selector')).toHaveAttribute('data-phase', 'locked');

  await page.goto(emptyRoute);
  await page.getByLabel('Studio locale').selectOption('en');
  await page
    .locator('.region-window')
    .screenshot({ path: test.info().outputPath('region-empty.png') });
  await page.getByRole('group', { name: 'Capture region selector', exact: true }).press('Escape');
  await expect(page.locator('.region-selector')).toHaveCount(0);
  await expect(page.getByRole('status')).toHaveText('Region selection cancelled');

  await page.goto(lockedRoute);
  await page.getByLabel('Studio locale').selectOption('en');
  const selector = page.getByRole('group', { name: 'Capture region selector', exact: true });
  await expect(selector).toHaveAttribute('data-phase', 'locked');
  await expect(
    page.locator('[data-region-handle], .region-dimensions, .region-instruction'),
  ).toHaveCount(0);
  const before = await selection(page);
  await selector.press('ArrowRight');
  await selector.press('Escape');
  expect(await selection(page)).toEqual(before);
  await expect(
    page.getByRole('button', { name: 'Use selected region', exact: true }),
  ).toBeDisabled();
});
