import { expect, test } from '@playwright/test';

async function openEditor(page: import('@playwright/test').Page, story = 'workspace') {
  await page.goto(`iframe.html?id=windows-editor--${story}&globals=locale:en;theme:dark`);
  await expect(page.locator('.editor-root')).toBeVisible();
  const preview = page
    .getByTestId('studio-editor')
    .getByRole('button', { name: 'Preview', exact: true });
  if (await preview.count()) {
    await preview.click();
    await expect(preview).toHaveAttribute('aria-pressed', 'true');
  }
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
  await page.getByRole('button', { name: 'A1 Game track actions', exact: true }).click();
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

test('editor crossfade popup edits real junctions and converts an overlap with undo', async ({
  page,
}) => {
  await openEditor(page, 'crossfade-popup');
  const dialog = page.getByRole('dialog', { name: 'Crossfade', exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('width', '300px');
  await expect
    .poll(async () => {
      const popup = (await dialog.boundingBox())!;
      const window = (await page.getByTestId('desktop-viewport').boundingBox())!;
      return Math.abs(popup.y + popup.height / 2 - (window.y + window.height / 2));
    })
    .toBeLessThan(1);
  await expect(page.locator('.editor-junction')).toHaveCount(2);
  await dialog.getByRole('textbox', { name: 'Duration', exact: true }).fill('00:01.600');
  await dialog.getByRole('textbox', { name: 'Duration', exact: true }).press('Enter');
  await expect(dialog.getByRole('textbox', { name: 'End', exact: true })).toHaveValue('01:36.800');
  await dialog.getByRole('combobox', { name: 'Curve', exact: true }).selectOption('bias');
  await dialog.getByRole('textbox', { name: 'Curve bias', exact: true }).fill('50');
  await dialog.getByRole('textbox', { name: 'Curve bias', exact: true }).press('Enter');
  await expect(page.locator('.editor-junction-curve[data-curve="bias"]')).toHaveCount(1);
  await dialog.getByRole('button', { name: 'Convert to hard cut', exact: true }).click();
  await expect(dialog).toHaveCount(0);
  await page
    .getByRole('button', { name: 'Hard cut. Enter to adjust.', exact: true })
    .first()
    .press('Enter');
  const cutDialog = page.getByRole('dialog', { name: 'Hard cut', exact: true });
  await expect(cutDialog.getByRole('textbox', { name: 'Cut position', exact: true })).toBeVisible();
  await cutDialog.getByRole('button', { name: 'Remove overlap', exact: true }).click();
  await expect(page.locator('.editor-junction')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true }).click();
  await expect(page.locator('.editor-junction')).toHaveCount(2);
});

test('editor session and undo history survive application navigation', async ({ page }) => {
  await page.clock.install();
  await openEditor(page);
  await page.locator('[data-editable-id="editor.clip.video-1"] .editor-clip-content').click();
  await page.getByRole('textbox', { name: 'Playhead (mm:ss.mmm)' }).fill('00:15.000');
  await page.getByRole('textbox', { name: 'Playhead (mm:ss.mmm)' }).press('Enter');
  await page.getByRole('button', { name: 'Split (S)', exact: true }).click();
  await page
    .locator('.app-titlebar')
    .getByRole('button', { name: 'Settings', exact: true })
    .click();
  await expect(page.locator('.editor-root')).toHaveCount(0);
  await page.locator('.app-titlebar').getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(page.locator('.editor-clip')).toHaveCount(8);
  await expect(page.getByRole('textbox', { name: 'Playhead (mm:ss.mmm)' })).toHaveValue(
    '00:15.000',
  );
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true }).click();
  await expect(page.locator('.editor-clip')).toHaveCount(6);
  await page.getByRole('button', { name: 'Export', exact: true }).click();
  await page
    .locator('.editor-export-options')
    .getByRole('button', { name: 'Export', exact: true })
    .click();
  const progressBefore = Number(
    await page.getByRole('progressbar', { name: 'Export progress' }).getAttribute('value'),
  );
  await page
    .locator('.app-titlebar')
    .getByRole('button', { name: 'Settings', exact: true })
    .click();
  await page.clock.fastForward(1000);
  await page.locator('.app-titlebar').getByRole('button', { name: 'Edit', exact: true }).click();
  const progressAfter = Number(
    await page.getByRole('progressbar', { name: 'Export progress' }).getAttribute('value'),
  );
  expect(progressAfter).toBeGreaterThan(progressBefore);
});

test('editor source replacement reviews identity, duration and audio before applying one undoable edit', async ({
  page,
}) => {
  await openEditor(page, 'source-relink-review');
  const dialog = page.getByRole('dialog', { name: 'Relink source: Commentary.mkv', exact: true });
  await expect(dialog).toBeVisible();
  await expect(dialog).toHaveCSS('width', '620px');
  await expect
    .poll(async () => {
      const popup = (await dialog.boundingBox())!;
      const window = (await page.getByTestId('desktop-viewport').boundingBox())!;
      return Math.abs(popup.y + popup.height / 2 - (window.y + window.height / 2));
    })
    .toBeLessThan(1);
  const expectedIdentity = await dialog
    .locator('.editor-source-replacement-proof code')
    .first()
    .textContent();
  const apply = dialog.getByRole('button', { name: 'Apply', exact: true });
  const adoption = dialog.getByRole('checkbox', {
    name: 'Adopt changed content and establish its new identity',
    exact: true,
  });
  await expect(apply).toBeDisabled();
  await adoption.check();
  await expect(apply).toBeEnabled();
  await dialog
    .getByRole('combobox', { name: 'Replacement sample', exact: true })
    .selectOption('short');
  await adoption.check();
  await expect(apply).toBeDisabled();
  await expect(dialog.getByRole('status')).toContainText('Replacement is too short');
  await dialog
    .getByRole('combobox', { name: 'Replacement sample', exact: true })
    .selectOption('changed');
  await adoption.check();
  await dialog
    .getByRole('checkbox', { name: 'Combined mix · Mixed · 2 channels', exact: true })
    .check();
  await expect(apply).toBeDisabled();
  await dialog
    .getByRole('checkbox', {
      name: 'Include the named streams together despite overlapping content',
      exact: true,
    })
    .check();
  await expect(apply).toBeEnabled();
  await dialog.getByRole('button', { name: 'Review again', exact: true }).click();
  await expect(dialog.getByRole('status')).toContainText('Review refreshed.');
  await apply.click();
  await expect(dialog).toHaveCount(0);
  await expect(page.locator('.editor-clip')).toHaveCount(2);
  await page.getByRole('button', { name: 'Commentary.mkv actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Relink source', exact: true }).click();
  await expect(dialog.locator('.editor-source-replacement-proof code').first()).not.toHaveText(
    expectedIdentity!,
  );
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true }).click();
  await page.getByRole('button', { name: 'Commentary.mkv actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Relink source', exact: true }).click();
  await expect(dialog.locator('.editor-source-replacement-proof code').first()).toHaveText(
    expectedIdentity!,
  );
  await dialog.getByRole('button', { name: 'Cancel', exact: true }).click();

  await openEditor(page, 'missing-media');
  await expect(page.locator('.editor-clip-missing')).toHaveCount(2);
  await page
    .locator('[data-editable-id="editor.clip.video-missing"] .editor-clip-content')
    .dblclick();
  await page.getByRole('button', { name: 'Relink source', exact: true }).click();
  const missing = page.getByRole('dialog', { name: 'Relink source: Practice.mkv', exact: true });
  await missing.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.locator('.editor-clip-missing')).toHaveCount(0);
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true }).click();
  await expect(page.locator('.editor-clip-missing')).toHaveCount(2);
  await page.getByRole('button', { name: 'Redo (Ctrl+Shift+Z)', exact: true }).click();
  await expect(page.locator('.editor-clip-missing')).toHaveCount(0);
});

test('editor clip colors follow native theme, accent and design-token changes', async ({
  page,
}, info) => {
  await openEditor(page);
  await page.getByRole('combobox', { name: 'Preview scale', exact: true }).selectOption('100');
  expect(
    await page.evaluate(() =>
      CSS.supports('color', 'hsl(from #9bd9d2 max(0, h) min(s, 25) clamp(0, l, 65) / 1)'),
    ),
  ).toBe(true);
  const clip = page.locator('[data-editable-id="editor.clip.audio-1"]');
  const readColors = () =>
    clip.evaluate((element) => {
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d')!;
      const rgb = (color: string) => {
        context.clearRect(0, 0, 1, 1);
        context.fillStyle = color;
        context.fillRect(0, 0, 1, 1);
        return Array.from(context.getImageData(0, 0, 1, 1).data).slice(0, 3);
      };
      const style = getComputedStyle(element);
      const title = getComputedStyle(element.querySelector('.editor-clip-title')!);
      return {
        body: rgb(style.backgroundColor),
        header: rgb(title.backgroundColor),
        label: rgb(title.color),
        icon: rgb(getComputedStyle(element.querySelector('.editor-clip-title > .exo-icon')!).color),
        waveform: rgb(getComputedStyle(element.querySelector('.exo-waveform')!).color),
      };
    });
  // Values independently calculated from the pinned QML tint/composite formula.
  const check = async (expected: Partial<Awaited<ReturnType<typeof readColors>>>) => {
    await expect
      .poll(async () => {
        const actual = await readColors();
        return Math.max(
          ...Object.entries(expected).flatMap(([key, channels]) =>
            channels!.map((channel, index) =>
              Math.abs(actual[key as keyof typeof actual][index] - channel),
            ),
          ),
        );
      })
      .toBeLessThanOrEqual(1);
  };
  await check({
    body: [44, 50, 52],
    header: [53, 63, 64],
    label: [241, 241, 239],
    icon: [156, 156, 154],
    waveform: [156, 156, 154],
  });
  await expect(clip).toHaveCSS('border-top-width', '1px');
  await expect(clip).toHaveCSS('border-radius', '4px');
  await clip.locator('.editor-clip-content').click();
  await check({ body: [44, 50, 52], header: [74, 92, 92] });
  await expect(clip).toHaveCSS('border-top-width', '1px');
  await page
    .getByTestId('desktop-viewport')
    .screenshot({ path: info.outputPath('editor-palette-dark-candidate.png') });

  await page.getByRole('combobox', { name: 'Studio theme', exact: true }).selectOption('light');
  await check({
    body: [226, 232, 233],
    header: [178, 196, 195],
    label: [23, 27, 36],
    icon: [84, 90, 104],
    waveform: [84, 90, 104],
  });
  await page.getByTestId('desktop-viewport').screenshot({
    path: info.outputPath('editor-palette-light-candidate.png'),
  });
  await page.getByRole('combobox', { name: 'Studio accent', exact: true }).selectOption('magenta');
  await check({ body: [236, 229, 234], header: [208, 185, 200] });

  await page
    .locator('.studio-mode')
    .getByRole('button', { name: 'Edit design', exact: true })
    .click();
  await page.locator('.studio-property-group').getByText('Theme tokens', { exact: true }).click();
  const accent = page.getByRole('textbox', {
    name: 'Token accent',
    exact: true,
  });
  await accent.fill('#336699');
  await accent.press('Tab');
  await page.locator('.studio-mode').getByRole('button', { name: 'Preview', exact: true }).click();
  // Current → Lab starts a fresh simulation, so restore the selected-clip state.
  await expect(clip.locator('.editor-clip-content')).toHaveAttribute('aria-pressed', 'false');
  await clip.locator('.editor-clip-content').click();
  await expect(clip.locator('.editor-clip-content')).toHaveAttribute('aria-pressed', 'true');
  await check({ body: [227, 231, 235], header: [182, 192, 203] });

  await page
    .locator('.studio-mode')
    .getByRole('button', { name: 'Edit design', exact: true })
    .click();
  await clip.locator('.editor-clip-title').click();
  await page.locator('.studio-property-group').getByText('Appearance', { exact: true }).click();
  const background = page.getByRole('combobox', {
    name: 'Background Color',
    exact: true,
  });
  await background.fill('#fef0de');
  await background.press('Tab');
  const foreground = page.getByRole('combobox', { name: 'Color', exact: true });
  await foreground.fill('#334455');
  await foreground.press('Tab');
  await page.locator('.studio-mode').getByRole('button', { name: 'Preview', exact: true }).click();
  await check({
    body: [254, 240, 222],
    label: [51, 68, 85],
    waveform: [84, 90, 104],
  });
});
