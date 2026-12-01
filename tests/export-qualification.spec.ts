import { expect, test, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import { createDocument } from '../src/inspector/format';
import { editMode, setView, studioAction } from './studio-toolbar';

async function downloadPNG(page: Page, action: string) {
  const pending = page.waitForEvent('download');
  await studioAction(page, action);
  const file = await (await pending).path();
  if (!file) throw new Error('PNG download did not produce a file.');
  return readFile(file);
}

async function samples(page: Page, png: Buffer, points: [number, number][]) {
  return page.evaluate(
    async ({ base64, points }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      return points.map(([x, y]) => [...context.getImageData(x, y, 1, 1).data]);
    },
    { base64: png.toString('base64'), points },
  );
}

test('selected PNG retains the full content-box border and removes the selected frame placement at any zoom', async ({
  page,
}, testInfo) => {
  await page.goto('studio/');
  const document = createDocument('design-lab-compositions--workshop', {
    locale: 'en',
    width: 1000,
    height: 720,
  });
  document.overrides['lab.title'] = {
    text: 'Portable heading',
    style: {
      width: 200,
      height: 80,
      padding: 20,
      boxSizing: 'content-box',
      border: '8px solid #cc2233',
      backgroundColor: '#12ab34',
      position: 'relative',
      left: 48,
      top: 36,
      fontSize: 16,
    },
  };
  await studioAction(page, 'Import');
  await page.getByLabel('Experiment JSON').fill(JSON.stringify(document));
  await page.getByRole('button', { name: 'Apply import', exact: true }).click();
  await editMode(page);
  await page.getByRole('treeitem', { name: /Editable heading/ }).click();
  const selected = page.locator('[data-editable-id="lab.title"]');
  await expect(selected).toHaveCSS('box-sizing', 'content-box');
  await expect(selected).toHaveCSS('left', '48px');
  const before = await selected.evaluate((element) => ({
    width: (element as HTMLElement).offsetWidth,
    height: (element as HTMLElement).offsetHeight,
  }));
  expect(before).toEqual({ width: 256, height: 136 });
  for (const zoom of ['50', '100']) {
    await setView(page, 'Preview scale', zoom);
    const png = await downloadPNG(page, 'Component PNG');
    await testInfo.attach(`component-${zoom}.png`, { body: png, contentType: 'image/png' });
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([256, 136]);
    expect(
      await samples(page, png, [
        [4, 60],
        [252, 60],
        [120, 4],
        [120, 132],
        [120, 80],
      ]),
    ).toEqual([
      [204, 34, 51, 255],
      [204, 34, 51, 255],
      [204, 34, 51, 255],
      [204, 34, 51, 255],
      [18, 171, 52, 255],
    ]);
  }
  await expect(selected).toHaveCSS('left', '48px');
  await expect(selected).toHaveCSS('box-sizing', 'content-box');
});

test('scrolled application PNG retains the actual shared slider track and thumb without adding overflow chrome', async ({
  page,
}, testInfo) => {
  await page.goto('studio/');
  await setView(page, 'Studio locale', 'en');
  await setView(page, 'Preview scale', '50');
  await page.getByLabel('Product surface').selectOption('settings');
  const slider = page.getByRole('slider', { name: 'Overlay opacity', exact: true });
  await slider.scrollIntoViewIfNeeded();
  await page.mouse.move(1, 1);
  const measured = await slider.evaluate((element) => {
    const root = element.closest<HTMLElement>('[data-testid="desktop-viewport"]')!;
    const scroll = element.closest<HTMLElement>('.settings-page')!;
    const origin = root.getBoundingClientRect();
    const bounds = element.getBoundingClientRect();
    const scale = origin.width / root.offsetWidth;
    const style = getComputedStyle(element);
    return {
      x: (bounds.x - origin.x) / scale,
      y: (bounds.y - origin.y) / scale,
      width: (element as HTMLElement).offsetWidth,
      height: (element as HTMLElement).offsetHeight,
      scrollTop: scroll.scrollTop,
      fill: style.getPropertyValue('--exo-slider-fill').trim(),
      viewportWidth: root.offsetWidth,
      viewportHeight: root.offsetHeight,
    };
  });
  expect(measured.scrollTop).toBeGreaterThan(0);
  expect(measured.fill).toBe('#9BD9D2');
  const png = await downloadPNG(page, 'Export PNG');
  await testInfo.attach('settings-scrolled.png', { body: png, contentType: 'image/png' });
  const points: [number, number][] = [
    [Math.round(measured.x + measured.width / 2), Math.round(measured.y + measured.height / 2)],
    [Math.round(measured.x + measured.width - 14), Math.round(measured.y + measured.height / 2)],
    [Math.round(measured.viewportWidth / 2), measured.viewportHeight - 4],
  ];
  const pixels = await samples(page, png, points);
  expect(pixels[0]).toEqual([155, 217, 210, 255]);
  expect(pixels[1]).toEqual([241, 241, 239, 255]);
  // The content viewport has no horizontal overflow; capture must not manufacture a scrollbar.
  expect(pixels[2]).toEqual([14, 14, 16, 255]);
  expect(await page.locator('.settings-page').evaluate((element) => element.scrollTop)).toBe(
    measured.scrollTop,
  );
});
