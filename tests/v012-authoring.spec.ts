import { readFile, writeFile } from 'node:fs/promises';
import axe from 'axe-core';
import { expect, test, type Page, type TestInfo } from '@playwright/test';
import type { DesignDocument } from '../src/inspector/types';
import { editMode, setView, studioAction } from './studio-toolbar';
import { openDevelopmentTarget } from './v012-helpers';

const baseline = 'cee33654a26bb10e3ad020e62f75e2c4756d337b';
const DEVELOPMENT_REFERENCE = {
  version: '0.12',
  sourceCommit: '6eeebec5f805cac09e342285cc8f029ba61b2c6c',
};
const workspace = (page: Page) =>
  page.getByRole('group', { name: 'Design workspace', exact: true });
const chooser = (page: Page) => page.getByLabel('Open saved target', { exact: true });

async function download(page: Page, action: string) {
  const pending = page.waitForEvent('download');
  await studioAction(page, action);
  const path = await (await pending).path();
  if (!path) throw new Error('The requested portable artifact is unavailable.');
  return readFile(path);
}

async function exported(page: Page): Promise<DesignDocument> {
  return JSON.parse((await download(page, 'Export JSON')).toString('utf8'));
}

function bundleFiles(archive: Buffer) {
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

for (const width of [1440, 390]) {
  test(`prerequisite Target bundles preserve saved logical dimensions at ${width}px`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height: 900 });
    await openDevelopmentTarget(page, 'setup', 'v012-install-prerequisite');
    const builtin = bundleFiles(await download(page, 'Export target bundle'));
    const document = JSON.parse(builtin.get('design.json')!.toString('utf8')) as DesignDocument;
    const png = builtin.get('screenshot.png')!;
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
      document.globals.width,
      document.globals.height,
    ]);
    expect(document.globals).toMatchObject({ width: 480, height: 360 });

    const custom = {
      ...document,
      name: 'Custom prerequisite canvas',
      globals: { ...document.globals, width: 640, height: 420, locale: 'en' },
    };
    await page.getByRole('button', { name: 'Open target in Lab', exact: true }).click();
    await studioAction(page, 'Import');
    await page.getByLabel('Experiment JSON', { exact: true }).fill(JSON.stringify(custom));
    await page.getByRole('button', { name: 'Apply import', exact: true }).click();
    if (width <= 900) {
      await page.getByRole('button', { name: 'View settings', exact: true }).click();
      await page
        .getByRole('group', { name: 'Editing panels', exact: true })
        .getByRole('button', { name: 'Layers', exact: true })
        .click();
      await page.keyboard.press('Escape');
    }
    await page.getByRole('button', { name: 'Save as Target', exact: true }).click();
    await expect(page.getByRole('status', { name: 'Studio status', exact: true })).toContainText(
      'Target saved',
    );
    await workspace(page).getByRole('button', { name: 'Targets', exact: true }).click();
    await chooser(page).selectOption({ label: 'Custom prerequisite canvas · setup' });
    const proposed = await exported(page);
    expect(proposed.globals).toMatchObject({ width: 640, height: 420, locale: 'en' });
    const files = bundleFiles(await download(page, 'Export target bundle'));
    expect(JSON.parse(files.get('design.json')!.toString('utf8'))).toEqual(proposed);
    const customPng = files.get('screenshot.png')!;
    expect([customPng.readUInt32BE(16), customPng.readUInt32BE(20)]).toEqual([640, 420]);
    expect(files.get('Design.tsx')!.toString('utf8')).toContain('"width": 640');
    expect(files.get('Design.tsx')!.toString('utf8')).toContain('"height": 420');
    expect(files.get('HANDOFF.md')!.toString('utf8')).toContain('640 × 420 px');
  });
}

async function capture(page: Page, info: TestInfo, name: string, viewportOnly = false) {
  const path = info.outputPath(name + '.png');
  if (viewportOnly)
    await page.getByTestId('desktop-viewport').screenshot({ path, animations: 'disabled' });
  else await page.screenshot({ path, animations: 'disabled', fullPage: true });
  await info.attach(name, { path, contentType: 'image/png' });
}

test('Current retains the released default composition and carries no development identity', async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto('studio/');
  await expect(page.getByTestId('desktop-viewport')).toBeVisible();
  await page.evaluate(() => window.document.fonts.ready);
  await capture(page, info, 'review-v012-current-retained');
  const document = await exported(page);
  expect(document.baseline).toBe(baseline);
  expect(document.development).toBeUndefined();
  expect(document.target).toBeUndefined();
  expect(document.overrides).toEqual({});
  expect(document.scene).toEqual({ surface: 'record', scenario: 'ready' });
});

// Chromium silently throttles a frame after 10 downloads within one second.
// Keep each isolated page below that burst limit without pacing the test.
for (const [group, start] of [0, 9, 18].entries()) {
  test(`all bundled development states render their registered surface and retain separate source identity (group ${group + 1}/3)`, async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on('pageerror', (error) => errors.push(error.message));
    await openDevelopmentTarget(page, 'setup', 'v012-install');
    const targets = await chooser(page)
      .locator('option[value^="builtin:"]')
      .evaluateAll((options) => options.map((option) => (option as HTMLOptionElement).value));
    expect(targets).toHaveLength(26);
    for (const target of targets.slice(start, start + 9)) {
      const [, surface, scenario] = target.split(':');
      const scene = { surface, scenario };
      await chooser(page).selectOption(target);
      await expect(page.getByText('v0.12 development', { exact: true })).toBeVisible();
      const id = scene.surface === 'edit' ? 'editor.workspace' : `${scene.surface}.root`;
      await expect(page.locator(`[data-editable-id="${id}"]`)).toBeVisible();
      const document = await exported(page);
      expect(document.scene).toEqual({ surface: scene.surface, scenario: scene.scenario });
      expect(document.baseline).toBe(baseline);
      expect(document.development).toEqual(DEVELOPMENT_REFERENCE);
      expect(document.target?.status).toBe('proposed');
      expect(document.target?.approvedBy).toBeUndefined();
      expect(document.sources?.[id]?.source).toBeTruthy();
    }
    expect(errors).toEqual([]);
  });
}

test('development authoring preserves an earlier Lab experiment, makes scenes undoable and exports a portable proposed snapshot', async ({
  page,
}, info) => {
  test.setTimeout(90_000);
  await page.goto('studio/');
  await setView(page, 'Studio locale', 'en');
  await editMode(page);
  await page.getByRole('treeitem', { name: 'RecordButton', exact: true }).click();
  await page.getByLabel('Layer text', { exact: true }).fill('Preserved capture action');
  await page.getByLabel('Layer text', { exact: true }).press('Tab');
  await page.getByLabel('Experiment name', { exact: true }).fill('Before v0.12');
  await workspace(page).getByRole('button', { name: 'Targets', exact: true }).click();
  await chooser(page).selectOption('builtin:setup:v012-install');
  await page.getByRole('button', { name: 'Target options', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Record approval…', exact: true })).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Delete target', exact: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Target options', exact: true }).click();
  await page.getByRole('button', { name: 'Open target in Lab', exact: true }).click();
  await expect(page.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'lab');
  await setView(page, 'Studio locale', 'en');
  await page.getByLabel('Product scenario', { exact: true }).selectOption('v012-install-machine');
  expect((await exported(page)).scene?.scenario).toBe('v012-install-machine');
  await page.getByRole('button', { name: '↶ Undo', exact: true }).click();
  expect((await exported(page)).scene?.scenario).toBe('v012-install');
  await page.getByRole('button', { name: '↷ Redo', exact: true }).click();
  expect((await exported(page)).scene?.scenario).toBe('v012-install-machine');
  await page.getByLabel('Experiment name', { exact: true }).fill('Review machine installation');
  await page.getByRole('button', { name: 'Save as Target', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status', exact: true })).toContainText(
    'Target saved',
  );
  await workspace(page).getByRole('button', { name: 'Targets', exact: true }).click();
  await chooser(page).selectOption({ label: 'Review machine installation · setup' });
  const proposed = await exported(page);
  expect(proposed.development).toEqual(DEVELOPMENT_REFERENCE);
  expect(proposed.target?.status).toBe('proposed');
  expect(proposed.target?.approvedBy).toBeUndefined();
  const archive = await download(page, 'Export target bundle');
  const files = bundleFiles(archive);
  expect([...files.keys()].sort()).toEqual([
    'Design.tsx',
    'HANDOFF.md',
    'design.json',
    'screenshot.png',
  ]);
  expect(JSON.parse(files.get('design.json')!.toString('utf8'))).toEqual(proposed);
  expect(files.get('HANDOFF.md')!.toString('utf8')).toContain(DEVELOPMENT_REFERENCE.sourceCommit);
  expect(files.get('HANDOFF.md')!.toString('utf8')).toContain(baseline);
  expect(files.get('Design.tsx')!.toString('utf8')).toContain(
    'Development reference: ExoSnap v0.12',
  );
  expect(files.get('Design.tsx')!.toString('utf8')).toContain('v012-install-machine');
  const png = files.get('screenshot.png')!;
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([480, 300]);
  await writeFile(info.outputPath('review-v012-target-export.png'), png);
  const archivePath = info.outputPath('v012-target-bundle.zip');
  await writeFile(archivePath, archive);
  await info.attach('Portable proposed Target', {
    path: archivePath,
    contentType: 'application/zip',
  });
  await capture(page, info, 'review-v012-target');

  await page.reload();
  await workspace(page).getByRole('button', { name: 'Targets', exact: true }).click();
  await chooser(page).selectOption({ label: 'Review machine installation · setup' });
  expect(await exported(page)).toEqual(proposed);
  await page.getByRole('button', { name: 'Open target in Lab', exact: true }).click();
  await studioAction(page, 'Import');
  await page.getByLabel('Experiment JSON', { exact: true }).fill(
    JSON.stringify({
      ...proposed,
      development: { ...proposed.development, sourceCommit: '0'.repeat(40) },
    }),
  );
  await page.getByRole('button', { name: 'Apply import', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status', exact: true })).toContainText(
    'Unsupported development reference',
  );
  await page
    .getByRole('group', { name: 'Import design', exact: true })
    .getByRole('button', { name: 'Cancel', exact: true })
    .click();
  expect((await exported(page)).development).toEqual(DEVELOPMENT_REFERENCE);
  await page
    .getByLabel('Open saved experiment', { exact: true })
    .selectOption({ label: 'Before v0.12' });
  await expect(
    page.getByRole('button', { name: 'Preserved capture action', exact: true }),
  ).toBeVisible();
  const prior = await exported(page);
  expect(prior.development).toBeUndefined();
  expect(prior.overrides['recorder.record-button'].text).toBe('Preserved capture action');

  await workspace(page).getByRole('button', { name: 'Current', exact: true }).click();
  await page.getByLabel('Product surface', { exact: true }).selectOption('setup');
  await setView(page, 'Studio locale', 'en');
  const current = await exported(page);
  expect(current.baseline).toBe(baseline);
  expect(current.development).toBeUndefined();
  expect(current.target).toBeUndefined();
  expect(current.overrides).toEqual({});
  await expect(page.getByText('C:\\Program Files\\ExoSnap', { exact: true })).toBeVisible();
  await expect(page.getByText('v0.12 development', { exact: true })).toHaveCount(0);
});

for (const width of [1440, 900, 390]) {
  test(`development catalog and keyboard authoring remain usable at ${width}px`, async ({
    page,
  }, info) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('studio/');
    await workspace(page).getByRole('button', { name: 'Targets', exact: true }).press('Enter');
    await expect(
      page.getByRole('heading', { name: 'v0.12 design targets', exact: true }),
    ).toBeVisible();
    await capture(page, info, `review-v012-catalog-${width}`);
    await chooser(page).selectOption('builtin:setup:v012-install');
    await page.getByRole('button', { name: 'Open target in Lab', exact: true }).press('Enter');
    if (width <= 900) {
      await page.getByRole('button', { name: 'View settings', exact: true }).click();
      const panelBounds = await page
        .getByRole('group', { name: 'View settings', exact: true })
        .boundingBox();
      expect(panelBounds).not.toBeNull();
      expect(panelBounds!.x).toBeGreaterThanOrEqual(0);
      expect(panelBounds!.x + panelBounds!.width).toBeLessThanOrEqual(width);
      await page
        .getByRole('group', { name: 'Editing panels', exact: true })
        .getByRole('button', { name: 'Layers', exact: true })
        .click();
      await page.getByRole('button', { name: 'View settings', exact: true }).click();
    }
    const tree = page.getByRole('tree', { name: 'Editable layers', exact: true });
    const first = tree.getByRole('treeitem').first();
    await first.focus();
    await first.press('ArrowDown');
    const selected = tree.getByRole('treeitem').nth(1);
    await expect(selected).toBeFocused();
    await expect(tree).toBeVisible();
    await selected.press('Enter');
    await expect(
      page.getByRole('complementary', { name: 'Design inspector', exact: true }),
    ).toBeVisible();
    if (width <= 900) {
      await expect(tree).toHaveCount(0);
      expect(
        await page
          .getByRole('complementary', { name: 'Design inspector', exact: true })
          .evaluate((node) => node.contains(document.activeElement)),
      ).toBe(true);
    }
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth),
    ).toBe(true);
    await capture(page, info, `review-v012-authoring-${width}`);
  });
}

for (const theme of ['dark', 'light']) {
  for (const [surface, scenario, locale = 'en'] of [
    ['diagnostics', 'v012-companion-off'],
    ['diagnostics', 'v012-companion-running'],
    ['setup', 'v012-install-prerequisite'],
    ['setup', 'v012-manage'],
    ['recovery', 'v012-recovery-failed'],
    ['edit', 'v012-project-missing'],
    ['edit', 'v012-project-conflict'],
    ['edit', 'v012-project-save-failed'],
    ['recovery', 'v012-recording-recovery', 'de'],
    ['recovery', 'v012-recovery-failed', 'de'],
    ['recovery', 'v012-recovery-cancelled', 'de'],
  ]) {
    test(`development ${surface}/${scenario} and authoring pass whole-document accessibility in ${theme}/${locale}`, async ({
      page,
    }, info) => {
      await openDevelopmentTarget(page, surface, scenario);
      for (const phase of ['target', 'authoring']) {
        if (phase === 'authoring')
          await page.getByRole('button', { name: 'Open target in Lab', exact: true }).click();
        await setView(page, 'Studio theme', theme);
        await setView(page, 'Studio locale', locale);
        if (phase === 'authoring' && surface === 'diagnostics') {
          await studioAction(page, 'Import');
          await expect(page.getByLabel('Choose a design JSON file', { exact: true })).toBeVisible();
        }
        if (surface === 'recovery') {
          const finish = page.getByRole('button', { name: /Finish saving/ }).first();
          const germanFinish = page.getByRole('button').filter({ hasText: 'Abschließen' }).first();
          if (locale === 'de')
            await expect(germanFinish).toHaveAccessibleName(/^Abschließen: .+\.(mkv|mp4)$/);
          await (locale === 'de' ? germanFinish : finish).hover();
        }
        if (scenario === 'v012-install-prerequisite')
          await page.getByRole('button', { name: 'Install', exact: true }).hover();
        const appearance = await page.getByTestId('desktop-viewport').evaluate((node) => ({
          theme: node.closest('.exo-theme')?.getAttribute('data-theme'),
          locale: node.closest('.exo-theme')?.getAttribute('lang'),
        }));
        expect(appearance).toEqual({ theme, locale });
        await page.evaluate(() => window.document.fonts.ready);
        await page.addScriptTag({ content: axe.source });
        const result = await page.evaluate(async () => {
          const engine = (window as typeof window & { axe: typeof axe }).axe;
          const scan = await engine.run(document);
          return {
            violations: scan.violations,
            incomplete: scan.incomplete,
            engine: scan.testEngine,
            environment: scan.testEnvironment,
          };
        });
        await info.attach(`axe-v012-${surface}-${theme}-${phase}.json`, {
          body: JSON.stringify({ appearance, phase, ...result }, null, 2),
          contentType: 'application/json',
        });
        expect(result.violations, JSON.stringify({ phase, ...result }, null, 2)).toEqual([]);
      }
    });
  }
}

test('recording recovery cancellation waits for worker settlement and retry removes only the completed candidate', async ({
  page,
}, info) => {
  await page.clock.install({ time: new Date('2026-12-02T12:00:00Z') });
  await openDevelopmentTarget(page, 'recovery', 'v012-recording-recovery');
  await page.clock.pauseAt(new Date('2026-12-02T13:00:00Z'));
  const rows = page.getByRole('region', { name: /Interrupted recording/ });
  const first = rows.first();
  await first.getByRole('button', { name: /Finish saving/ }).press('Enter');
  await first.getByRole('button', { name: 'Cancel', exact: true }).press('Enter');
  await expect(page.getByRole('button', { name: 'Decide later', exact: true })).toBeDisabled();
  await expect(first.getByRole('progressbar')).toBeVisible();
  await page.clock.runFor(400);
  await expect(rows).toHaveCount(2);
  await expect(first.getByRole('status')).toHaveText('Cancelled');
  await expect(first.getByRole('alert')).toHaveCount(0);
  await capture(page, info, 'review-v012-recording-cancelled', true);
  await first.getByRole('button', { name: /Finish saving/ }).press('Enter');
  await page.clock.runFor(2000);
  await expect(rows).toHaveCount(1);
  await expect(rows.first()).toContainText('Clip 2026-08-09');
  await expect(rows.getByRole('button', { name: /Continue recording/ })).toHaveCount(0);
});

test('closing a development application stops optional diagnostics before reopening', async ({
  page,
}) => {
  await page.clock.install({ time: new Date('2026-12-02T12:00:00Z') });
  await openDevelopmentTarget(page, 'diagnostics', 'v012-companion-running');
  await page.clock.pauseAt(new Date('2026-12-02T13:00:00Z'));
  await page.getByRole('button', { name: 'Close window', exact: true }).click();
  await page.clock.runFor(600);
  await page.getByRole('button', { name: 'Open ExoSnap', exact: true }).click();
  const toggle = page.getByRole('switch', { name: 'In-depth diagnostics', exact: true });
  await expect(toggle).not.toBeChecked();
  await expect(page.getByRole('region', { name: 'Measurement sources', exact: true })).toHaveCount(
    0,
  );
  await toggle.click();
  await expect(page.locator('[data-measurement-source="dpc-isr"]')).toContainText('Starting');
  await page.clock.runFor(600);
  await expect(page.locator('[data-measurement-source="dpc-isr"]')).toContainText('Waiting');
  await page.clock.runFor(600);
  await expect(page.locator('[data-measurement-source="dpc-isr"]')).toContainText('Measuring');
});

test('failed recording recovery retains its cause and original candidate through retry and deliberate deletion', async ({
  page,
}, info) => {
  await page.clock.install({ time: new Date('2026-12-02T12:00:00Z') });
  await openDevelopmentTarget(page, 'recovery', 'v012-recovery-failed');
  await page.clock.pauseAt(new Date('2026-12-02T13:00:00Z'));
  const rows = page.getByRole('region', { name: /Interrupted recording/ });
  const first = rows.first();
  await expect(first.getByRole('alert')).toContainText('original data is retained');
  await first.getByRole('button', { name: /Finish saving/ }).click();
  await page.clock.runFor(2000);
  await expect(rows).toHaveCount(2);
  await expect(first.getByRole('alert')).toContainText('could not be saved');
  await capture(page, info, 'review-v012-recording-failed', true);
  await first.getByRole('button', { name: /^Delete / }).press('Enter');
  await expect(rows).toHaveCount(2);
  await first.getByRole('button', { name: /^Confirm deleting / }).press('Enter');
  await expect(rows).toHaveCount(1);
});
