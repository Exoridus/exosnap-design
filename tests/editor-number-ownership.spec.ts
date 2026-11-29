import { expect, test, type Page } from '@playwright/test';

async function openSingleVideo(page: Page) {
  await page.goto('iframe.html?id=windows-editor--selected-clip-inspector&globals=locale:en');
  await expect(page.locator('.editor-root')).toBeVisible();
  await page.getByRole('button', { name: 'Linked selection', exact: true }).click();
  await page.locator('[data-editable-id="editor.clip.video-3"] .editor-clip-content').click();
}

test('Editor pointer selection commits a numeric draft to its original clip and cancels invalid drafts', async ({
  page,
}) => {
  await openSingleVideo(page);
  const first = page.locator('[data-editable-id="editor.clip.video-1"] .editor-clip-content');
  const original = page.locator('[data-editable-id="editor.clip.video-3"] .editor-clip-content');
  const scale = page.getByRole('spinbutton', { name: 'Scale', exact: true });
  const undo = page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true });
  await scale.fill('125');
  await first.click();
  await expect(first).toHaveAttribute('aria-pressed', 'true');
  await expect(scale).toHaveValue('100');
  await original.click();
  await expect(scale).toHaveValue('125');
  await undo.click();
  await expect(scale).toHaveValue('100');
  await expect(undo).toBeDisabled();
  await page.getByRole('button', { name: 'Redo (Ctrl+Shift+Z)', exact: true }).click();
  await original.click();
  await expect(scale).toHaveValue('125');
  await scale.fill('999');
  await first.click();
  await expect(scale).toHaveValue('100');
  await original.click();
  await expect(scale).toHaveValue('125');
  await undo.click();
  await expect(scale).toHaveValue('100');
  await expect(undo).toBeDisabled();
});

test('Editor timing drafts finish before the same clip starts a move or trim gesture', async ({
  page,
}) => {
  await openSingleVideo(page);
  await page.getByRole('button', { name: /^Timing/ }).click();
  const duration = page.getByRole('spinbutton', { name: 'Duration (s)', exact: true });
  const start = page.getByRole('spinbutton', { name: 'Start (s)', exact: true });
  const undo = page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true });
  const clip = page.locator('[data-editable-id="editor.clip.video-3"]');
  await expect(duration).toHaveValue('64');
  await duration.fill('40');
  const handle = (await clip.locator('.editor-trim-end').boundingBox())!;
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + handle.width / 2 + 10, handle.y + handle.height / 2, {
    steps: 5,
  });
  await page.mouse.up();
  await expect.poll(async () => Number(await duration.inputValue())).toBeGreaterThan(40);
  expect(Number(await duration.inputValue())).toBeLessThan(45);
  await undo.click();
  await expect(duration).toHaveValue('40');
  await undo.click();
  await expect(duration).toHaveValue('64');
  await expect(undo).toBeDisabled();

  await start.fill('200');
  const body = (await clip.locator('.editor-clip-content').boundingBox())!;
  await page.mouse.move(body.x + 25, body.y + body.height / 2);
  await page.mouse.down();
  await page.mouse.move(body.x + 35, body.y + body.height / 2, { steps: 5 });
  await page.mouse.up();
  await expect.poll(async () => Number(await start.inputValue())).toBeGreaterThan(200);
  expect(Number(await start.inputValue())).toBeLessThan(210);
  await undo.click();
  await expect(start).toHaveValue('200');
  await undo.click();
  await expect(start).toHaveValue('95.2');
  await expect(undo).toBeDisabled();
});
