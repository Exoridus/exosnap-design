import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { setView } from './studio-toolbar';
import { openDevelopmentTarget } from './v012-helpers';

const projectStatus = (page: Page) =>
  page.getByRole('status', { name: 'Project status', exact: true });
const openProjectMenu = (page: Page) =>
  page.getByRole('button', { name: /^Project(?: \(unsaved changes\))?$/ }).click();
const settle = (page: Page) => page.clock.runFor(500);

async function capture(page: Page, testInfo: TestInfo, name: string) {
  const path = testInfo.outputPath(name);
  await page.getByTestId('desktop-viewport').screenshot({ path });
  await testInfo.attach(name, { path, contentType: 'image/png' });
}

for (const [scenario, german, english] of [
  [
    'v012-project-conflict',
    'Dieses Projekt wurde außerhalb des Editors geändert. Verwende „Speichern unter“, um deine Änderungen zu behalten.',
    'This project changed outside the editor. Use Save As to keep your edits.',
  ],
  [
    'v012-project-save-failed',
    'Das Projekt konnte nicht gespeichert werden. Deine Änderungen und die zuvor gespeicherte Datei bleiben erhalten. Versuche es erneut oder wähle einen anderen Dateinamen.',
    'The project could not be saved. Your edits and the previous saved file are kept. Try again or choose another filename.',
  ],
]) {
  test(`v0.12 ${scenario} error body follows live German and English locale changes`, async ({
    page,
  }, info) => {
    await openDevelopmentTarget(page, 'edit', scenario);
    const notice = page.getByRole('alert');
    await expect(notice).toContainText(english);
    await setView(page, 'Studio locale', 'de');
    await expect(notice).toContainText(german);
    await expect(page.getByRole('dialog', { name: 'Editor-Projekt', exact: true })).toBeVisible();
    await capture(page, info, `${scenario}-dark-de.png`);
    await setView(page, 'Studio theme', 'light');
    await expect(notice).toContainText(german);
    await capture(page, info, `${scenario}-light-de.png`);
    await setView(page, 'Studio locale', 'en');
    await expect(notice).toContainText(english);
    await expect(page.locator('.editor-clip')).toHaveCount(6);
  });
}

test('v0.12 project save survives navigation and reopens its authored snapshot', async ({
  page,
}) => {
  await page.clock.install();
  await openDevelopmentTarget(page, 'edit', 'v012-project-ready');
  await expect(projectStatus(page)).toContainText('Saved');
  await page.getByRole('button', { name: 'A1 Game track actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Toggle mute', exact: true }).click();
  await expect(projectStatus(page)).toContainText('Unsaved changes');
  await openProjectMenu(page);
  await page.getByRole('menuitem', { name: /Save project as/ }).click();
  await page.getByRole('textbox', { name: 'Project file', exact: true }).fill('Review cut.exoproj');
  await page
    .getByRole('dialog', { name: 'Save project as', exact: true })
    .getByRole('button', { name: 'Save', exact: true })
    .click();
  await expect(projectStatus(page)).toContainText('Saving project');
  await page
    .locator('.app-titlebar')
    .getByRole('button', { name: 'Settings', exact: true })
    .click();
  await settle(page);
  await page.locator('.app-titlebar').getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(projectStatus(page)).toContainText('Review cut.exoproj');
  await expect(projectStatus(page)).toContainText('Saved');
  await openProjectMenu(page);
  await page.getByRole('menuitem', { name: /^New project/ }).click();
  await expect(page.locator('.editor-clip')).toHaveCount(0);
  await expect(projectStatus(page)).toContainText('Not saved yet');
  await openProjectMenu(page);
  await page.getByRole('menuitem', { name: /^Save project\s*Ctrl\+S$/ }).click();
  await expect(page.getByRole('textbox', { name: 'Project file', exact: true })).toHaveValue(
    'Untitled project',
  );
  await page
    .getByRole('dialog', { name: 'Save project as', exact: true })
    .getByRole('button', { name: 'Cancel', exact: true })
    .click();
  await openProjectMenu(page);
  await page.getByRole('menuitem', { name: /^Open project/ }).click();
  await page
    .getByRole('combobox', { name: 'Project file', exact: true })
    .selectOption('Review cut.exoproj');
  await page
    .getByRole('dialog', { name: 'Open project', exact: true })
    .getByRole('button', { name: 'Open', exact: true })
    .click();
  await settle(page);
  await expect(page.locator('.editor-clip')).toHaveCount(6);
  await expect(page.getByRole('button', { name: 'A1 Game mute', exact: true })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true })).toBeDisabled();
});

test('v0.12 failed project write keeps the edit and retries to a complete save', async ({
  page,
}, testInfo) => {
  await page.clock.install();
  await openDevelopmentTarget(page, 'edit', 'v012-project-save-failed');
  const failure = page.getByRole('dialog', { name: 'Editor project', exact: true });
  await expect(failure).toContainText('previous saved file are kept');
  await capture(page, testInfo, 'v012-project-save-failed-dark.png');
  await failure.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(projectStatus(page)).toContainText('Saving project');
  await settle(page);
  await expect(failure).toBeVisible();
  await expect(page.locator('.editor-clip')).toHaveCount(6);
  await failure.getByRole('button', { name: 'Try again', exact: true }).click();
  await settle(page);
  await expect(failure).toHaveCount(0);
  await expect(projectStatus(page)).toContainText('Saved');
});

test('v0.12 external save conflict keeps the original and saves a separate copy', async ({
  page,
}, testInfo) => {
  await page.clock.install();
  await openDevelopmentTarget(page, 'edit', 'v012-project-conflict');
  const failure = page.getByRole('dialog', { name: 'Editor project', exact: true });
  await expect(failure).toContainText('changed outside the editor');
  await capture(page, testInfo, 'v012-project-conflict-dark.png');
  await failure.getByRole('button', { name: 'Save project as…', exact: true }).click();
  await expect(page.getByRole('textbox', { name: 'Project file', exact: true })).toHaveValue(
    'Ridge Run copy.exoproj',
  );
  await page
    .getByRole('dialog', { name: 'Save project as', exact: true })
    .getByRole('button', { name: 'Save', exact: true })
    .click();
  await settle(page);
  await expect(projectStatus(page)).toContainText('Ridge Run copy.exoproj');
  await openProjectMenu(page);
  await page.getByRole('menuitem', { name: /^Open project/ }).click();
  const files = page.getByRole('combobox', { name: 'Project file', exact: true });
  await expect(files.locator('option')).toHaveText(['Ridge Run.exoproj', 'Ridge Run copy.exoproj']);
  await files.selectOption('Ridge Run.exoproj');
  await page
    .getByRole('dialog', { name: 'Open project', exact: true })
    .getByRole('button', { name: 'Open', exact: true })
    .click();
  await settle(page);
  await expect(projectStatus(page)).toContainText('Ridge Run.exoproj');
  await expect(projectStatus(page)).toContainText('Saved');
});

test('v0.12 editor recovery remains available after cancel and retires only on save', async ({
  page,
}, testInfo) => {
  await page.clock.install();
  await openDevelopmentTarget(page, 'edit', 'v012-project-recovery');
  const recovery = page.getByRole('dialog', { name: 'Recover an editor project', exact: true });
  await recovery.getByRole('button', { name: 'Cancel', exact: true }).click();
  await openProjectMenu(page);
  await page.getByRole('menuitem', { name: 'Recover project…', exact: true }).click();
  await expect(recovery.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
  await capture(page, testInfo, 'v012-editor-recovery-dark.png');
  await recovery.getByRole('button', { name: 'Open', exact: true }).click();
  await settle(page);
  await expect(projectStatus(page)).toContainText('Recovered copy');
  await openProjectMenu(page);
  await page.getByRole('menuitem', { name: /^Save project\s*Ctrl\+S$/ }).click();
  const save = page.getByRole('dialog', { name: 'Save project as', exact: true });
  await save.getByRole('button', { name: 'Cancel', exact: true }).click();
  await openProjectMenu(page);
  await expect(page.getByRole('menuitem', { name: 'Recover project…', exact: true })).toBeVisible();
  await page.getByRole('menuitem', { name: /Save project as/ }).click();
  await page
    .getByRole('textbox', { name: 'Project file', exact: true })
    .fill('Recovered session.exoproj');
  await save.getByRole('button', { name: 'Save', exact: true }).click();
  await settle(page);
  await expect(projectStatus(page)).toContainText('Saved');
  await openProjectMenu(page);
  await expect(page.getByRole('menuitem', { name: 'Recover project…', exact: true })).toHaveCount(
    0,
  );
});

test('v0.12 missing source review cancels safely and relinks all clips in one undo', async ({
  page,
}, testInfo) => {
  await openDevelopmentTarget(page, 'edit', 'v012-project-missing');
  const clipIds = await page
    .locator('.editor-clip')
    .evaluateAll((clips) => clips.map((clip) => clip.getAttribute('data-editable-id')));
  await page.getByRole('button', { name: 'Practice.mkv actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Relink source', exact: true }).click();
  const review = page.getByRole('dialog', { name: 'Relink source: Practice.mkv', exact: true });
  await review
    .getByRole('combobox', { name: 'Replacement sample', exact: true })
    .selectOption('short');
  await review
    .getByRole('checkbox', {
      name: 'Adopt changed content and establish its new identity',
      exact: true,
    })
    .check();
  await expect(review.getByRole('button', { name: 'Apply', exact: true })).toBeDisabled();
  await expect(review.getByRole('status')).toContainText('Replacement is too short');
  await expect(review.getByRole('status')).toBeInViewport();
  await capture(page, testInfo, 'v012-editor-relink-review-dark.png');
  await review.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.locator('.editor-clip-missing')).toHaveCount(2);
  await page.getByRole('button', { name: 'Practice.mkv actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Relink source', exact: true }).click();
  await review.getByRole('button', { name: 'Apply', exact: true }).click();
  await expect(page.locator('.editor-clip-missing')).toHaveCount(0);
  expect(
    await page
      .locator('.editor-clip')
      .evaluateAll((clips) => clips.map((clip) => clip.getAttribute('data-editable-id'))),
  ).toEqual(clipIds);
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true }).click();
  await expect(page.locator('.editor-clip-missing')).toHaveCount(2);
});

test('v0.12 multitrack keyboard order, lock and confirmed deletion preserve undo', async ({
  page,
}, testInfo) => {
  await openDevelopmentTarget(page, 'edit', 'v012-multitrack');
  const trackIds = () =>
    page
      .locator('.editor-track')
      .evaluateAll((tracks) => tracks.map((track) => track.getAttribute('data-editable-id')));
  const initial = await trackIds();
  await capture(page, testInfo, 'v012-editor-multitrack-dark.png');
  await page.getByRole('button', { name: 'Reorder A2 Mic. Use Up and Down.', exact: true }).focus();
  await page.keyboard.press('ArrowUp');
  expect((await trackIds()).at(2)).toBe('editor.track.track-mic');
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true }).click();
  expect(await trackIds()).toEqual(initial);
  await page.getByRole('button', { name: 'A2 Mic track actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Toggle lock', exact: true }).click();
  await expect(
    page.getByRole('button', { name: 'Reorder A2 Mic. Use Up and Down.', exact: true }),
  ).toBeDisabled();
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true }).click();
  await page.getByRole('button', { name: 'A2 Mic track actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Delete track', exact: true }).click();
  const confirmation = page.getByRole('dialog', { name: 'Delete track A2 Mic?', exact: true });
  await expect(confirmation).toContainText('Source files are kept');
  await confirmation.getByRole('button', { name: 'Cancel', exact: true }).click();
  expect(await trackIds()).toEqual(initial);
  await page.getByRole('button', { name: 'A2 Mic track actions', exact: true }).click();
  await page.getByRole('menuitem', { name: 'Delete track', exact: true }).click();
  await confirmation.getByRole('button', { name: 'Delete track', exact: true }).click();
  await expect(page.locator('.editor-track')).toHaveCount(3);
  await page.getByRole('button', { name: 'Undo (Ctrl+Z)', exact: true }).click();
  expect(await trackIds()).toEqual(initial);
});
