import { test, expect, type Page } from '@playwright/test';
import { readFile } from 'node:fs/promises';
import type { DesignDocument } from '../src/inspector/types';

const route = 'iframe.html?id=windows-application--live&viewMode=story';
const layer = (page: Page, name: string) => page.getByRole('treeitem', { name: new RegExp(name) });
async function edit(page: Page, active = true) {
  await page
    .locator('.studio-mode')
    .getByRole('button', { name: active ? 'Edit design' : 'Preview', exact: true })
    .click();
}
async function field(page: Page, name: string, value: string) {
  const input = page.getByRole('textbox', { name, exact: true });
  await input.fill(value);
  await input.press('Tab');
}
async function exportJSON(page: Page) {
  const next = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Export JSON', exact: true }).click();
  const path = await (await next).path();
  if (!path) throw new Error('Export download was not available.');
  return JSON.parse(await readFile(path, 'utf8')) as DesignDocument;
}
async function draftJSON(page: Page) {
  return page.evaluate(
    async () =>
      new Promise<DesignDocument | undefined>((resolve, reject) => {
        const request = indexedDB.open('keyval-store');
        request.onerror = reject;
        request.onsuccess = () => {
          const db = request.result;
          const get = db
            .transaction('keyval')
            .objectStore('keyval')
            .get('exosnap-design:v1:draft:windows-application--live');
          get.onsuccess = () => {
            resolve(get.result ? JSON.parse(get.result) : undefined);
            db.close();
          };
          get.onerror = reject;
        };
      }),
  );
}

test('15-step authoring workflow: native preview, scaled editing, history, persistence and portable handoff', async ({
  page,
}) => {
  test.setTimeout(180_000);
  let exported: DesignDocument;
  let addedId = '';
  let resizedWidth = 0;
  await test.step('01 Open the production application and operate a normal preview control', async () => {
    await page.goto(route);
    await expect(page.locator('[data-editable-id="recorder.root"]')).toBeVisible();
    await page.getByLabel('Studio locale').selectOption('en');
    const microphone = page
      .locator('[data-editable-id="recorder.sources"]')
      .getByRole('checkbox', { name: 'Microphone', exact: true });
    const before = await microphone.getAttribute('aria-checked');
    await microphone.click();
    await expect(microphone).toHaveAttribute('aria-checked', before === 'true' ? 'false' : 'true');
    await expect(page.getByRole('complementary', { name: 'Design inspector' })).toHaveCount(0);
  });
  await test.step('02 Configure orthogonal appearance and a 50 percent canvas scale', async () => {
    await page.getByLabel('Studio theme').selectOption('light');
    await page.getByLabel('Studio accent').selectOption('violet');
    await page.getByLabel('Preview scale').selectOption('50');
    await expect
      .poll(() =>
        page
          .locator('.desktop-viewport')
          .evaluate(
            (element) =>
              element.getBoundingClientRect().width / (element as HTMLElement).offsetWidth,
          ),
      )
      .toBeCloseTo(0.5, 2);
  });
  await test.step('03 Enter Edit and confirm native interactions are intercepted', async () => {
    await edit(page);
    const microphone = page
      .locator('[data-editable-id="recorder.sources"]')
      .getByRole('checkbox', { name: 'Microphone', exact: true });
    const before = await microphone.getAttribute('aria-checked');
    await microphone.click();
    await expect(microphone).toHaveAttribute('aria-checked', before!);
    await expect(layer(page, 'RecordSourceToggles')).toHaveAttribute('aria-selected', 'true');
  });
  await test.step('04 Select a registered layer and check its overlay and QML source', async () => {
    await layer(page, 'RecordTransportDock').click();
    await expect(page.locator('.studio-source')).toContainText('RecordTransportDock.qml');
    const box = await page.locator('[data-editable-id="recorder.transport"]').boundingBox();
    const outline = await page.locator('.studio-selection-box').boundingBox();
    expect(box).not.toBeNull();
    expect(outline).not.toBeNull();
    expect(Math.abs(box!.x - outline!.x)).toBeLessThan(2);
    expect(Math.abs(box!.width - outline!.width)).toBeLessThan(2);
  });
  await test.step('05 Apply real sizing and spacing overrides', async () => {
    await field(page, 'Width', '688');
    await field(page, 'Gap', '24');
    await field(page, 'Padding', '16');
    const transport = page.locator('[data-editable-id="recorder.transport"]');
    await expect(transport).toHaveCSS('width', '688px');
    await expect(transport).toHaveCSS('gap', '24px');
    await expect(transport).toHaveCSS('padding', '16px');
  });
  await test.step('06 Resize at 50 percent with pointer capture and zoom correction', async () => {
    const handle = page.getByRole('button', { name: 'Resize e', exact: true });
    await handle.scrollIntoViewIfNeeded();
    const box = await handle.boundingBox();
    expect(box).not.toBeNull();
    await page.mouse.move(box!.x + box!.width / 2, box!.y + box!.height / 2);
    await page.mouse.down();
    await page.mouse.move(box!.x + box!.width / 2 + 40, box!.y + box!.height / 2, { steps: 8 });
    await page.mouse.up();
    resizedWidth = await page
      .locator('[data-editable-id="recorder.transport"]')
      .evaluate((element) => parseFloat((element as HTMLElement).style.width));
    expect(resizedWidth).toBeGreaterThanOrEqual(760);
    expect(resizedWidth).toBeLessThanOrEqual(776);
  });
  await test.step('07 Undo and redo the entire drag as one history action', async () => {
    await page.getByRole('button', { name: '↶ Undo', exact: true }).click();
    await expect(page.locator('[data-editable-id="recorder.transport"]')).toHaveCSS(
      'width',
      '688px',
    );
    await page.getByRole('button', { name: '↷ Redo', exact: true }).click();
    await expect(page.locator('[data-editable-id="recorder.transport"]')).toHaveCSS(
      'width',
      `${resizedWidth}px`,
    );
  });
  await test.step('08 Nudge actual layout spacing without translating the element', async () => {
    await layer(page, 'RecordTransportDock').click();
    await page.keyboard.press('Shift+ArrowRight');
    const transport = page.locator('[data-editable-id="recorder.transport"]');
    expect(
      await transport.evaluate((element) =>
        Number.parseFloat((element as HTMLElement).style.marginLeft),
      ),
    ).toBe(8);
    expect(await transport.evaluate((element) => (element as HTMLElement).style.transform)).toBe(
      '',
    );
  });
  await test.step('09 Reorder siblings using their actual flex order', async () => {
    await layer(page, 'RecordSourceToggles').dragTo(layer(page, 'RecordActions'));
    await expect(page.locator('[data-editable-id="recorder.sources"]')).toHaveCSS('order', '1');
    await expect(page.locator('[data-editable-id="recorder.timer"]')).toHaveCSS('order', '0');
  });
  await test.step('10 Add, edit, duplicate, swap and remove a component in an explicit container', async () => {
    await layer(page, 'RecordTransportDock').click();
    await page.getByRole('button', { name: '+ Text', exact: true }).click();
    await field(page, 'Layer text', 'Capture review 🎬');
    addedId = (await page.locator('.studio-added-text').getAttribute('data-editable-id')) ?? '';
    expect(addedId).toContain('recorder.transport.added-');
    await page.getByRole('button', { name: 'Duplicate', exact: true }).click();
    await page.getByLabel('Component type').selectOption('Badge');
    await expect(page.locator('.studio-added-badge')).toHaveText('Capture review 🎬');
    await page.getByRole('button', { name: 'Remove', exact: true }).click();
    await expect(page.locator('.studio-added-badge')).toHaveCount(0);
    await expect(page.locator(`[data-editable-id="${addedId}"]`)).toHaveText('Capture review 🎬');
  });
  await test.step('11 Save a named experiment and export equivalent JSON and source CSS', async () => {
    await field(page, 'Experiment name', 'Capture review browser proof');
    await page.getByRole('button', { name: 'Save experiment', exact: true }).click();
    await expect(page.locator('.studio-draft-status')).toHaveText('Named experiment saved');
    exported = await exportJSON(page);
    expect(exported.added).toHaveLength(1);
    expect(exported.globals).toMatchObject({ theme: 'light', accent: 'violet', locale: 'en' });
    const next = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Export CSS + source notes', exact: true }).click();
    const path = await (await next).path();
    const css = await readFile(path!, 'utf8');
    expect(css).toContain('RecordTransportDock.qml');
    expect(css).toContain('gap: 24px');
    await expect
      .poll(async () =>
        page.evaluate(async () => {
          return new Promise<number>((resolve, reject) => {
            const request = indexedDB.open('keyval-store');
            request.onerror = reject;
            request.onsuccess = () => {
              const db = request.result;
              const tx = db.transaction('keyval');
              const get = tx
                .objectStore('keyval')
                .get('exosnap-design:v1:draft:windows-application--live');
              get.onsuccess = () => {
                const data = get.result ? JSON.parse(get.result) : null;
                resolve(data?.added?.length ?? 0);
                db.close();
              };
              get.onerror = reject;
            };
          });
        }),
      )
      .toBe(1);
  });
  await test.step('12 Reload the production page and reopen its named IndexedDB experiment', async () => {
    await page.reload();
    await expect(page.locator('[data-testid="studio-editor"]')).toHaveAttribute(
      'data-workspace',
      'current',
    );
    await expect(page.locator(`[data-editable-id="${addedId}"]`)).toHaveCount(0);
    await edit(page);
    await expect(page.locator(`[data-editable-id="${addedId}"]`)).toHaveText('Capture review 🎬');
    await page
      .getByLabel('Open saved experiment')
      .selectOption({ label: 'Capture review browser proof' });
    await expect(page.locator('.studio-draft-status')).toHaveText('Named experiment saved');
    expect(await exportJSON(page)).toEqual(exported);
  });
  await test.step('13 Reset then import the exported document with identical overrides and additions', async () => {
    await page.getByRole('button', { name: 'Reset all design changes', exact: true }).click();
    await expect(page.locator(`[data-editable-id="${addedId}"]`)).toHaveCount(0);
    await page.getByRole('button', { name: 'Import', exact: true }).click();
    await page.getByLabel('Experiment JSON').fill(JSON.stringify(exported));
    await page.getByRole('button', { name: 'Apply import', exact: true }).click();
    await expect(page.locator(`[data-editable-id="${addedId}"]`)).toHaveText('Capture review 🎬');
    expect(await exportJSON(page)).toEqual(exported);
  });
  await test.step('14 Reject malformed or remote-resource styles without changing the experiment', async () => {
    const bad = structuredClone(exported);
    bad.overrides['recorder.transport'] = {
      style: { background: 'url(https://invalid.example/pixel)' },
    };
    await page.getByRole('button', { name: 'Import', exact: true }).click();
    await page.getByLabel('Experiment JSON').fill(JSON.stringify(bad));
    await page.getByRole('button', { name: 'Apply import', exact: true }).click();
    await expect(page.getByRole('status', { name: 'Studio status' })).toContainText(
      'Unsupported or unsafe style',
    );
    expect(await exportJSON(page)).toEqual(exported);
    await page.getByRole('button', { name: 'Import', exact: true }).click();
  });
  await test.step('15 Share the complete appearance/story state, then restore native preview interaction', async () => {
    await page.getByRole('button', { name: 'Share', exact: true }).click();
    await expect(page).toHaveURL(/#design=/);
    await page.reload();
    await expect(page.locator(`[data-editable-id="${addedId}"]`)).toHaveText('Capture review 🎬');
    await expect(page.getByLabel('Studio theme')).toHaveValue('light');
    await expect(page.getByLabel('Studio accent')).toHaveValue('violet');
    await edit(page, false);
    const microphone = page
      .locator('[data-editable-id="recorder.sources"]')
      .getByRole('checkbox', { name: 'Microphone', exact: true });
    const before = await microphone.getAttribute('aria-checked');
    await microphone.click();
    await expect(microphone).toHaveAttribute('aria-checked', before === 'true' ? 'false' : 'true');
    await expect(page.getByRole('complementary', { name: 'Design inspector' })).toHaveCount(0);
  });
});

test('official manager addon selects a live layer and toggles editing through the channel', async ({
  page,
}) => {
  test.setTimeout(60_000);
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto('?path=/story/windows-application--live');
  const showPanel = page.getByRole('button', { name: 'Show addon panel', exact: true });
  const inspectorTab = page.getByRole('tab', { name: 'ExoSnap Inspector', exact: true });
  await expect
    .poll(async () => (await showPanel.isVisible()) || (await inspectorTab.isVisible()), {
      timeout: 30_000,
    })
    .toBe(true);
  if (await showPanel.isVisible()) await showPanel.click();
  await inspectorTab.click();
  await page.getByRole('button', { name: 'Edit this design', exact: true }).click();
  const preview = page.frameLocator('#storybook-preview-iframe');
  await expect(preview.getByRole('complementary', { name: 'Design inspector' })).toBeVisible();
  await page.getByLabel('Inspector selected layer').selectOption('recorder.transport');
  await expect(preview.getByRole('treeitem', { name: /RecordTransportDock/ })).toHaveAttribute(
    'aria-selected',
    'true',
  );
  await expect(
    page.getByText('app/quick/ExoSnap/Quick/RecordTransportDock.qml', { exact: true }),
  ).toBeVisible();
  await page.getByRole('button', { name: 'Return to preview', exact: true }).click();
  await expect(preview.getByRole('complementary', { name: 'Design inspector' })).toHaveCount(0);
  expect(errors.filter((message) => /React is not defined|inspector/i.test(message))).toEqual([]);
});

test('typed native and added component props survive save, reload and import, then reset to working application controls', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await page.goto(route);
  await page.getByLabel('Studio locale').selectOption('en');
  const native = page.locator('[data-editable-id="recorder.record-button"] button');
  await expect(native).toBeEnabled();
  await edit(page);
  await native.click();
  await page.getByLabel('Component Tone', { exact: true }).selectOption('destructive');
  await page.getByLabel('Component Size', { exact: true }).selectOption('compact');
  await page.getByLabel('Component Disabled', { exact: true }).check();
  await page.getByLabel('Layer text', { exact: true }).fill('Capture proof');
  await page.getByLabel('Layer text', { exact: true }).press('Tab');
  await expect(native).toHaveAttribute('data-tone', 'destructive');
  await expect(native).toHaveAttribute('data-size', 'compact');
  await expect(native).toBeDisabled();
  await expect(native).toHaveText('Capture proof');

  await layer(page, 'RecordActions').click();
  await page.getByRole('button', { name: '+ Button', exact: true }).click();
  await page.getByLabel('Component Tone', { exact: true }).selectOption('neutral');
  await page.getByLabel('Component Disabled', { exact: true }).check();
  const addition = page.locator('.studio-added-button button');
  await expect(addition).toBeDisabled();
  await expect(addition).toHaveAttribute('data-tone', 'neutral');
  await field(page, 'Experiment name', 'Typed props browser proof');
  await page.getByRole('button', { name: 'Save experiment', exact: true }).click();
  await expect(page.locator('.studio-draft-status')).toHaveText('Named experiment saved');
  const exported = await exportJSON(page);
  expect(exported.overrides['recorder.record-button']).toMatchObject({
    component: 'Button',
    text: 'Capture proof',
    props: { tone: 'destructive', size: 'compact', disabled: true },
  });
  expect(exported.added).toHaveLength(1);
  expect(exported.overrides[exported.added[0].id].props).toEqual({
    tone: 'neutral',
    disabled: true,
  });
  await expect.poll(() => draftJSON(page)).toEqual(exported);
  await page.reload();
  await expect(page.locator('[data-testid="studio-editor"]')).toHaveAttribute(
    'data-workspace',
    'current',
  );
  await expect(native).toBeEnabled();
  await expect(native).not.toHaveText('Capture proof');
  await edit(page);
  await expect(native).toBeDisabled();
  await expect(native).toHaveText('Capture proof');
  await page
    .getByLabel('Open saved experiment')
    .selectOption({ label: 'Typed props browser proof' });
  expect(await exportJSON(page)).toEqual(exported);
  await page.getByRole('button', { name: 'Reset all design changes', exact: true }).click();
  await expect(native).toBeEnabled();
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await page.getByLabel('Experiment JSON').fill(JSON.stringify(exported));
  await page.getByRole('button', { name: 'Apply import', exact: true }).click();
  await expect(native).toBeDisabled();
  expect(await exportJSON(page)).toEqual(exported);
  const bad = structuredClone(exported);
  bad.overrides['recorder.record-button'].props = { tone: 'unsupported-tone' };
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await page.getByLabel('Experiment JSON').fill(JSON.stringify(bad));
  await page.getByRole('button', { name: 'Apply import', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status' })).toContainText(
    'Unsupported or invalid Button property: tone',
  );
  expect(await exportJSON(page)).toEqual(exported);
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await layer(page, 'RecordButton').click();
  await page.getByRole('button', { name: 'Reset component properties', exact: true }).click();
  await expect(native).toBeEnabled();
  await expect(native).toHaveAttribute('data-tone', 'primary');
  await expect(native).toHaveAttribute('data-size', 'large');
  await expect(native).toHaveText('Capture proof');
  await page.getByRole('button', { name: 'Reset layer', exact: true }).click();
  await edit(page, false);
  await native.click();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();

  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  const containerField = page.locator('[data-editable-id="settings.field.container"]');
  const containerSelect = containerField.getByRole('combobox');
  await page.getByRole('button', { name: 'Edit next recording', exact: true }).click();
  await containerSelect.selectOption('MP4');
  await edit(page);
  await containerField.click();
  await page.getByLabel('Component Label', { exact: true }).fill('Export container');
  await page.getByLabel('Component Label', { exact: true }).press('Tab');
  await page.getByLabel('Component Disabled', { exact: true }).check();
  await expect(containerSelect).toHaveAccessibleName('Export container');
  await expect(containerSelect).toHaveValue('MP4');
  await expect(containerSelect).toBeDisabled();
  await page.getByRole('button', { name: 'Reset component properties', exact: true }).click();
  await expect(containerSelect).toBeEnabled();
  await expect(containerSelect).toHaveAccessibleName('Container');
  await edit(page, false);
  await containerSelect.selectOption('MKV');
  await page.getByRole('button', { name: 'Record', exact: true }).click();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  await page.getByRole('button', { name: 'Edit next recording', exact: true }).click();
  await expect(containerSelect).toHaveValue('MKV');
});

test('visual styles and resizing affect the actual native Button and round-trip with explicit targets', async ({
  page,
}, info) => {
  await page.goto(route);
  await page.getByLabel('Studio locale').selectOption('en');
  await page.getByLabel('Preview scale').selectOption('50');
  await edit(page);
  await layer(page, 'RecordButton').click();
  await expect(page.getByLabel('Style target', { exact: true })).toHaveValue('component');
  const frame = page.locator('[data-editable-id="recorder.record-button"]');
  const button = frame.getByRole('button');
  await field(page, 'Padding', '18px');
  await page.locator('.studio-property-group').getByText('Appearance', { exact: true }).click();
  const background = page.getByRole('combobox', { name: 'Background Color', exact: true });
  await background.fill('#123456');
  await background.press('Tab');
  const foreground = page.getByRole('combobox', { name: 'Color', exact: true });
  await foreground.fill('#ffffff');
  await foreground.press('Tab');
  await field(page, 'Width', '260px');
  await expect(button).toHaveCSS('padding', '18px');
  await expect(button).toHaveCSS('background-color', 'rgb(18, 52, 86)');
  await expect(button).toHaveCSS('color', 'rgb(255, 255, 255)');
  await expect(button).toHaveCSS('width', '260px');
  expect(await frame.evaluate((element) => (element as HTMLElement).style.padding)).toBe('');
  const handle = await page.getByRole('button', { name: 'Resize e', exact: true }).boundingBox();
  if (!handle) throw new Error('Native button resize handle is missing');
  await page.mouse.move(handle.x + handle.width / 2, handle.y + handle.height / 2);
  await page.mouse.down();
  await page.mouse.move(handle.x + handle.width / 2 + 24, handle.y + handle.height / 2, {
    steps: 8,
  });
  await page.mouse.up();
  const width = await button.evaluate((element) => (element as HTMLElement).offsetWidth);
  expect(width).toBeGreaterThanOrEqual(296);
  expect(width).toBeLessThanOrEqual(320);
  await page.getByRole('button', { name: '↶ Undo', exact: true }).click();
  await expect(button).toHaveCSS('width', '260px');
  await page.getByRole('button', { name: '↷ Redo', exact: true }).click();
  await expect(button).toHaveCSS('width', `${width}px`);
  const exported = await exportJSON(page);
  expect(exported.overrides['recorder.record-button']).toMatchObject({
    component: 'Button',
    styleTarget: 'component',
  });
  await page.getByLabel('Preview scale').selectOption('75');
  await expect(page.locator('.studio-draft-status')).toHaveText('Draft autosaved');
  await page.getByRole('complementary', { name: 'Design inspector' }).evaluate((panel) => {
    panel.scrollTop = 0;
  });
  await page.screenshot({ path: info.outputPath('inspector-component-surface.png') });
  await page.getByRole('button', { name: 'Reset all design changes', exact: true }).click();
  await page.getByRole('button', { name: 'Import', exact: true }).click();
  await page.getByLabel('Experiment JSON').fill(JSON.stringify(exported));
  await page.getByRole('button', { name: 'Apply import', exact: true }).click();
  await expect(button).toHaveCSS('width', `${width}px`);
  await expect(button).toHaveCSS('padding', '18px');
  expect(await exportJSON(page)).toEqual(exported);
  await edit(page, false);
  await button.click();
  await expect(page.getByRole('button', { name: 'Pause', exact: true })).toBeVisible();
});
