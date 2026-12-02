import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import type { DesignDocument } from '../src/inspector/types';
import { editMode, setView, studioAction } from './studio-toolbar';

test.use({ viewport: { width: 1440, height: 1000 } });

const draftKey = 'exosnap-design:v1:draft:windows-application--live';
const targetsKey = 'exosnap-design:v1:targets';
const releasedBaseline = 'cee33654a26bb10e3ad020e62f75e2c4756d337b';
const historicalBaseline = '69a17774178de752f59305330ba05a3a8ec08a8a';
const modes = (page: Page) => page.getByRole('group', { name: 'Design workspace', exact: true });
const recordButton = (page: Page) =>
  page.locator('[data-editable-id="recorder.record-button"] button');
const recordActions = (page: Page) => page.locator('[data-editable-id="recorder.actions"]');

async function attachDocumentEvidence(info: TestInfo, name: string, value: unknown) {
  const path = info.outputPath(name);
  await writeFile(path, JSON.stringify(value, null, 2));
  await info.attach(name, { path, contentType: 'application/json' });
}

async function downloadedText(page: Page, action: () => Promise<unknown>) {
  const pending = page.waitForEvent('download');
  await action();
  const path = await (await pending).path();
  if (!path) throw new Error('The downloaded document is unavailable.');
  return readFile(path, 'utf8');
}
async function exportDocument(page: Page): Promise<DesignDocument> {
  return JSON.parse(await downloadedText(page, () => studioAction(page, 'Export JSON')));
}
async function readStored<T>(page: Page, key: string): Promise<T | undefined> {
  return page.evaluate(
    async (key) =>
      new Promise<T | undefined>((resolve, reject) => {
        const request = indexedDB.open('keyval-store');
        request.onerror = () => reject(request.error);
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('keyval');
          transaction.oncomplete = () => database.close();
          const get = transaction.objectStore('keyval').get(key);
          get.onsuccess = () => resolve(get.result as T | undefined);
          get.onerror = () => reject(get.error);
        };
      }),
    key,
  );
}
async function writeStoredDraft(page: Page, raw: string) {
  await page.evaluate(
    async ({ key, raw }) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('keyval-store');
        request.onerror = () => reject(request.error);
        request.onupgradeneeded = () => {
          if (!request.result.objectStoreNames.contains('keyval'))
            request.result.createObjectStore('keyval');
        };
        request.onsuccess = () => {
          const database = request.result;
          const transaction = database.transaction('keyval', 'readwrite');
          transaction.objectStore('keyval').put(raw, key);
          transaction.oncomplete = () => {
            database.close();
            resolve();
          };
          transaction.onerror = () => {
            database.close();
            reject(transaction.error);
          };
        };
      }),
    { key: draftKey, raw },
  );
}
async function storedDraft(page: Page): Promise<DesignDocument | undefined> {
  const raw = await readStored<string>(page, draftKey);
  return raw === undefined ? undefined : JSON.parse(raw);
}
async function changeLabel(page: Page, text: string) {
  await page.getByRole('treeitem', { name: /RecordButton/ }).click();
  await page.getByLabel('Layer text', { exact: true }).fill(text);
  await page.getByLabel('Layer text', { exact: true }).press('Tab');
}
async function changeGap(page: Page, gap: string) {
  await page.getByRole('treeitem', { name: /RecordActions/ }).click();
  await page.getByRole('textbox', { name: 'Gap', exact: true }).fill(gap);
  await page.getByRole('textbox', { name: 'Gap', exact: true }).press('Tab');
}
async function openImport(page: Page, document: unknown) {
  await studioAction(page, 'Import');
  const dialog = page.getByRole('group', { name: 'Import design', exact: true });
  await expect(dialog.getByLabel('Experiment JSON')).toBeFocused();
  await dialog.getByLabel('Experiment JSON').fill(JSON.stringify(document));
  await dialog.getByRole('button', { name: 'Apply import', exact: true }).click();
}
async function startLab(page: Page, name: string, label: string, gap: string) {
  await page.goto('studio/');
  await setView(page, 'Studio locale', 'en');
  await editMode(page);
  await changeLabel(page, label);
  await changeGap(page, gap);
  await page.getByLabel('Experiment name').fill(name);
  await page.getByLabel('Experiment name').press('Tab');
}

test('approved Target JSON stays immutable while Lab continues, preview runs and a same-name proposal is saved', async ({
  page,
}, testInfo) => {
  test.setTimeout(90_000);
  await startLab(page, 'Synthetic reviewed Recorder', 'Reviewed capture', '16');
  await expect(recordButton(page)).toHaveText('Reviewed capture');
  await expect(recordActions(page)).toHaveCSS('gap', '16px');
  await page.getByRole('button', { name: 'Save as Target', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status' })).toContainText('Target saved');

  await changeLabel(page, 'Continue in Lab');
  await changeGap(page, '32');
  const lab = await exportDocument(page);
  await expect.poll(() => storedDraft(page)).toEqual(lab);
  await modes(page).getByRole('button', { name: 'Targets', exact: true }).click();
  await expect(recordButton(page)).toHaveText('Reviewed capture');
  await expect(recordActions(page)).toHaveCSS('gap', '16px');
  await expect(page.getByLabel('Target review state')).toHaveText('Proposed');
  const proposed = await exportDocument(page);
  expect(proposed.target).toEqual({
    status: 'proposed',
    originName: 'Synthetic reviewed Recorder',
    intent: '',
    acceptanceCriteria: [],
  });

  await page.getByRole('button', { name: 'Target options', exact: true }).click();
  await page.getByRole('button', { name: 'Record approval…', exact: true }).click();
  const approval = page.getByRole('dialog', { name: 'Approve Target', exact: true });
  await approval.getByLabel('Approving maintainer').fill('Synthetic browser fixture');
  await approval.getByRole('button', { name: 'Approve snapshot', exact: true }).click();
  await expect(page.getByLabel('Target review state')).toHaveText('Approved');
  const approved = await exportDocument(page);
  expect(approved).toEqual({
    ...proposed,
    target: { ...proposed.target, status: 'approved', approvedBy: 'Synthetic browser fixture' },
  });

  // These are simulated product events. The assertions compare portable documents exactly.
  await recordButton(page).click();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Settings', exact: true }).click();
  expect(await exportDocument(page)).toEqual(approved);

  await modes(page).getByRole('button', { name: 'Lab', exact: true }).click();
  await expect(recordButton(page)).toHaveText('Continue in Lab');
  await expect(recordActions(page)).toHaveCSS('gap', '32px');
  expect(await exportDocument(page)).toEqual(lab);
  await page.getByRole('button', { name: 'Save as Target', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status' })).toContainText('Target saved');
  await modes(page).getByRole('button', { name: 'Targets', exact: true }).click();
  await expect(page.getByLabel('Target review state')).toHaveText('Proposed');
  const second = await exportDocument(page);
  expect(second.name).toBe('Synthetic reviewed Recorder (2)');
  expect(second.overrides).toEqual(lab.overrides);
  await page
    .getByLabel('Open saved target')
    .selectOption({ label: 'Synthetic reviewed Recorder · record' });
  await expect(page.getByLabel('Target review state')).toHaveText('Approved');
  expect(await exportDocument(page)).toEqual(approved);
  const saved = await readStored<{ document: DesignDocument }[]>(page, targetsKey);
  expect(saved?.map((record) => record.document)).toEqual([approved, second]);

  await attachDocumentEvidence(testInfo, 'independent-target-documents.json', {
    fixture:
      'Synthetic browser test. Approval exercises local review-state persistence; it does not establish native visual acceptance.',
    approved,
    continuingLab: lab,
    newProposal: second,
  });
});

test('Lab reload and a fresh browser context preserve the exact exported v1 document and its working handlers', async ({
  page,
  browser,
}, testInfo) => {
  test.setTimeout(90_000);
  await startLab(page, 'Portable Recorder', 'Portable capture', '24');
  await setView(page, 'Studio theme', 'light');
  await setView(page, 'Window width', '1000', 'fill');
  await setView(page, 'Window height', '720', 'fill');
  const exported = await exportDocument(page);
  await expect.poll(() => storedDraft(page)).toEqual(exported);
  const url = page.url();
  await page.reload();
  await expect(page.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'current');
  await expect(recordButton(page)).not.toHaveText('Portable capture');
  await page.getByRole('button', { name: 'Reopen Lab draft', exact: true }).click();
  await expect(recordButton(page)).toHaveText('Portable capture');
  expect(await exportDocument(page)).toEqual(exported);

  const freshContext = await browser.newContext({ viewport: { width: 1440, height: 1000 } });
  try {
    const fresh = await freshContext.newPage();
    await fresh.goto(url);
    await expect(fresh.getByRole('button', { name: 'Open in Lab', exact: true })).toBeVisible();
    expect(await readStored(fresh, draftKey)).toBeUndefined();
    await openImport(fresh, exported);
    await expect(fresh.getByRole('group', { name: 'Import design' })).toHaveCount(0);
    await expect(recordButton(fresh)).toHaveText('Portable capture');
    await expect(recordActions(fresh)).toHaveCSS('gap', '24px');
    await expect(fresh.getByTestId('desktop-viewport')).toHaveCSS('width', '1000px');
    await expect(fresh.getByTestId('desktop-viewport')).toHaveCSS('height', '720px');
    expect(await exportDocument(fresh)).toEqual(exported);
    await expect.poll(() => storedDraft(fresh)).toEqual(exported);
    await editMode(fresh, false);
    await recordButton(fresh).click();
    await expect(fresh.getByRole('button', { name: 'Stop', exact: true })).toBeVisible();
    // At a logical width of 1000 px, native Pause is in the transport's overflow menu.
    await fresh.getByRole('button', { name: 'More recording actions', exact: true }).click();
    await fresh.getByRole('menuitem', { name: 'Pause', exact: true }).click();
    await expect(fresh.getByRole('button', { name: 'Resume', exact: true })).toBeVisible();
    expect(await exportDocument(fresh)).toEqual(exported);
  } finally {
    await freshContext.close();
  }
  await attachDocumentEvidence(testInfo, 'portable-recorder.json', exported);
});

test('legacy v1 imports preserve frame overrides and require explicit baseline migration before rendering', async ({
  page,
}, testInfo) => {
  await page.goto('studio/');
  await setView(page, 'Studio locale', 'en');
  const legacy = await exportDocument(page);
  legacy.name = 'Historical Recorder';
  legacy.baseline = historicalBaseline;
  delete legacy.composition;
  delete legacy.sources;
  legacy.overrides = {
    'recorder.record-button': {
      text: 'Historical capture',
      style: { paddingLeft: 18 },
      props: { variant: 'primary', checked: true },
    },
  };
  await openImport(page, legacy);
  const migration = page.getByRole('status', { name: 'Baseline migration', exact: true });
  await expect(migration).toBeVisible();
  await expect(recordButton(page)).not.toHaveText('Historical capture');
  await migration.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByTestId('studio-editor')).toHaveAttribute('data-workspace', 'current');
  await openImport(page, legacy);
  await migration.getByRole('button', { name: 'Update & open', exact: true }).click();
  await expect(recordButton(page)).toHaveText('Historical capture');
  await expect(page.locator('[data-editable-id="recorder.record-button"]')).toHaveCSS(
    'padding-left',
    '18px',
  );
  const migrated = await exportDocument(page);
  const { sources, ...authored } = migrated;
  expect(authored).toEqual({
    ...legacy,
    baseline: releasedBaseline,
    originBaseline: historicalBaseline,
    composition: 'product',
  });
  expect(sources?.['recorder.record-button'].source).toBe(
    'app/quick/ExoSnap/Quick/RecordSplitButton.qml',
  );
  await expect.poll(() => storedDraft(page)).toEqual(migrated);
  await page.reload();
  await expect(recordButton(page)).not.toHaveText('Historical capture');
  await page.getByRole('button', { name: 'Reopen Lab draft', exact: true }).click();
  await expect(recordButton(page)).toHaveText('Historical capture');
  expect(await exportDocument(page)).toEqual(migrated);
  await attachDocumentEvidence(testInfo, 'migrated-legacy-document.json', migrated);
});

test('unsupported saved draft bytes survive editing and named saving until explicit recovery replacement', async ({
  page,
}, testInfo) => {
  await page.goto('studio/');
  const baseline = await exportDocument(page);
  const original = `${JSON.stringify({ ...baseline, version: 2, name: 'Keep future draft' }, null, 2)}\n`;
  await writeStoredDraft(page, original);
  await page.reload();
  await editMode(page);
  const recovery = page.locator('.studio-recovery-help');
  await expect(page.locator('.studio-draft-status')).toContainText('Saved draft is protected');
  await expect(recovery).toBeVisible();
  await page.getByLabel('Experiment name').fill('Separate recovered work');
  await page.getByLabel('Experiment name').press('Tab');
  await page.getByRole('button', { name: 'Save experiment', exact: true }).click();
  await expect(page.getByRole('status', { name: 'Studio status' })).toContainText(
    'Named experiment saved',
  );
  await expect(page.locator('.studio-draft-status')).toContainText('Saved draft is protected');
  // Cross the real 450 ms autosave boundary; an immediate read could miss destructive writes.
  await page.waitForTimeout(600);
  expect(await readStored(page, draftKey)).toBe(original);
  const recovered = await downloadedText(page, () =>
    recovery.getByRole('button', { name: 'Download original draft', exact: true }).click(),
  );
  expect(recovered).toBe(original);
  await recovery.getByRole('button', { name: 'Retry saved draft', exact: true }).click();
  await expect(
    recovery.getByRole('button', { name: 'Retry saved draft', exact: true }),
  ).toBeEnabled();
  await expect(recovery).toBeVisible();
  expect(await readStored(page, draftKey)).toBe(original);
  await recovery.getByRole('button', { name: 'Replace saved draft', exact: true }).click();
  await expect(recovery).toHaveCount(0);
  const replacement = await storedDraft(page);
  expect(replacement).toMatchObject({ version: 1, name: 'Separate recovered work' });
  const experiments = await readStored<{ name: string }[]>(page, 'exosnap-design:v1:experiments');
  expect(experiments?.map((experiment) => experiment.name)).toEqual(['Separate recovered work']);
  await attachDocumentEvidence(testInfo, 'recovery-result.json', {
    originalVersion: 2,
    originalBytesPreservedUntilReplacement: true,
    replacement,
  });
});
