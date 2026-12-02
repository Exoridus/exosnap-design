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

test('PNG keeps one rendered snapshot when a resource is delayed and the live view changes', async ({
  page,
}, testInfo) => {
  test.setTimeout(60_000);
  await page.goto('studio/');
  await setView(page, 'Studio locale', 'en');
  await setView(page, 'Studio theme', 'dark');
  const resource = new URL('capture-snapshot-delay.svg', page.url()).href;
  let resourceRequested!: () => void;
  const waitingForResource = new Promise<void>((resolve) => (resourceRequested = resolve));
  let releaseResource!: () => void;
  const resourceReady = new Promise<void>((resolve) => (releaseResource = resolve));
  await page.route(resource, async (route) => {
    if (route.request().resourceType() === 'fetch') {
      resourceRequested();
      await resourceReady;
    }
    await route.fulfill({
      contentType: 'image/svg+xml',
      headers: { 'cache-control': 'no-store' },
      body: '<svg xmlns="http://www.w3.org/2000/svg" width="1" height="1"/>',
    });
  });
  await page.getByTestId('desktop-viewport').evaluate(async (root, resource) => {
    const probe = document.createElement('div');
    probe.id = 'capture-snapshot-probe';
    probe.style.cssText =
      'position:absolute;left:32px;top:72px;width:520px;height:72px;background:#fff;z-index:9999';
    const blocker = document.createElement('div');
    blocker.style.cssText = `width:1px;height:1px;background-image:url("${resource}")`;
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 48;
    canvas.style.cssText = 'position:absolute;left:8px;top:8px;width:48px;height:48px';
    const context = canvas.getContext('2d')!;
    context.fillStyle = '#ee4411';
    context.fillRect(0, 0, 48, 48);
    const image = document.createElement('img');
    image.style.cssText = 'position:absolute;left:64px;top:8px;width:48px;height:48px';
    image.src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" fill="#ee4411"/></svg>')}`;
    const scroll = document.createElement('div');
    scroll.style.cssText =
      'position:absolute;left:120px;top:8px;width:48px;height:48px;overflow:auto';
    for (const color of ['#1144ee', '#ee4411']) {
      const row = document.createElement('div');
      row.style.cssText = `width:48px;height:48px;background:${color}`;
      scroll.append(row);
    }
    const pseudo = document.createElement('div');
    pseudo.id = 'capture-snapshot-pseudo';
    pseudo.style.cssText = 'position:absolute;left:176px;top:8px;width:48px;height:48px';
    const rules = document.createElement('style');
    rules.id = 'capture-snapshot-rules';
    rules.textContent =
      '#capture-snapshot-pseudo::before{content:"";display:block;width:48px;height:48px;background:#ee4411}';
    const input = document.createElement('input');
    input.value = 'MMMM';
    input.style.cssText =
      'position:absolute;left:232px;top:8px;width:120px;height:48px;border:0;margin:0;padding:0;background:#fff;color:#ee4411;font:24px monospace';
    const text = document.createElement('span');
    text.textContent = 'MMMM';
    text.style.cssText =
      'position:absolute;left:360px;top:8px;width:148px;height:48px;color:#ee4411;font:24px monospace';
    probe.append(blocker, canvas, image, scroll, pseudo, input, text);
    root.append(probe);
    document.head.append(rules);
    scroll.scrollTop = 48;
    await image.decode();
  }, resource);

  const pendingPNG = downloadPNG(page, 'Export PNG');
  try {
    await waitingForResource;
    await page.locator('#capture-snapshot-probe').evaluate(async (probe) => {
      const canvas = probe.querySelector('canvas')!;
      const context = canvas.getContext('2d')!;
      context.fillStyle = '#1144ee';
      context.fillRect(0, 0, 48, 48);
      const image = probe.querySelector('img')!;
      image.src = `data:image/svg+xml,${encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" width="48" height="48"><rect width="48" height="48" fill="#1144ee"/></svg>')}`;
      (probe.children[3] as HTMLElement).scrollTop = 0;
      probe.querySelector('input')!.value = '';
      probe.querySelector('span')!.textContent = '';
      document.getElementById('capture-snapshot-rules')!.textContent =
        '#capture-snapshot-pseudo::before{content:"";display:block;width:48px;height:48px;background:#1144ee}';
      await image.decode();
    });
    // Dispatch application changes programmatically so the capture contract is tested
    // independently of the workspace's busy/inert interaction boundary.
    await page.getByLabel('Product surface').evaluate((element) => {
      (element as HTMLSelectElement).value = 'settings';
      element.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await page.getByRole('button', { name: 'View settings', exact: true }).evaluate((element) => {
      (element as HTMLButtonElement).click();
    });
    await page.getByLabel('Studio theme', { exact: true }).evaluate((element) => {
      (element as HTMLSelectElement).value = 'light';
      element.dispatchEvent(new Event('change', { bubbles: true }));
    });
    await expect(page.getByLabel('Product surface')).toHaveValue('settings');
    await expect(page.getByLabel('Studio theme', { exact: true })).toHaveValue('light');
    await expect(page.locator('.settings-page')).toBeVisible();
  } finally {
    releaseResource();
  }
  const png = await pendingPNG;
  await testInfo.attach('immutable-snapshot.png', { body: png, contentType: 'image/png' });
  expect(
    await samples(page, png, [
      [64, 104],
      [120, 104],
      [176, 104],
      [232, 104],
    ]),
  ).toEqual(Array.from({ length: 4 }, () => [238, 68, 17, 255]));
  const textInk = await page.evaluate(async (base64) => {
    const image = new Image();
    image.src = `data:image/png;base64,${base64}`;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = image.width;
    canvas.height = image.height;
    const context = canvas.getContext('2d')!;
    context.drawImage(image, 0, 0);
    return [264, 392].map((left) => {
      const data = context.getImageData(left, 80, 120, 48).data;
      let ink = 0;
      for (let index = 0; index < data.length; index += 4)
        if (data[index] > 200 && data[index + 1] < 100 && data[index + 2] < 50) ink++;
      return ink;
    });
  }, png.toString('base64'));
  expect(textInk[0]).toBeGreaterThan(100);
  expect(textInk[1]).toBeGreaterThan(100);
});

test('application PNG includes the visible owned product Menu portal at logical coordinates', async ({
  page,
}, testInfo) => {
  await page.goto('studio/');
  await setView(page, 'Studio locale', 'en');
  await page.getByLabel('Product surface').selectOption('settings');
  for (const zoom of ['50', '100']) {
    await setView(page, 'Preview scale', zoom);
    await page.getByRole('button', { name: 'Preset actions', exact: true }).click();
    const menu = page.getByRole('menu', { name: 'Preset actions', exact: true });
    await expect(menu).toBeVisible();
    const bounds = await menu.evaluate((element) => {
      const root = document.querySelector<HTMLElement>('[data-testid="desktop-viewport"]')!;
      const viewport = root.getBoundingClientRect();
      const bounds = element.getBoundingClientRect();
      const scale = viewport.width / root.offsetWidth;
      (element as HTMLElement).style.backgroundColor = '#6a22cc';
      return {
        portaled: !root.contains(element),
        left: (bounds.left - viewport.left) / scale,
        top: (bounds.top - viewport.top) / scale,
        width: bounds.width / scale,
        height: bounds.height / scale,
      };
    });
    expect(bounds.portaled).toBe(true);
    const png = await downloadPNG(page, 'Export PNG');
    await testInfo.attach(`owned-menu-${zoom}.png`, { body: png, contentType: 'image/png' });
    await expect(menu).toBeVisible();
    expect(
      await samples(page, png, [
        [Math.round(bounds.left + 3), Math.round(bounds.top + bounds.height / 2)],
        [Math.round(bounds.left + bounds.width - 3), Math.round(bounds.top + bounds.height / 2)],
      ]),
    ).toEqual([
      [106, 34, 204, 255],
      [106, 34, 204, 255],
    ]);
    await menu.press('Escape');
    await expect(menu).toHaveCount(0);
  }
});
