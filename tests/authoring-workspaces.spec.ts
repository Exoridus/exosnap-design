import { test, expect, type Page } from '@playwright/test';
import { editMode, setView, studioAction } from './studio-toolbar';
import { readFile } from 'node:fs/promises';
import type { DesignDocument } from '../src/inspector/types';

const studio = 'studio/';
const modes = (page: Page) => page.getByRole('group', { name: 'Design workspace', exact: true });
async function download(page: Page, action: string) {
  const pending = page.waitForEvent('download');
  await studioAction(page, action);
  const path = await (await pending).path();
  if (!path) throw new Error('The exported file is unavailable.');
  return readFile(path);
}
async function exportDocument(page: Page): Promise<DesignDocument> {
  return JSON.parse((await download(page, 'Export JSON')).toString('utf8'));
}

test('PNG preserves a real library mask silhouette and reports an HTML resource fallback before retrying', async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.goto(studio);
  await setView(page, 'Studio locale', 'en');
  const glyph = page.getByLabel('System audio', { exact: true }).locator('.exo-icon');
  const mask = await glyph.evaluate((element) => {
    (element as HTMLElement).style.backgroundColor = '#ff00aa';
    const root = element.closest<HTMLElement>('[data-testid="desktop-viewport"]')!;
    const bounds = root.getBoundingClientRect(),
      icon = element.getBoundingClientRect();
    const scale = bounds.width / root.offsetWidth;
    return {
      x: Math.round((icon.x - bounds.x) / scale),
      y: Math.round((icon.y - bounds.y) / scale),
      width: (element as HTMLElement).offsetWidth,
      height: (element as HTMLElement).offsetHeight,
      image: getComputedStyle(element).maskImage,
    };
  });
  expect(mask.image).toContain('/assets/icons/exoglyph/');
  await page.getByRole('button', { name: 'Start with a countdown', exact: true }).click();
  const menu = page.getByRole('menu', { name: 'Countdown', exact: true });
  await expect(menu).toBeVisible();
  const menuSample = await menu.evaluate((element) => {
    const root = element.closest<HTMLElement>('[data-testid="desktop-viewport"]')!;
    const bounds = root.getBoundingClientRect(),
      box = element.getBoundingClientRect();
    const scale = bounds.width / root.offsetWidth;
    return {
      x: Math.round((box.x - bounds.x) / scale + 2),
      y: Math.round((box.y - bounds.y) / scale + 12),
    };
  });
  const png = await download(page, 'Export PNG');
  await expect(menu).toBeVisible();
  const pixels = await page.evaluate(
    async ({ base64, mask, menuSample }) => {
      const image = new Image();
      await new Promise<void>((resolve, reject) => {
        image.onload = () => resolve();
        image.onerror = reject;
        image.src = `data:image/png;base64,${base64}`;
      });
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      const data = context.getImageData(mask.x, mask.y, mask.width, mask.height).data;
      let ink = 0;
      for (let offset = 0; offset < data.length; offset += 4)
        if (data[offset] > 180 && data[offset + 1] < 50 && data[offset + 2] > 100) ink++;
      return {
        ink,
        area: mask.width * mask.height,
        corner: [...data.slice(0, 4)],
        menu: [...context.getImageData(menuSample.x, menuSample.y, 1, 1).data],
      };
    },
    { base64: png.toString('base64'), mask, menuSample },
  );
  expect(pixels.ink).toBeGreaterThan(8);
  expect(pixels.ink).toBeLessThan(pixels.area * 0.8);
  expect(pixels.corner.slice(0, 3)).not.toEqual([255, 0, 170]);
  expect(pixels.menu).toEqual([28, 28, 31, 255]);

  const resource = new URL('capture-resource-probe.svg', page.url()).href;
  let resourceAvailable = false;
  await page.route(resource, (route) =>
    route.fulfill(
      resourceAvailable
        ? {
            contentType: 'image/svg+xml',
            body: '<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16"><circle cx="8" cy="8" r="4"/></svg>',
          }
        : { contentType: 'text/html', body: '<!doctype html><title>Application fallback</title>' },
    ),
  );
  await page.getByTestId('desktop-viewport').evaluate((element, resource) => {
    const probe = document.createElement('span');
    probe.style.cssText = `position:absolute;left:12px;top:12px;width:16px;height:16px;background:#abc123;mask-image:url("${resource}");`;
    element.append(probe);
  }, resource);
  await studioAction(page, 'Export PNG');
  await expect(page.getByRole('status', { name: 'Studio status' })).toContainText(
    'A PNG capture resource returned an HTML page instead of an image or font.',
  );
  resourceAvailable = true;
  const retried = await download(page, 'Export PNG');
  expect(retried.subarray(1, 4).toString()).toBe('PNG');
});

test('Current stays clean while Lab autosaves and independent Targets restore their scene, globals and mappings', async ({
  page,
}, testInfo) => {
  await page.goto(studio);
  await setView(page, 'Studio locale', 'en');
  await page.getByRole('button', { name: 'Open in Lab', exact: true }).click();
  await page.getByLabel('Product surface').selectOption('edit');
  await page.getByLabel('Product scenario').selectOption('edit-media');
  await setView(page, 'Studio theme', 'light');
  await setView(page, 'Window width', '1000', 'fill');
  await setView(page, 'Window height', '720', 'fill');
  await page.getByRole('treeitem', { name: 'Timeline toolbar', exact: false }).click();
  await page.getByRole('textbox', { name: 'Gap', exact: true }).fill('24');
  await page.getByRole('textbox', { name: 'Gap', exact: true }).press('Tab');
  await page.getByLabel('Experiment name').fill('Editor target');
  await page.getByLabel('Experiment name').press('Tab');
  await page.getByRole('button', { name: 'Save as Target', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status' })).toContainText('Target saved');
  const saved = await exportDocument(page);
  expect(saved.baseline).toBe('cee33654a26bb10e3ad020e62f75e2c4756d337b');
  expect(saved.scene).toEqual({ surface: 'edit', scenario: 'edit-media' });
  expect(saved.globals).toMatchObject({ theme: 'light', locale: 'en', width: 1000, height: 720 });
  expect(saved.sources?.['editor.toolbar'].source).toContain('EditPage.qml');
  await page.screenshot({ path: testInfo.outputPath('review-lab-inspector.png') });
  await page.getByRole('textbox', { name: 'Gap', exact: true }).fill('40');
  await page.getByRole('textbox', { name: 'Gap', exact: true }).press('Tab');
  await expect(page.locator('.studio-draft-status')).toHaveText('Draft autosaved');
  await modes(page).getByRole('button', { name: 'Current', exact: true }).click();
  await expect(page.getByLabel('Product surface')).toHaveValue('record');
  await expect(page.getByLabel('Studio theme')).toHaveValue('dark');
  await expect(page.getByTestId('desktop-viewport')).toHaveCSS('width', '1280px');
  const button = page.locator('[data-editable-id="recorder.record-button"] button');
  await button.click();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
  await page.reload();
  await expect(page.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'current');
  await expect(page.locator('[data-editable-id="editor.toolbar"]')).toHaveCount(0);
  await modes(page).getByRole('button', { name: 'Targets', exact: true }).click();
  await page.getByLabel('Open saved target').selectOption({ label: 'Editor target · edit' });
  await expect(page.locator('[data-editable-id="editor.toolbar"]')).toHaveCSS('gap', '24px');
  await expect(page.getByLabel('Product surface')).toHaveValue('edit');
  await expect(page.getByLabel('Product scenario')).toHaveValue('edit-media');
  await expect(page.getByLabel('Studio theme')).toHaveValue('light');
  expect((await exportDocument(page)).overrides).toEqual(saved.overrides);
  await page.screenshot({ path: testInfo.outputPath('review-target.png') });
  await page.getByRole('button', { name: 'Open target in Lab', exact: true }).click();
  await page.getByRole('button', { name: 'Duplicate draft', exact: true }).click();
  await expect(page.getByLabel('Experiment name')).toHaveValue('Editor target copy');
  await page.getByRole('button', { name: 'Discard draft', exact: true }).click();
  await expect(page.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'current');
  await modes(page).getByRole('button', { name: 'Targets', exact: true }).click();
  await page.getByLabel('Open saved target').selectOption({ label: 'Editor target · edit' });
  await expect(page.locator('[data-editable-id="editor.toolbar"]')).toHaveCSS('gap', '24px');
});

test('PNG exports actual application and selected component at logical size without authoring chrome, and clipboard failure downloads', async ({
  page,
}) => {
  test.setTimeout(90_000);
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', {
      configurable: true,
      value: {
        write: async () => {
          throw new Error('Test clipboard unavailable');
        },
      },
    });
  });
  await page.goto(studio);
  await setView(page, 'Studio locale', 'en');
  await setView(page, 'Studio theme', 'light');
  await setView(page, 'Window width', '1000', 'fill');
  await setView(page, 'Window height', '720', 'fill');
  await setView(page, 'Preview scale', '50');
  await page.getByRole('button', { name: 'Open in Lab', exact: true }).click();
  await page.getByRole('treeitem', { name: /RecordButton/ }).click();
  await page.getByLabel('Layer text', { exact: true }).fill('Rendered PNG');
  await page.getByLabel('Layer text', { exact: true }).press('Tab');
  await page.getByText('Paste CSS declarations', { exact: true }).click();
  await page
    .getByLabel('CSS declarations', { exact: true })
    .fill(
      'width: 260px; height: 64px; background-color: #12ab34; color: #ffffff; white-space: nowrap;',
    );
  await page.getByRole('button', { name: 'Apply CSS', exact: true }).click();
  const selected = page.locator('[data-editable-id="recorder.record-button"]');
  await expect(selected.locator('button')).toHaveCSS('background-color', 'rgb(18, 171, 52)');
  const size = await selected.evaluate((element) => ({
    width: (element as HTMLElement).offsetWidth,
    height: (element as HTMLElement).offsetHeight,
  }));
  await page.getByTestId('desktop-viewport').evaluate((element) => {
    const handle = document.createElement('div');
    handle.setAttribute('data-capture-exclude', '');
    handle.style.cssText =
      'position:absolute;inset:0 auto auto 0;width:60px;height:60px;background:#ff00ff;z-index:9999';
    element.append(handle);
  });
  const image = await download(page, 'Export PNG');
  expect(image.subarray(1, 4).toString()).toBe('PNG');
  expect([image.readUInt32BE(16), image.readUInt32BE(20)]).toEqual([1000, 720]);
  const selectedImage = await download(page, 'Component PNG');
  expect([selectedImage.readUInt32BE(16), selectedImage.readUInt32BE(20)]).toEqual([
    size.width,
    size.height,
  ]);
  for (const png of [image, selectedImage]) {
    const pixels = await page.evaluate(async (base64) => {
      const img = new Image();
      await new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = reject;
        img.src = `data:image/png;base64,${base64}`;
      });
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(img, 0, 0);
      const data = context.getImageData(0, 0, img.width, img.height).data;
      let authoredGreen = 0,
        excludedMagenta = 0,
        white = 0;
      for (let offset = 0; offset < data.length; offset += 4) {
        if (data[offset] === 18 && data[offset + 1] === 171 && data[offset + 2] === 52)
          authoredGreen++;
        if (data[offset] === 255 && data[offset + 1] === 0 && data[offset + 2] === 255)
          excludedMagenta++;
        if (
          data[offset] > 245 &&
          data[offset + 1] > 245 &&
          data[offset + 2] > 245 &&
          data[offset + 3] > 0
        )
          white++;
      }
      return { authoredGreen, excludedMagenta, white };
    }, png.toString('base64'));
    expect(pixels.authoredGreen).toBeGreaterThan(5000);
    expect(pixels.excludedMagenta).toBe(0);
    expect(pixels.white).toBeGreaterThan(20);
  }
  const fallback = await download(page, 'Copy PNG');
  expect([fallback.readUInt32BE(16), fallback.readUInt32BE(20)]).toEqual([1000, 720]);
  await expect(page.getByRole('status', { name: 'Studio status' })).toContainText(
    'Clipboard unavailable. PNG downloaded',
  );
  const tsx = (await download(page, 'Export TSX')).toString('utf8');
  expect(tsx).toContain("import { ScenarioComposition } from '../workflows/ScenarioComposition'");
  expect(tsx).toContain('Rendered PNG');
  expect(tsx).toContain('whiteSpace');
});

test('added components move between declared containers with undo and nested duplicate identities', async ({
  page,
}) => {
  await page.goto(studio);
  await page.getByRole('button', { name: 'Open in Lab', exact: true }).click();
  await page.getByRole('treeitem', { name: /RecordActions/ }).click();
  await page.getByRole('button', { name: '+ Card', exact: true }).click();
  const card = page.locator('.studio-added-card');
  const cardId = await card.getAttribute('data-editable-id');
  await page.getByRole('button', { name: '+ Text', exact: true }).click();
  await page.getByLabel('Layer text', { exact: true }).fill('Moving branch');
  await page.getByLabel('Layer text', { exact: true }).press('Tab');
  await page.getByRole('treeitem', { name: /Card · New card/ }).click();
  await page.getByLabel('Move to container', { exact: true }).selectOption('recorder.sources');
  await expect(
    page.locator(`[data-editable-id="recorder.sources"] [data-editable-id="${cardId}"]`),
  ).toContainText('Moving branch');
  await page.getByRole('button', { name: '↶ Undo', exact: true }).click();
  await expect(
    page.locator(`[data-editable-id="recorder.actions"] [data-editable-id="${cardId}"]`),
  ).toContainText('Moving branch');
  await page.getByRole('button', { name: 'Duplicate', exact: true }).click();
  await expect(page.locator('.studio-added-card')).toHaveCount(2);
  await expect(page.locator('.studio-added-text')).toHaveCount(2);
  const exported = await exportDocument(page);
  expect(new Set(exported.added.map((item) => item.id)).size).toBe(4);
});

test('a live paused Recorder becomes a portable paused scenario when saved as a Target', async ({
  page,
}) => {
  await page.goto(studio);
  await setView(page, 'Studio locale', 'en');
  await page.locator('[data-editable-id="recorder.record-button"] button').click();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Open in Lab', exact: true }).click();
  await page.getByLabel('Experiment name').fill('Paused recorder target');
  await page.getByRole('button', { name: 'Save as Target', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status' })).toContainText('Target saved');
  expect((await exportDocument(page)).scene).toEqual({ surface: 'record', scenario: 'paused' });
  await page.reload();
  await modes(page).getByRole('button', { name: 'Targets', exact: true }).click();
  await page
    .getByLabel('Open saved target')
    .selectOption({ label: 'Paused recorder target · record' });
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toHaveCount(0);
});

for (const route of [studio, 'iframe.html?id=windows-application--live&viewMode=story']) {
  test(`workspace source isolation and destination-sized overlay restore in ${route === studio ? 'standalone' : 'Storybook'}`, async ({
    page,
  }) => {
    await page.goto(route);
    await setView(page, 'Studio locale', 'en');
    await page.getByRole('button', { name: 'Open in Lab', exact: true }).click();
    await page
      .locator('.studio-mode')
      .getByRole('button', { name: 'Preview', exact: true })
      .click();
    await page.getByRole('button', { name: 'Display: Display 1', exact: true }).click();
    await page.getByRole('radio', { name: 'Windows', exact: true }).click();
    await page.getByRole('button', { name: 'Task Manager Windows', exact: true }).click();
    await page.getByRole('button', { name: 'Use source', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Window: Task Manager', exact: true }),
    ).toBeVisible();
    await modes(page).getByRole('button', { name: 'Current', exact: true }).click();
    await expect(
      page.getByRole('button', { name: 'Display: Display 1', exact: true }),
    ).toBeVisible();
    const target = await exportDocument(page);
    target.name = 'Countdown at 860 by 500';
    target.composition = 'product';
    target.scene = { surface: 'countdown', scenario: 'countdown' };
    target.globals.width = 860;
    target.globals.height = 500;
    await studioAction(page, 'Import');
    await page.getByLabel('Experiment JSON').fill(JSON.stringify(target));
    await page.getByRole('button', { name: 'Apply import', exact: true }).click();
    await expect(page.getByTestId('desktop-viewport')).toHaveCSS('height', '500px');
    await expect(page.getByTestId('desktop-viewport')).toHaveCSS('width', '860px');
    await expect(page.locator('[data-editable-id="countdown.root"]')).toBeVisible();
    await editMode(page);
    await page.getByRole('button', { name: 'Save as Target', exact: true }).click();
    await expect(page.getByRole('status', { name: 'Studio status' })).toContainText('Target saved');
    await modes(page).getByRole('button', { name: 'Current', exact: true }).click();
    await expect(page.getByTestId('desktop-viewport')).toHaveCSS('height', '800px');
    await modes(page).getByRole('button', { name: 'Targets', exact: true }).click();
    await page
      .getByLabel('Open saved target')
      .selectOption({ label: `${target.name} · countdown` });
    await expect(page.getByTestId('desktop-viewport')).toHaveCSS('height', '500px');
    const png = await download(page, 'Export PNG');
    expect(png.readUInt32BE(16)).toBe(860);
    expect(png.readUInt32BE(20)).toBe(500);
  });
}

test('a Workshop JSON and Target restore the actual composition across standalone and Storybook', async ({
  page,
}) => {
  await page.goto('iframe.html?id=design-lab-compositions--workshop&viewMode=story');
  await setView(page, 'Studio locale', 'en');
  await editMode(page);
  await page.getByRole('treeitem', { name: /Editable heading/ }).click();
  await page.getByLabel('Layer text', { exact: true }).fill('Portable Workshop composition');
  await page.getByLabel('Layer text', { exact: true }).press('Tab');
  await page.getByLabel('Experiment name').fill('Workshop destination');
  await page.getByLabel('Experiment name').press('Tab');
  const document = await exportDocument(page);
  expect(document.composition).toBe('workshop');
  expect(document.scene).toEqual({ surface: 'workshop', scenario: 'default' });
  await page.goto(studio);
  await studioAction(page, 'Import');
  await page.getByLabel('Experiment JSON').fill(JSON.stringify(document));
  await page.getByRole('button', { name: 'Apply import', exact: true }).click();
  await expect(page.locator('[data-editable-id="lab.title"]')).toHaveText(
    'Portable Workshop composition',
  );
  await expect(page.locator('[data-editable-id="recorder.root"]')).toHaveCount(0);
  await editMode(page);
  await page.getByRole('button', { name: 'Save as Target', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status' })).toContainText('Target saved');
  await page.reload();
  await expect(page.locator('[data-editable-id="recorder.root"]')).toBeVisible();
  await modes(page).getByRole('button', { name: 'Targets', exact: true }).click();
  await page
    .getByLabel('Open saved target')
    .selectOption({ label: 'Workshop destination · workshop' });
  await expect(page.locator('[data-editable-id="lab.title"]')).toHaveText(
    'Portable Workshop composition',
  );
});

test('studio chrome is one compact toolbar and keeps secondary controls out of Current', async ({
  page,
}, testInfo) => {
  await page.goto(studio);
  const toolbar = page.getByRole('group', { name: 'Authoring toolbar', exact: true });
  await expect(toolbar).toHaveCount(1);
  await expect(page.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'current');
  await expect(toolbar.getByRole('button', { name: 'Preview', exact: true })).toHaveCount(0);
  await expect(toolbar.getByRole('button', { name: '↶ Undo', exact: true })).toHaveCount(0);
  await expect(toolbar.getByRole('button', { name: 'Export JSON', exact: true })).toHaveCount(0);
  await expect(toolbar.getByRole('combobox', { name: 'Studio theme' })).toHaveCount(0);
  expect((await toolbar.boundingBox())!.height).toBeLessThanOrEqual(64);
  await page.screenshot({ path: testInfo.outputPath('review-current.png') });

  const view = toolbar.getByRole('button', { name: 'View settings', exact: true });
  await view.click();
  await expect(view).toHaveAttribute('aria-expanded', 'true');
  await expect(toolbar.getByRole('combobox', { name: 'Studio theme' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(view).toHaveAttribute('aria-expanded', 'false');
  await expect(view).toBeFocused();

  const exports = toolbar.getByRole('button', { name: 'Export options', exact: true });
  await exports.click();
  await expect(toolbar.getByRole('button', { name: 'Export JSON', exact: true })).toBeVisible();
  await expect(toolbar.getByRole('button', { name: 'Component PNG', exact: true })).toHaveCount(0);
  await page.keyboard.press('Escape');
  await expect(exports).toHaveAttribute('aria-expanded', 'false');

  await toolbar.getByRole('button', { name: 'Open in Lab', exact: true }).click();
  await expect(toolbar.getByRole('button', { name: 'Preview', exact: true })).toBeVisible();
  await expect(toolbar.getByRole('button', { name: '↶ Undo', exact: true })).toBeVisible();
  await modes(page).getByRole('button', { name: 'Current', exact: true }).click();
  await expect(toolbar.getByRole('button', { name: '↶ Undo', exact: true })).toHaveCount(0);

  await page.setViewportSize({ width: 860, height: 720 });
  await expect
    .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
    .toBeLessThanOrEqual(860);
  await expect(page.getByTestId('desktop-viewport')).toBeVisible();
});
