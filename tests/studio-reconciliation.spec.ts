import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import type { DesignDocument } from '../src/inspector/types';
import { editMode, setView, studioAction } from './studio-toolbar';

async function panel(page: Page, name: string, visible: boolean) {
  const trigger = page.getByRole('button', { name: 'View settings', exact: true });
  await trigger.click();
  const control = page
    .getByRole('group', { name: 'Editing panels', exact: true })
    .getByRole('button', { name, exact: true });
  if ((await control.getAttribute('aria-pressed')) !== String(visible)) await control.click();
  await trigger.click();
}

async function property(page: Page, name: string, value: string) {
  const field = page.getByRole('textbox', { name, exact: true });
  await field.fill(value);
  await field.press('Tab');
}

async function exportDocument(page: Page): Promise<DesignDocument> {
  const pending = page.waitForEvent('download');
  await studioAction(page, 'Export JSON');
  const path = await (await pending).path();
  if (!path) throw new Error('The authored document download is unavailable.');
  return JSON.parse(await readFile(path, 'utf8')) as DesignDocument;
}

test('panels collapse independently without losing selection or authored values', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('studio/');
  await editMode(page);
  await page.getByRole('treeitem', { name: /RecordButton/ }).click();
  await property(page, 'Layer text', 'Start capture');
  await panel(page, 'Layers', false);
  await expect(page.getByRole('complementary', { name: 'Layers', exact: true })).toHaveCount(0);
  await expect(page.getByRole('textbox', { name: 'Layer text', exact: true })).toHaveValue(
    'Start capture',
  );
  await panel(page, 'Inspector', false);
  await expect(
    page.getByRole('complementary', { name: 'Design inspector', exact: true }),
  ).toHaveCount(0);
  expect((await page.locator('.studio-canvas').boundingBox())!.width).toBeGreaterThan(1400);
  await panel(page, 'Inspector', true);
  await expect(page.getByRole('textbox', { name: 'Layer text', exact: true })).toHaveValue(
    'Start capture',
  );
  await panel(page, 'Layers', true);
  await expect(page.getByRole('treeitem', { name: /RecordButton/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await editMode(page, false);
  await editMode(page, true);
  await expect(page.getByRole('textbox', { name: 'Layer text', exact: true })).toHaveValue(
    'Start capture',
  );
});

test('a constrained editor shows one useful panel at a time and keeps review navigation reachable', async ({
  page,
}) => {
  await page.setViewportSize({ width: 980, height: 800 });
  await page.goto('studio/');
  await editMode(page);
  expect((await page.locator('.studio-canvas').boundingBox())!.width).toBeGreaterThan(900);
  await panel(page, 'Layers', true);
  await page.getByRole('treeitem', { name: /RecordButton/ }).click();
  await expect(page.getByRole('complementary', { name: 'Layers', exact: true })).toHaveCount(0);
  await expect(
    page.getByRole('complementary', { name: 'Design inspector', exact: true }),
  ).toBeVisible();
  expect((await page.locator('.studio-canvas').boundingBox())!.width).toBeGreaterThan(650);
  await page.getByRole('button', { name: 'Hide inspector', exact: true }).click();
  expect((await page.locator('.studio-canvas').boundingBox())!.width).toBeGreaterThan(900);
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(page.getByRole('button', { name: 'Export options', exact: true })).toBeInViewport();
  await expect(page.getByLabel('Product surface', { exact: true })).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(390);
  await page.getByRole('button', { name: 'Current', exact: true }).click();
  await expect
    .poll(async () => {
      const application = (await page.getByTestId('desktop-viewport').boundingBox())!;
      const footprint = (await page.locator('.viewport-footprint').boundingBox())!;
      return Math.max(
        Math.abs(application.width - footprint.width),
        Math.abs(application.height - footprint.height),
      );
    })
    .toBeLessThan(1);
  await expect(page.locator('[data-editable-id="recorder.record-button"] button')).toBeInViewport({
    // Fractional fit scaling can round a fully visible IntersectionObserver ratio below 1.
    ratio: 0.999,
  });
});

for (const scale of ['50', '100']) {
  test(`move and resize at ${scale}% cancel cleanly, then undo and redo without drift`, async ({
    page,
  }, testInfo) => {
    await page.goto('studio/');
    await setView(page, 'Preview scale', scale);
    await editMode(page);
    await page.getByRole('treeitem', { name: /RecordButton/ }).click();
    await property(page, 'Width', '160');
    const frame = page.locator('[data-editable-id="recorder.record-button"]');
    const control = frame.getByRole('button');
    const handle = page.getByRole('button', { name: 'Resize e', exact: true });
    await handle.scrollIntoViewIfNeeded();
    let rect = await handle.boundingBox();
    expect(rect).not.toBeNull();
    await page.mouse.move(rect!.x + rect!.width / 2, rect!.y + rect!.height / 2);
    await page.mouse.down();
    await page.mouse.move(rect!.x + rect!.width / 2 + 32, rect!.y + rect!.height / 2, { steps: 4 });
    await page.keyboard.press('Escape');
    await page.mouse.up();
    await expect(control).toHaveCSS('width', '160px');
    await expect(page.getByRole('treeitem', { name: /RecordButton/ })).toHaveAttribute(
      'aria-selected',
      'true',
    );
    rect = await handle.boundingBox();
    await page.mouse.move(rect!.x + rect!.width / 2, rect!.y + rect!.height / 2);
    await page.mouse.down();
    await page.keyboard.down('Alt');
    await page.mouse.move(rect!.x + rect!.width / 2 + 24, rect!.y + rect!.height / 2, { steps: 4 });
    await page.mouse.up();
    await page.keyboard.up('Alt');
    const width = 160 + 24 / (Number(scale) / 100);
    await expect(control).toHaveCSS('width', `${width}px`);
    await page.getByRole('button', { name: '↶ Undo', exact: true }).click();
    await expect(control).toHaveCSS('width', '160px');
    await page.getByRole('button', { name: '↷ Redo', exact: true }).click();
    await expect(control).toHaveCSS('width', `${width}px`);
    const move = page.locator('.studio-selection-label');
    await move.scrollIntoViewIfNeeded();
    rect = await move.boundingBox();
    const originalMargin = await frame.evaluate(
      (element) => (element as HTMLElement).style.marginLeft,
    );
    await page.mouse.move(rect!.x + rect!.width / 2, rect!.y + rect!.height / 2);
    await page.mouse.down();
    await page.mouse.move(rect!.x + rect!.width / 2 + 24, rect!.y + rect!.height / 2 + 8, {
      steps: 4,
    });
    await page.keyboard.press('Escape');
    await page.mouse.up();
    expect(await frame.evaluate((element) => (element as HTMLElement).style.marginLeft)).toBe(
      originalMargin,
    );

    // Commit a real layer move at each zoom, then compare the complete document
    // and its rendered geometry through one undo/redo cycle.
    await move.scrollIntoViewIfNeeded();
    const beforeMove = await exportDocument(page);
    const beforeBox = (await frame.boundingBox())!;
    const margins = await frame.evaluate((element) => {
      const style = getComputedStyle(element);
      return {
        left: Number.parseFloat(style.marginLeft) || 0,
        top: Number.parseFloat(style.marginTop) || 0,
      };
    });
    const boxError = async (expected: typeof beforeBox) => {
      const actual = (await frame.boundingBox())!;
      return Math.max(
        Math.abs(actual.x - expected.x),
        Math.abs(actual.y - expected.y),
        Math.abs(actual.width - expected.width),
        Math.abs(actual.height - expected.height),
      );
    };
    rect = (await move.boundingBox())!;
    await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
    await page.keyboard.down('Alt');
    await page.mouse.down();
    await page.mouse.move(rect.x + rect.width / 2 + 24, rect.y + rect.height / 2 + 16, {
      steps: 4,
    });
    await page.mouse.up();
    await page.keyboard.up('Alt');
    const moved = structuredClone(beforeMove);
    const override = moved.overrides['recorder.record-button'];
    const left = Math.round(margins.left + 24 / (Number(scale) / 100));
    const top = Math.round(margins.top + 16 / (Number(scale) / 100));
    override.style = { ...override.style, marginLeft: left, marginTop: top };
    await expect(frame).toHaveCSS('margin-left', `${left}px`);
    await expect(frame).toHaveCSS('margin-top', `${top}px`);
    const movedBox = (await frame.boundingBox())!;
    expect(Math.hypot(movedBox.x - beforeBox.x, movedBox.y - beforeBox.y)).toBeGreaterThan(1);
    expect(await exportDocument(page)).toEqual(moved);
    await page.getByRole('button', { name: '↶ Undo', exact: true }).click();
    expect(await exportDocument(page)).toEqual(beforeMove);
    await expect.poll(() => boxError(beforeBox)).toBeLessThan(1);
    await page.getByRole('button', { name: '↷ Redo', exact: true }).click();
    expect(await exportDocument(page)).toEqual(moved);
    await expect.poll(() => boxError(movedBox)).toBeLessThan(1);
    await page.screenshot({ path: testInfo.outputPath(`review-lab-gesture-${scale}.png`) });
  });
}

test('selection geometry follows fit layout, panel collapse and subsequent zoom changes', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto('studio/');
  await editMode(page);
  await page.getByRole('treeitem', { name: /RecordButton/ }).click();
  const mismatch = async () => {
    const layer = (await page
      .locator('[data-editable-id="recorder.record-button"]')
      .boundingBox())!;
    const outline = (await page.locator('.studio-selection-box').boundingBox())!;
    return Math.max(
      Math.abs(layer.x - outline.x),
      Math.abs(layer.y - outline.y),
      Math.abs(layer.width - outline.width),
      Math.abs(layer.height - outline.height),
    );
  };
  await page.setViewportSize({ width: 980, height: 800 });
  await expect.poll(mismatch).toBeLessThan(2);
  await page.getByRole('button', { name: 'Hide inspector', exact: true }).click();
  await expect.poll(mismatch).toBeLessThan(2);
  await setView(page, 'Preview scale', '50');
  await expect.poll(mismatch).toBeLessThan(2);
  const resizeWindow = page.getByRole('button', { name: 'Resize application window', exact: true });
  await resizeWindow.focus();
  await page.keyboard.press('ArrowRight');
  await expect(page.getByTestId('desktop-viewport')).toHaveCSS('width', '1281px');
  await expect.poll(mismatch).toBeLessThan(2);
});

test('invalid import stays recoverable inside its focused dialog and Escape restores the export control', async ({
  page,
}) => {
  await page.goto('studio/');
  await editMode(page);
  await page.getByRole('treeitem', { name: /RecordButton/ }).click();
  await property(page, 'Layer text', 'Preserve this label');
  const exportControl = page.getByRole('button', { name: 'Export options', exact: true });
  await exportControl.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('button', { name: 'Share', exact: true })).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('button', { name: 'Import', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(exportControl).toBeFocused();
  await studioAction(page, 'Import');
  const dialog = page.getByRole('group', { name: 'Import design', exact: true });
  const input = dialog.getByLabel('Experiment JSON');
  await expect(input).toBeFocused();
  await input.fill('{"version":999}');
  await dialog.getByRole('button', { name: 'Apply import', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status' })).toContainText('Import failed');
  await expect(input).toHaveValue('{"version":999}');
  await expect(page.locator('[data-editable-id="recorder.record-button"] button')).toHaveText(
    'Preserve this label',
  );
  await page.keyboard.press('Escape');
  await expect(dialog).toHaveCount(0);
  await expect(exportControl).toBeFocused();
  await expect(page.getByRole('status', { name: 'Studio status' })).toHaveCount(0);
});

test('application-window drag commits one history entry, holds autosave and cancels with Escape', async ({
  page,
}) => {
  await page.goto('studio/');
  await setView(page, 'Preview scale', '50');
  await editMode(page);
  const savedSize = () =>
    page.evaluate(
      async () =>
        new Promise<number | undefined>((resolve, reject) => {
          const request = indexedDB.open('keyval-store');
          request.onerror = () => reject(request.error);
          request.onsuccess = () => {
            const database = request.result;
            const transaction = database.transaction('keyval');
            const read = transaction
              .objectStore('keyval')
              .get('exosnap-design:v1:draft:windows-application--live');
            read.onsuccess = () =>
              resolve(read.result ? JSON.parse(read.result).globals.width : undefined);
            read.onerror = () => reject(read.error);
            transaction.oncomplete = () => database.close();
          };
        }),
    );
  await expect.poll(savedSize).toBe(1280);
  const window = page.getByTestId('desktop-viewport');
  const resize = page.getByRole('button', { name: 'Resize application window', exact: true });
  let box = (await resize.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 32, box.y + box.height / 2 + 24, { steps: 4 });
  await expect(window).toHaveCSS('width', '1344px');
  await page.waitForTimeout(600);
  expect(await savedSize()).toBe(1280);
  await page.mouse.up();
  await expect.poll(savedSize).toBe(1344);
  await page.getByRole('button', { name: '↶ Undo', exact: true }).click();
  await expect(window).toHaveCSS('width', '1280px');
  await expect(window).toHaveCSS('height', '800px');
  await page.getByRole('button', { name: '↷ Redo', exact: true }).click();
  await expect(window).toHaveCSS('width', '1344px');
  box = (await resize.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + 24, box.y + box.height / 2 + 8, { steps: 4 });
  await page.keyboard.press('Escape');
  await page.mouse.up();
  await expect(window).toHaveCSS('width', '1344px');
  await expect(window).toHaveCSS('height', '848px');
});
