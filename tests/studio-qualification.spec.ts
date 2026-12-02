import { readFile, writeFile } from 'node:fs/promises';
import { expect, test, type Locator, type Page } from '@playwright/test';
import type { DesignDocument } from '../src/inspector/types';
import { editMode, setView, studioAction } from './studio-toolbar';

const workspaces = (page: Page) =>
  page.getByRole('group', { name: 'Design workspace', exact: true });
const layer = (page: Page, name: string) => page.getByRole('treeitem', { name, exact: true });

async function openStudio(page: Page) {
  await page.goto('studio/');
  await expect(page.getByTestId('desktop-viewport')).toBeVisible();
  await setView(page, 'Studio locale', 'en');
}

async function field(page: Page, name: string, value: string) {
  const input = page.getByLabel(name, { exact: true });
  await input.fill(value);
  await input.press('Tab');
}

async function download(page: Page, action: string) {
  const pending = page.waitForEvent('download');
  await studioAction(page, action);
  const path = await (await pending).path();
  if (!path) throw new Error('The downloaded qualification artifact is unavailable.');
  return readFile(path);
}

async function exportDocument(page: Page): Promise<DesignDocument> {
  return JSON.parse((await download(page, 'Export JSON')).toString('utf8'));
}

/** Relative logical bounds remain comparable when the canvas scrolls or zoom changes. */
async function bounds(element: Locator) {
  return element.evaluate((node) => {
    const viewport = node.closest<HTMLElement>('[data-testid="desktop-viewport"]');
    if (!viewport) throw new Error('The measured layer has no application viewport.');
    const frame = viewport.getBoundingClientRect();
    const rect = node.getBoundingClientRect();
    const scale = frame.width / viewport.offsetWidth;
    return {
      left: (rect.left - frame.left) / scale,
      top: (rect.top - frame.top) / scale,
      width: rect.width / scale,
      height: rect.height / scale,
      scale,
    };
  });
}

async function expectBounds(element: Locator, expected: Awaited<ReturnType<typeof bounds>>) {
  await expect
    .poll(async () => {
      const actual = await bounds(element);
      return Math.max(
        ...(['left', 'top', 'width', 'height'] as const).map((key) =>
          Math.abs(actual[key] - expected[key]),
        ),
      );
    })
    .toBeLessThan(0.25);
}

async function gesture(page: Page, handle: Locator, dx: number, dy: number, cancel = false) {
  await handle.scrollIntoViewIfNeeded();
  const box = await handle.boundingBox();
  if (!box) throw new Error('The visible authoring gesture handle is missing.');
  await page.keyboard.down('Alt');
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width / 2 + dx, box.y + box.height / 2 + dy, {
    steps: 6,
  });
  if (cancel) await page.keyboard.press('Escape');
  await page.mouse.up();
  await page.keyboard.up('Alt');
}

/** Read the real stored ZIP payload; archive integrity has separate unit coverage. */
function bundleFiles(archive: Buffer) {
  expect(archive.readUInt32LE(0)).toBe(0x04034b50);
  expect(archive.readUInt32LE(archive.length - 22)).toBe(0x06054b50);
  const files = new Map<string, Buffer>();
  let offset = 0;
  while (archive.readUInt32LE(offset) === 0x04034b50) {
    expect(archive.readUInt16LE(offset + 8)).toBe(0);
    const size = archive.readUInt32LE(offset + 18);
    const nameLength = archive.readUInt16LE(offset + 26);
    const extraLength = archive.readUInt16LE(offset + 28);
    const name = archive.subarray(offset + 30, offset + 30 + nameLength).toString('utf8');
    const start = offset + 30 + nameLength + extraLength;
    files.set(name, archive.subarray(start, start + size));
    offset = start + size;
  }
  expect(archive.readUInt32LE(offset)).toBe(0x02014b50);
  return files;
}

test('leaving Lab immediately preserves text and spacing through reload, and invalid import keeps that work', async ({
  page,
}) => {
  await openStudio(page);
  await editMode(page);
  await layer(page, 'RecordButton').click();
  await field(page, 'Layer text', 'Capture checkpoint');
  await layer(page, 'RecordTransportDock').click();
  await field(page, 'Gap', '24');
  // Deliberately leave without waiting for the debounce or an autosaved notice.
  await workspaces(page).getByRole('button', { name: 'Current', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Capture checkpoint', exact: true })).toHaveCount(
    0,
  );
  await page.reload();
  await expect(page.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'current');
  await page.getByRole('button', { name: 'Reopen Lab draft', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Capture checkpoint', exact: true })).toBeVisible();
  await layer(page, 'RecordTransportDock').click();
  await expect(page.getByLabel('Gap', { exact: true })).toHaveValue('24');
  const retained = await exportDocument(page);
  expect(retained.overrides['recorder.record-button'].text).toBe('Capture checkpoint');
  expect(retained.overrides['recorder.transport'].style?.gap).toBe(24);

  await studioAction(page, 'Import');
  await expect(page.getByLabel('Experiment JSON', { exact: true })).toBeFocused();
  await page
    .getByLabel('Experiment JSON', { exact: true })
    .fill(JSON.stringify({ ...retained, version: 99 }));
  await page.getByRole('button', { name: 'Apply import', exact: true }).click();
  const notice = page.getByRole('status', { name: 'Studio status', exact: true });
  await expect(notice).toContainText('Unsupported document or component version.');
  await expect(page.getByRole('button', { name: 'Capture checkpoint', exact: true })).toBeVisible();
  await notice.getByRole('button', { name: 'Dismiss notification', exact: true }).click();
  await expect(notice).toHaveCount(0);
  await page
    .getByRole('group', { name: 'Import design', exact: true })
    .getByRole('button', { name: 'Cancel', exact: true })
    .click();
  expect(await exportDocument(page)).toEqual(retained);
  await expect(notice).toHaveCount(0);
});

for (const zoom of [50, 100]) {
  test(`move and resize at ${zoom}% retain exact logical values, with one undo per gesture and Escape preserving Redo`, async ({
    page,
  }) => {
    test.setTimeout(60_000);
    await openStudio(page);
    await setView(page, 'Preview scale', String(zoom));
    await editMode(page);
    await layer(page, 'RecordingTime').click();
    await field(page, 'Width', '160');
    await field(page, 'Height', '40');
    await field(page, 'Margin Left', '0');
    await field(page, 'Margin Top', '0');
    const timer = page.locator('[data-editable-id="recorder.timer"]');
    const initialDocument = await exportDocument(page);
    const initial = await bounds(timer);
    expect(initial.scale).toBeCloseTo(zoom / 100, 2);
    expect(initial.width).toBeCloseTo(160, 1);
    expect(initial.height).toBeCloseTo(40, 1);

    await gesture(
      page,
      page.getByRole('button', { name: /^RecordingTime \d+ × \d+$/ }),
      (24 * zoom) / 100,
      (16 * zoom) / 100,
    );
    const movedDocument = await exportDocument(page);
    const moved = await bounds(timer);
    expect(movedDocument.overrides['recorder.timer'].style).toMatchObject({
      width: 160,
      height: 40,
      marginLeft: 24,
      marginTop: 16,
    });
    expect(moved.left - initial.left).toBeCloseTo(24, 1);
    expect(moved.top - initial.top).toBeCloseTo(16, 1);

    await gesture(
      page,
      page.getByRole('button', { name: 'Resize e', exact: true }),
      (32 * zoom) / 100,
      0,
    );
    const resizedDocument = await exportDocument(page);
    const resized = await bounds(timer);
    expect(resizedDocument.overrides['recorder.timer'].style).toMatchObject({
      width: 192,
      height: 40,
      marginLeft: 24,
      marginTop: 16,
    });
    expect(resized.width).toBeCloseTo(192, 1);
    expect(resized.height).toBeCloseTo(40, 1);

    const undo = page.getByRole('button', { name: '↶ Undo', exact: true });
    const redo = page.getByRole('button', { name: '↷ Redo', exact: true });
    await undo.click();
    await expectBounds(timer, moved);
    expect((await exportDocument(page)).overrides).toEqual(movedDocument.overrides);
    await undo.click();
    await expectBounds(timer, initial);
    expect((await exportDocument(page)).overrides).toEqual(initialDocument.overrides);
    await redo.click();
    await expectBounds(timer, moved);
    await redo.click();
    await expectBounds(timer, resized);
    expect((await exportDocument(page)).overrides).toEqual(resizedDocument.overrides);

    await undo.click();
    await expect(redo).toBeEnabled();
    await gesture(
      page,
      page.getByRole('button', { name: 'Resize e', exact: true }),
      (64 * zoom) / 100,
      0,
      true,
    );
    await expectBounds(timer, moved);
    expect((await exportDocument(page)).overrides).toEqual(movedDocument.overrides);
    await expect(redo).toBeEnabled();
    await redo.click();
    await expectBounds(timer, resized);
    expect((await exportDocument(page)).overrides).toEqual(resizedDocument.overrides);
  });
}

test('Preview operates the product while Edit retains selection and keeps simulation out of the design document', async ({
  page,
}) => {
  await openStudio(page);
  await editMode(page);
  const microphone = page.getByRole('checkbox', { name: 'Microphone', exact: true });
  await expect(microphone).not.toBeChecked();
  await microphone.click();
  await expect(microphone).not.toBeChecked();
  await expect(layer(page, 'RecordSourceToggles')).toHaveAttribute('aria-selected', 'true');
  const before = await exportDocument(page);
  await editMode(page, false);
  await expect(
    page.getByRole('complementary', { name: 'Design inspector', exact: true }),
  ).toHaveCount(0);
  await microphone.check();
  await expect(microphone).toBeChecked();
  await editMode(page);
  await expect(layer(page, 'RecordSourceToggles')).toHaveAttribute('aria-selected', 'true');
  await expect(microphone).toBeChecked();
  await microphone.click();
  await expect(microphone).toBeChecked();
  const after = await exportDocument(page);
  expect(after.overrides).toEqual(before.overrides);
  expect(after.tokens).toEqual(before.tokens);
  expect(after.added).toEqual(before.added);
  await workspaces(page).getByRole('button', { name: 'Current', exact: true }).click();
  await expect(microphone).not.toBeChecked();
});

test('keyboard approval belongs to one Target snapshot and its downloaded bundle retains that approved design', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000);
  await openStudio(page);
  await setView(page, 'Window width', '1000', 'fill');
  await setView(page, 'Window height', '720', 'fill');
  await editMode(page);
  await layer(page, 'RecordButton').click();
  await field(page, 'Layer text', 'Approved capture');
  await field(page, 'Experiment name', 'Recorder review');
  await page.getByText('Target handoff', { exact: true }).click();
  await field(page, 'Target intent', 'Clarify the capture action.');
  await field(
    page,
    'Target acceptance criteria',
    'Keep the recorder usable.\nRetain the native baseline.',
  );
  await page.getByRole('button', { name: 'Save as Target', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status', exact: true })).toContainText(
    'Target saved',
  );
  await workspaces(page).getByRole('button', { name: 'Targets', exact: true }).click();
  const chooser = page.getByRole('combobox', { name: 'Open saved target', exact: true });
  await chooser.selectOption({ label: 'Recorder review · record' });
  await expect(page.getByLabel('Target review state', { exact: true })).toHaveText('Proposed');
  expect((await exportDocument(page)).target).toMatchObject({
    status: 'proposed',
    intent: 'Clarify the capture action.',
    acceptanceCriteria: ['Keep the recorder usable.', 'Retain the native baseline.'],
  });

  const options = page.getByRole('button', { name: 'Target options', exact: true });
  await options.focus();
  await options.press('Enter');
  const recordApproval = page.getByRole('button', { name: 'Record approval…', exact: true });
  await recordApproval.focus();
  await recordApproval.press('Enter');
  const dialog = page.getByRole('dialog', { name: 'Approve Target', exact: true });
  const approver = dialog.getByRole('textbox', { name: 'Approving maintainer', exact: true });
  await expect(approver).toBeFocused();
  await expect(
    dialog.getByRole('button', { name: 'Approve snapshot', exact: true }),
  ).toBeDisabled();
  await approver.pressSequentially('Local test maintainer');
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(dialog.getByRole('button', { name: 'Approve snapshot', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(dialog).toHaveCount(0);
  await expect(page.getByLabel('Target review state', { exact: true })).toHaveText('Approved');
  const approved = await exportDocument(page);
  expect(approved.target).toMatchObject({
    status: 'approved',
    approvedBy: 'Local test maintainer',
  });

  await page.getByRole('button', { name: 'Open target in Lab', exact: true }).click();
  await layer(page, 'RecordButton').click();
  await field(page, 'Layer text', 'Later capture revision');
  const edited = await exportDocument(page);
  expect(edited.target?.status).toBe('proposed');
  expect(edited.target?.approvedBy).toBeUndefined();
  await page.getByRole('button', { name: 'Save as Target', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status', exact: true })).toContainText(
    'Target saved',
  );
  await workspaces(page).getByRole('button', { name: 'Targets', exact: true }).click();
  await chooser.selectOption({ label: 'Recorder review (2) · record' });
  await expect(page.getByLabel('Target review state', { exact: true })).toHaveText('Proposed');
  const proposed = await exportDocument(page);
  expect(proposed.overrides['recorder.record-button'].text).toBe('Later capture revision');
  expect(proposed.target?.approvedBy).toBeUndefined();
  await chooser.selectOption({ label: 'Recorder review · record' });
  await expect(page.getByRole('button', { name: 'Approved capture', exact: true })).toBeVisible();
  expect(await exportDocument(page)).toEqual(approved);

  const files = bundleFiles(await download(page, 'Export target bundle'));
  expect([...files.keys()].sort()).toEqual([
    'Design.tsx',
    'HANDOFF.md',
    'design.json',
    'screenshot.png',
  ]);
  expect(JSON.parse(files.get('design.json')!.toString('utf8'))).toEqual(approved);
  expect(files.get('Design.tsx')!.toString('utf8')).toContain('Approved capture');
  expect(files.get('HANDOFF.md')!.toString('utf8')).toContain(
    'Maintainer-approved by Local test maintainer',
  );
  const dimensions = await page.evaluate(async (base64) => {
    const image = new Image();
    await new Promise<void>((resolve, reject) => {
      image.onload = () => resolve();
      image.onerror = () => reject(new Error('The bundled screenshot is not a decodable PNG.'));
      image.src = `data:image/png;base64,${base64}`;
    });
    return [image.naturalWidth, image.naturalHeight];
  }, files.get('screenshot.png')!.toString('base64'));
  expect(dimensions).toEqual([1000, 720]);
  await writeFile(testInfo.outputPath('review-target-export.png'), files.get('screenshot.png')!);
  await workspaces(page).getByRole('button', { name: 'Current', exact: true }).click();
  const current = await exportDocument(page);
  expect(current.overrides).toEqual({});
  expect(current.target).toBeUndefined();
});

test('Target bundle cancels before capture if the workspace changes while fonts are pending', async ({
  page,
}) => {
  await openStudio(page);
  await editMode(page);
  await layer(page, 'RecordButton').click();
  await field(page, 'Layer text', 'Frozen Target capture');
  await page.getByRole('button', { name: 'Save as Target', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status', exact: true })).toContainText(
    'Target saved',
  );
  await workspaces(page).getByRole('button', { name: 'Targets', exact: true }).click();
  const saved = await exportDocument(page);
  const downloads: string[] = [];
  page.on('download', (item) => downloads.push(item.suggestedFilename()));
  await page.evaluate(() => {
    let release = () => {};
    const pending = new Promise<void>((resolve) => {
      release = resolve;
    });
    Object.defineProperty(document.fonts, 'ready', { configurable: true, get: () => pending });
    (window as unknown as { releaseExportFonts: () => void }).releaseExportFonts = () => {
      Reflect.deleteProperty(document.fonts, 'ready');
      release();
    };
  });
  await studioAction(page, 'Export target bundle');
  await expect(page.getByRole('status', { name: 'Studio status', exact: true })).toContainText(
    'Preparing Target files',
  );
  await workspaces(page).getByRole('button', { name: 'Current', exact: true }).click();
  await page.evaluate(() =>
    (window as unknown as { releaseExportFonts: () => void }).releaseExportFonts(),
  );
  await expect(page.getByRole('status', { name: 'Studio status', exact: true })).toContainText(
    'The selected Target or view changed before its screenshot was captured',
  );
  expect(downloads).toEqual([]);
  await expect(page.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'current');
  await expect(
    page.getByRole('button', { name: 'Frozen Target capture', exact: true }),
  ).toHaveCount(0);
  await workspaces(page).getByRole('button', { name: 'Targets', exact: true }).click();
  expect(await exportDocument(page)).toEqual(saved);
  const files = bundleFiles(await download(page, 'Export target bundle'));
  expect(JSON.parse(files.get('design.json')!.toString('utf8'))).toEqual(saved);
});

for (const width of [900, 390]) {
  test(`at ${width}px the editing panels stay usable and Import supports keyboard focus and Escape`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await openStudio(page);
    await editMode(page);
    const layers = page.getByRole('complementary', { name: 'Layers', exact: true });
    const inspector = page.getByRole('complementary', { name: 'Design inspector', exact: true });
    await expect(layers).toHaveCount(0);
    await expect(inspector).toHaveCount(0);
    const view = page.getByRole('button', { name: 'View settings', exact: true });
    await view.click();
    const panels = page.getByRole('group', { name: 'Editing panels', exact: true });
    await panels.getByRole('button', { name: 'Layers', exact: true }).click();
    await page.keyboard.press('Escape');
    await expect(layers).toBeVisible();
    await expect(inspector).toHaveCount(0);
    await layer(page, 'RecordButton').click();
    await expect(layers).toHaveCount(0);
    await expect(inspector).toBeVisible();
    const panelBounds = await inspector.boundingBox();
    if (!panelBounds) throw new Error('The inspector did not produce visible bounds.');
    expect(panelBounds.x).toBeGreaterThanOrEqual(0);
    expect(panelBounds.x + panelBounds.width).toBeLessThanOrEqual(width);
    if (width === 900) {
      const selectedButton = page.locator('[data-editable-id="recorder.record-button"] button');
      await expect
        .poll(async () => {
          const button = await selectedButton.boundingBox();
          const panel = await inspector.boundingBox();
          return button && panel ? button.x + button.width - panel.x : Infinity;
        })
        .toBeLessThanOrEqual(0);
      // The visible selection must remain directly reachable while its properties are open.
      await selectedButton.click();
      await expect(page.getByRole('button', { name: 'Pause', exact: true })).toHaveCount(0);
    }
    await field(page, 'Layer text', `Narrow ${width}`);
    await inspector.getByRole('button', { name: 'Hide inspector', exact: true }).click();
    await expect(inspector).toHaveCount(0);
    await view.click();
    await panels.getByRole('button', { name: 'Inspector', exact: true }).click();
    await page.keyboard.press('Escape');
    await expect(page.getByLabel('Layer text', { exact: true })).toHaveValue(`Narrow ${width}`);

    const exportOptions = page.getByRole('button', { name: 'Export options', exact: true });
    await exportOptions.focus();
    await exportOptions.press('Enter');
    const importAction = page.getByRole('button', { name: 'Import', exact: true });
    await importAction.focus();
    await importAction.press('Enter');
    await expect(page.getByLabel('Experiment JSON', { exact: true })).toBeFocused();
    const importBounds = await page
      .getByRole('group', { name: 'Import design', exact: true })
      .boundingBox();
    if (!importBounds) throw new Error('The import panel did not produce visible bounds.');
    expect(importBounds.x).toBeGreaterThanOrEqual(0);
    expect(importBounds.x + importBounds.width).toBeLessThanOrEqual(width);
    const toolbarBounds = await page
      .getByRole('group', { name: 'Authoring toolbar', exact: true })
      .boundingBox();
    if (!toolbarBounds) throw new Error('The primary toolbar did not produce visible bounds.');
    expect(importBounds.y).toBeGreaterThanOrEqual(toolbarBounds.y + toolbarBounds.height);
    const importText = page.getByLabel('Experiment JSON', { exact: true });
    await importText.click();
    await importText.fill('{"version":99}');
    // Export stays usable while an unsubmitted or invalid import is still visible.
    expect((await exportDocument(page)).overrides['recorder.record-button'].text).toBe(
      `Narrow ${width}`,
    );
    await importText.focus();
    await page.keyboard.press('Escape');
    await expect(page.getByRole('group', { name: 'Import design', exact: true })).toHaveCount(0);
    await expect(exportOptions).toBeFocused();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1,
      ),
    ).toBe(true);
  });
}

test('legacy JSON needs explicit migration and preserves editable content through a fresh-context round trip without changing Current', async ({
  page,
  browser,
  baseURL,
}) => {
  test.setTimeout(60_000);
  const baseline = 'cee33654a26bb10e3ad020e62f75e2c4756d337b';
  const legacyBaseline = '69a17774178de752f59305330ba05a3a8ec08a8a';
  await openStudio(page);
  const current = await exportDocument(page);
  expect(current.baseline).toBe(baseline);
  expect(current.overrides).toEqual({});
  const legacy: DesignDocument = {
    ...current,
    name: 'Legacy Recorder layout',
    baseline: legacyBaseline,
    overrides: {
      'recorder.record-button': { text: 'Legacy capture' },
      'recorder.transport': { style: { gap: 28 } },
    },
    globals: { ...current.globals, accent: 'violet', width: 1000, height: 720 },
  };

  await studioAction(page, 'Import');
  await page.getByLabel('Experiment JSON', { exact: true }).fill(JSON.stringify(legacy));
  await page.getByRole('button', { name: 'Apply import', exact: true }).click();
  const migration = page.getByRole('status', { name: 'Baseline migration', exact: true });
  await expect(migration).toContainText('Legacy Recorder layout');
  await expect(page.getByRole('button', { name: 'Legacy capture', exact: true })).toHaveCount(0);
  await migration.getByRole('button', { name: 'Update & open', exact: true }).click();
  await expect(migration).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Legacy capture', exact: true })).toBeVisible();
  await layer(page, 'RecordTransportDock').click();
  await expect(page.getByLabel('Gap', { exact: true })).toHaveValue('28');
  const migrated = await exportDocument(page);
  expect(migrated.baseline).toBe(baseline);
  expect(migrated.originBaseline).toBe(legacyBaseline);
  expect(migrated.overrides).toEqual(legacy.overrides);
  expect(migrated.globals).toEqual(legacy.globals);
  expect(migrated.scene).toEqual(current.scene);
  expect(migrated.sources?.['recorder.record-button'].source).toBe(
    'app/quick/ExoSnap/Quick/RecordSplitButton.qml',
  );

  await workspaces(page).getByRole('button', { name: 'Current', exact: true }).click();
  const originalCurrent = await exportDocument(page);
  expect(originalCurrent.baseline).toBe(baseline);
  expect(originalCurrent.originBaseline).toBeUndefined();
  expect(originalCurrent.overrides).toEqual({});
  expect(originalCurrent.globals).toEqual(current.globals);
  await expect(page.getByRole('button', { name: 'Legacy capture', exact: true })).toHaveCount(0);

  const cleanContext = await browser.newContext({
    baseURL,
    viewport: { width: 1600, height: 1100 },
  });
  try {
    const clean = await cleanContext.newPage();
    await openStudio(clean);
    await expect(clean.getByRole('button', { name: 'Reopen Lab draft', exact: true })).toHaveCount(
      0,
    );
    await studioAction(clean, 'Import');
    await clean.getByLabel('Experiment JSON', { exact: true }).fill(JSON.stringify(migrated));
    await clean.getByRole('button', { name: 'Apply import', exact: true }).click();
    await expect(
      clean.getByRole('status', { name: 'Baseline migration', exact: true }),
    ).toHaveCount(0);
    await expect(clean.getByRole('button', { name: 'Legacy capture', exact: true })).toBeVisible();
    await editMode(clean);
    await layer(clean, 'RecordTransportDock').click();
    await expect(clean.getByLabel('Gap', { exact: true })).toHaveValue('28');
    await layer(clean, 'RecordButton').click();
    await expect(clean.getByLabel('Layer text', { exact: true })).toHaveValue('Legacy capture');
    expect(await exportDocument(clean)).toEqual(migrated);

    await field(clean, 'Layer text', 'Continued legacy draft');
    await expect(
      clean.getByRole('button', { name: 'Continued legacy draft', exact: true }),
    ).toBeVisible();
    await clean.getByRole('button', { name: '↶ Undo', exact: true }).click();
    await expect(clean.getByRole('button', { name: 'Legacy capture', exact: true })).toBeVisible();
    expect(await exportDocument(clean)).toEqual(migrated);
    await workspaces(clean).getByRole('button', { name: 'Current', exact: true }).click();
    const cleanCurrent = await exportDocument(clean);
    expect(cleanCurrent.baseline).toBe(baseline);
    expect(cleanCurrent.originBaseline).toBeUndefined();
    expect(cleanCurrent.overrides).toEqual({});
    expect(cleanCurrent.globals).toEqual(current.globals);
    await expect(clean.getByRole('button', { name: 'Legacy capture', exact: true })).toHaveCount(0);
  } finally {
    await cleanContext.close();
  }
});

test('an unsupported saved draft stays protected and can be downloaded byte-for-byte before working separately', async ({
  page,
}) => {
  await openStudio(page);
  const original =
    ' \n{"format":"exosnap.design-experiment","version":99,"name":"Future draft – keep exact bytes"}\n';
  const key = 'exosnap-design:v1:draft:windows-application--live';
  await page.evaluate(
    async ({ key, original }) => {
      await new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('keyval-store');
        request.onupgradeneeded = () => request.result.createObjectStore('keyval');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('keyval', 'readwrite');
          transaction.objectStore('keyval').put(original, key);
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.onerror = () => {
            database.close();
            reject(transaction.error);
          };
        };
      });
    },
    { key, original },
  );
  await page.reload();
  await editMode(page);
  await expect(page.locator('.studio-draft-status')).toContainText('Saved draft is protected');
  const pending = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Download original draft', exact: true }).click();
  const downloaded = await pending;
  const path = await downloaded.path();
  expect(path).not.toBeNull();
  expect((await readFile(path!)).toString('utf8')).toBe(original);

  await layer(page, 'RecordButton').click();
  await field(page, 'Layer text', 'Preserved separately');
  await field(page, 'Experiment name', 'Separate recoverable design');
  await page.getByRole('button', { name: 'Save experiment', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status', exact: true })).toContainText(
    'Named experiment saved',
  );
  await expect(page.locator('.studio-draft-status')).toContainText('Saved draft is protected');
  const retained = await page.evaluate(async (key) => {
    return new Promise<unknown>((resolve, reject) => {
      const request = indexedDB.open('keyval-store');
      request.onerror = () => reject(request.error);
      request.onsuccess = () => {
        const database = request.result;
        const read = database.transaction('keyval').objectStore('keyval').get(key);
        read.onsuccess = () => {
          database.close();
          resolve(read.result);
        };
        read.onerror = () => {
          database.close();
          reject(read.error);
        };
      };
    });
  }, key);
  expect(retained).toBe(original);
  await page.reload();
  await editMode(page);
  await page
    .getByLabel('Open saved experiment', { exact: true })
    .selectOption({ label: 'Separate recoverable design' });
  await expect(
    page.getByRole('button', { name: 'Preserved separately', exact: true }),
  ).toBeVisible();
  await workspaces(page).getByRole('button', { name: 'Current', exact: true }).click();
  expect((await exportDocument(page)).overrides).toEqual({});
});
