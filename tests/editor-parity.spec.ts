import { expect, test, type Page } from '@playwright/test';

async function openEditor(page: Page, story: string, scenario: string) {
  const preview = process.env.EDITOR_PREVIEW_ORIGIN;
  await page.goto(
    preview
      ? `${preview}/editor-review.html?scenario=${scenario}`
      : `iframe.html?id=windows-editor--${story}&globals=locale:en;theme:dark`,
  );
  await expect(page.locator('.editor-root')).toBeVisible();
}

test('editor parity media tabs import and place every chosen audio stream', async ({ page }) => {
  await openEditor(page, 'media-empty', 'edit-media-empty');
  const browser = page.locator('.editor-source-browser');
  await browser.getByRole('tab', { name: 'Folders' }).click();
  await browser.getByRole('button', { name: 'Add sample folder' }).click();
  await expect(browser.getByRole('button', { name: 'Sample recordings' })).toBeVisible();
  await browser.getByRole('tab', { name: 'Project', exact: true }).click();
  await browser.getByRole('button', { name: 'Add media' }).click();
  await page.getByRole('menuitem', { name: 'Add files', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Add files', exact: true });
  await dialog.getByRole('combobox', { name: 'File', exact: true }).selectOption('commentary');
  await dialog.getByRole('button', { name: 'Import fixture' }).click();
  await browser.getByRole('button', { name: 'Place imported media' }).click();
  await expect(page.locator('.editor-clip')).toHaveCount(2);
  await expect(page.locator('.editor-track-audio')).toHaveCount(2);
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)' }).click();
  await expect(page.locator('.editor-clip')).toHaveCount(0);
});

test('editor parity source audio overlap is explicit and remains undoable', async ({ page }) => {
  await openEditor(page, 'source-audio-choice', 'edit-source-audio-choice');
  const dialog = page.getByRole('dialog', { name: 'Audio: Commentary.mkv' });
  await dialog.getByRole('checkbox', { name: 'Game · Audio · 2 channels' }).click();
  await dialog.getByRole('checkbox', { name: 'Microphone · Audio · 2 channels' }).click();
  await expect(dialog.getByRole('button', { name: 'Apply', exact: true })).toBeDisabled();
  await dialog.getByRole('checkbox', { name: /despite overlapping content/ }).click();
  await dialog.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(dialog).not.toBeVisible();
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)' }).click();
  await page.getByRole('button', { name: 'Choose source audio', exact: true }).click();
  await expect(
    dialog.getByRole('checkbox', { name: 'Game · Audio · 2 channels' }),
  ).not.toBeChecked();
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
});

test('editor parity project save guard retains a reopenable document snapshot', async ({
  page,
}) => {
  await openEditor(page, 'project-discard', 'edit-project-discard');
  const dialog = page.getByRole('dialog', { name: 'Save changes before continuing?' });
  await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
  await dialog.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.locator('.editor-clip')).toHaveCount(0);
  await page.getByRole('button', { name: 'Project', exact: true }).click();
  await page.getByRole('menuitem', { name: /Open project/ }).click();
  await page
    .getByRole('dialog', { name: 'Open project', exact: true })
    .getByRole('button', { name: 'Open', exact: true })
    .click();
  await expect(page.locator('.editor-clip')).toHaveCount(6);
});

test('editor parity animation keys and mix gain retain native edit ownership', async ({ page }) => {
  await openEditor(page, 'video-automation', 'edit-video-automation');
  await page.getByRole('button', { name: 'Add keyframe for Scale' }).click();
  await expect(page.getByRole('button', { name: 'Remove keyframe for Scale' })).toBeVisible();
  await page.getByRole('spinbutton', { name: 'Scale', exact: true }).fill('120');
  await page.getByRole('spinbutton', { name: 'Scale', exact: true }).press('Enter');
  await expect(page.getByRole('spinbutton', { name: 'Scale', exact: true })).toHaveValue('120');
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)' }).click();
  await expect(page.getByRole('spinbutton', { name: 'Scale', exact: true })).not.toHaveValue('120');
  await page.getByRole('button', { name: 'Mix', exact: true }).click();
  const gain = page.getByRole('spinbutton', { name: 'A1 Game gain in decibels' });
  await gain.fill('-9');
  await gain.press('Enter');
  await page.getByRole('button', { name: 'Solo A1 Game (monitoring only)' }).click();
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)' }).click();
  await expect(gain).toHaveValue('0');
  await expect(
    page.getByRole('button', { name: 'Solo A1 Game (monitoring only)' }),
  ).toHaveAttribute('aria-pressed', 'true');
});

test('editor parity export failure can retry and cancel at the native minimum size', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1100, height: 850 });
  await openEditor(page, 'export-failed', 'edit-export-failed');
  if (!process.env.EDITOR_PREVIEW_ORIGIN) {
    await page.getByRole('spinbutton', { name: 'Window width', exact: true }).fill('860');
    await page.getByRole('spinbutton', { name: 'Window height', exact: true }).fill('700');
  }
  await expect(page.getByText('Export failed', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByRole('progressbar', { name: 'Export progress' })).toBeVisible();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByText('Export cancelled', { exact: true })).toBeVisible();
});
