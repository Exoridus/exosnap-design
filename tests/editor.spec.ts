import { expect, test } from '@playwright/test';

async function openEditor(page: import('@playwright/test').Page, story = 'workspace') {
  await page.goto(`/iframe.html?id=windows-editor--${story}&globals=locale:en;theme:dark`);
  await expect(page.locator('.editor-root')).toBeVisible();
  const preview = page
    .getByTestId('studio-editor')
    .getByRole('button', { name: 'Preview', exact: true });
  if (await preview.count()) await preview.click();
  await expect(page.getByText('LIVE APPLICATION', { exact: true })).toBeVisible();
}

test('editor splits linked clips and restores them with undo/redo', async ({ page }) => {
  await openEditor(page);
  const clips = page.locator('.editor-clip');
  await expect(clips).toHaveCount(6);
  await page.locator('[data-editable-id="editor.clip.video-1"] .editor-clip-content').click();
  await page.getByRole('textbox', { name: 'Playhead (mm:ss.mmm)' }).fill('00:15.000');
  await page.getByRole('textbox', { name: 'Playhead (mm:ss.mmm)' }).press('Enter');
  await page.getByRole('button', { name: 'Split (S)' }).click();
  await expect(clips).toHaveCount(8);
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)' }).click();
  await expect(clips).toHaveCount(6);
  await page.getByRole('button', { name: 'Redo (Ctrl+Shift+Z)' }).click();
  await expect(clips).toHaveCount(8);
});

test('editor pointer move and trim each undo as one transaction', async ({ page }) => {
  await openEditor(page);
  const clip = page.locator('[data-editable-id="editor.clip.video-1"]');
  const original = await clip.boundingBox();
  expect(original).not.toBeNull();
  await page.mouse.move(original!.x + 35, original!.y + 28);
  await page.mouse.down();
  await page.mouse.move(original!.x + 95, original!.y + 28, { steps: 12 });
  await page.mouse.up();
  await expect.poll(async () => (await clip.boundingBox())!.x).toBeGreaterThan(original!.x + 20);
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)' }).click();
  await expect.poll(async () => (await clip.boundingBox())!.x).toBeCloseTo(original!.x, 0);
  const handle = await clip.locator('.editor-trim-end').boundingBox();
  await page.mouse.move(handle!.x + 3, handle!.y + 30);
  await page.mouse.down();
  await page.mouse.move(handle!.x + 25, handle!.y + 30, { steps: 10 });
  await page.mouse.up();
  await expect
    .poll(async () => (await clip.boundingBox())!.width)
    .toBeGreaterThan(original!.width + 10);
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)' }).click();
  await expect.poll(async () => (await clip.boundingBox())!.width).toBeCloseTo(original!.width, 0);
});

test('editor inspector properties and panel resizing remain interactive', async ({ page }) => {
  await openEditor(page, 'selected-clip-inspector');
  await expect(page.getByRole('spinbutton', { name: 'Scale', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Linked selection', exact: true }).click();
  await page.locator('[data-editable-id="editor.clip.video-3"] .editor-clip-content').click();
  const scale = page.getByRole('spinbutton', { name: 'Scale', exact: true });
  await scale.fill('125');
  await expect(scale).toHaveValue('125');
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)' }).click();
  await expect(scale).toHaveValue('100');
  const panel = page.locator('.editor-side-panel-right');
  const before = await panel.boundingBox();
  await page.getByRole('separator', { name: 'Resize side panel' }).focus();
  await page.keyboard.press('ArrowLeft');
  await expect.poll(async () => (await panel.boundingBox())!.width).toBeGreaterThan(before!.width);
});

test('editor export supports configuration, progress and cancellation', async ({ page }) => {
  await openEditor(page, 'export-options');
  await page.getByLabel('Format', { exact: true }).selectOption('mp4');
  await page.getByLabel('File name', { exact: true }).fill('My cut');
  await page
    .locator('.editor-export-options')
    .getByRole('button', { name: 'Export', exact: true })
    .click();
  await expect(page.getByRole('progressbar', { name: 'Export progress' })).toBeVisible();
  await expect
    .poll(async () => Number(await page.getByRole('progressbar').getAttribute('value')))
    .toBeGreaterThan(0);
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByText('Export cancelled', { exact: true })).toBeVisible();
  await expect(page.getByLabel('File name', { exact: true })).toHaveValue('My cut');
});

test('editor narrow timeline keeps compact labels and full track controls', async ({ page }) => {
  await openEditor(page);
  await page.getByRole('spinbutton', { name: 'Window width', exact: true }).fill('860');
  await page.getByRole('combobox', { name: 'Preview scale', exact: true }).selectOption('100');
  await expect
    .poll(async () => (await page.locator('.editor-track-header').first().boundingBox())!.width)
    .toBe(96);
  await expect(page.getByRole('button', { name: 'A1 Game mute', exact: true })).toHaveCount(0);
  await page.locator('summary[aria-label="A1 Game track actions"]').click();
  await page.getByRole('menuitem', { name: 'Toggle mute', exact: true }).click();
  await expect(
    page.locator('.editor-track-header').nth(1).locator('.editor-track-state'),
  ).toHaveText('M');
  const contentHeight = () =>
    page.locator('.editor-timeline-content').evaluate((element) => element.clientHeight);
  const viewportHeight = () =>
    page.locator('.editor-timeline-scroll').evaluate((element) => element.clientHeight);
  await expect.poll(async () => (await contentHeight()) - (await viewportHeight())).toBe(0);
  await page.getByRole('spinbutton', { name: 'Window width', exact: true }).fill('1920');
  await page.getByRole('spinbutton', { name: 'Window height', exact: true }).fill('1080');
  await expect
    .poll(async () => (await page.locator('.editor-track-header').first().boundingBox())!.width)
    .toBe(168);
  await expect.poll(async () => (await contentHeight()) - (await viewportHeight())).toBe(0);
});
