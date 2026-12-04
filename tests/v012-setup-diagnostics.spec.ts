import { expect, test, type Page, type TestInfo } from '@playwright/test';
import { openDevelopmentTarget } from './v012-helpers';
import { setView } from './studio-toolbar';

async function openClockedTarget(page: Page, surface: string, scenario: string) {
  await page.clock.install({ time: new Date('2026-12-02T12:00:00Z') });
  await openDevelopmentTarget(page, surface, scenario);
  await page.clock.pauseAt(new Date('2026-12-02T13:00:00Z'));
}

async function capture(page: Page, info: TestInfo, name: string) {
  const path = info.outputPath(name + '.png');
  await page.getByTestId('desktop-viewport').screenshot({ path, animations: 'disabled' });
  await info.attach(name, { path, contentType: 'image/png' });
}

const setupWindow = (page: Page) =>
  page.getByRole('region', { name: 'ExoSnap Setup', exact: true });
const inDepth = (page: Page) =>
  page.getByRole('switch', { name: 'In-depth diagnostics', exact: true });
const dpcSource = (page: Page) => page.locator('[data-measurement-source="dpc-isr"]');
const dpcTile = (page: Page) => page.locator('[data-diagnostic-tile="dpc-isr"]');
const navigation = (page: Page) =>
  page.locator('.app-titlebar').getByRole('navigation', { name: 'Page navigation' });

test('v0.12 current-user Setup preserves choices and confirms keyboard cancellation', async ({
  page,
}, info) => {
  await openClockedTarget(page, 'setup', 'v012-install');
  const window = setupWindow(page);
  const shortcut = window.getByRole('checkbox', { name: 'Create a desktop shortcut' });
  await expect(window.getByText(/For your Windows account/)).toBeVisible();
  await expect(
    window.getByRole('button', { name: 'Install', exact: true }).locator('.exo-icon'),
  ).toHaveCount(0);
  await shortcut.focus();
  await page.keyboard.press('Space');
  await expect(shortcut).toBeChecked();
  await window.getByRole('button', { name: 'View license', exact: true }).press('Enter');
  await expect(page.getByRole('dialog', { name: 'License', exact: true })).toContainText(
    'GNU GENERAL PUBLIC LICENSE',
  );
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(shortcut).toBeChecked();
  await capture(page, info, 'setup-current-user-dark-en');
  await window.getByRole('button', { name: 'Install', exact: true }).press('Enter');
  await expect(window.getByRole('progressbar')).not.toHaveAttribute('aria-valuenow');
  await expect(window.getByRole('button', { name: 'Close Setup', exact: true })).toBeDisabled();
  await page.clock.runFor(600);
  await window.getByRole('button', { name: 'Cancel', exact: true }).press('Enter');
  await expect(page.getByRole('dialog', { name: 'Cancel Setup?', exact: true })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(
    window.getByRole('heading', { name: 'Installing ExoSnap', exact: true }),
  ).toBeVisible();
  await window.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page
    .getByRole('dialog')
    .getByRole('button', { name: 'Cancel Setup', exact: true })
    .press('Enter');
  await expect(window.getByRole('button', { name: 'Close Setup', exact: true })).toBeDisabled();
  await page.clock.runFor(600);
  await expect(
    window.getByRole('heading', { name: 'Setup was cancelled', exact: true }),
  ).toBeVisible();
  await capture(page, info, 'setup-cancelled-dark-en');
});

test('v0.12 Setup refuses interruption while finishing and completes the launch journey', async ({
  page,
}, info) => {
  await openClockedTarget(page, 'setup', 'v012-install');
  const window = setupWindow(page);
  await window.getByRole('button', { name: 'Install', exact: true }).click();
  await page.clock.runFor(7200);
  await expect(window.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '96');
  await expect(window.getByRole('button', { name: 'Close Setup', exact: true })).toBeDisabled();
  await expect(window.getByRole('button', { name: 'Cancel', exact: true })).toHaveCount(0);
  await window.focus();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(window.getByText("Finishing up. This step can't be interrupted.")).toBeVisible();
  await capture(page, info, 'setup-protected-dark-en');
  await page.clock.runFor(600);
  await expect(
    window.getByRole('heading', { name: 'ExoSnap is installed', exact: true }),
  ).toBeVisible();
  await window.getByRole('button', { name: 'Launch ExoSnap', exact: true }).press('Enter');
  await expect(window.getByRole('status')).toContainText('ExoSnap launch requested · simulation');
});

test('v0.12 prerequisite and scope decisions keep actions clear in English and German', async ({
  page,
}, info) => {
  await openDevelopmentTarget(page, 'setup', 'v012-install-prerequisite');
  const window = setupWindow(page);
  await expect(
    window.getByText(/Microsoft Visual C\+\+ Runtime requires administrator approval/),
  ).toBeVisible();
  await expect(
    window.getByRole('button', { name: 'Install', exact: true }).locator('.exo-icon'),
  ).toHaveCount(1);
  await expect(window.getByRole('combobox')).toHaveCount(0);
  const actionsFit = () =>
    window.evaluate((element) => {
      const body = element.querySelector('.aux-installer-body')!;
      const footer = element.querySelector('.aux-installer-actions')!;
      const children = [...body.children].map((child) => child.getBoundingClientRect());
      return (
        Math.max(...children.map((box) => box.bottom)) <= footer.getBoundingClientRect().top &&
        footer.getBoundingClientRect().bottom <= element.getBoundingClientRect().bottom
      );
    });
  expect(await actionsFit()).toBe(true);
  await capture(page, info, 'setup-prerequisite-dark-en');
  await setView(page, 'Studio theme', 'light');
  await setView(page, 'Studio locale', 'de');
  await expect(window.getByRole('button', { name: 'Installieren', exact: true })).toBeVisible();
  expect(await actionsFit()).toBe(true);
  await capture(page, info, 'setup-prerequisite-light-de');
  await openDevelopmentTarget(page, 'setup', 'v012-install-machine');
  await expect(window.getByText('For everyone on this computer.', { exact: true })).toBeVisible();
  await expect(window.getByText('C:\\Program Files\\ExoSnap', { exact: true })).toBeVisible();
  await expect(
    window.getByRole('button', { name: 'Install', exact: true }).locator('.exo-icon'),
  ).toHaveCount(1);
});

test('v0.12 prerequisite layout preserves logical spacing under Fit scaling', async ({ page }) => {
  const window = setupWindow(page);
  for (const locale of ['en', 'de']) {
    await page.setViewportSize({ width: 1440, height: 900 });
    await openDevelopmentTarget(page, 'setup', 'v012-install-prerequisite');
    await setView(page, 'Studio locale', locale);
    await page.evaluate(() => document.fonts.ready);
    const geometry = () =>
      window.evaluate((element) => {
        const body = element.querySelector<HTMLElement>('.aux-installer-body')!;
        const footer = element.querySelector<HTMLElement>('.aux-installer-actions')!;
        const bodyBottom = Math.max(
          ...[...body.children].map((child) => child.getBoundingClientRect().bottom),
        );
        return {
          height: (element as HTMLElement).offsetHeight,
          overlap: bodyBottom > footer.getBoundingClientRect().top + 0.5,
        };
      });
    await expect.poll(async () => (await geometry()).overlap).toBe(false);
    const logicalHeight = (await geometry()).height;
    await page.setViewportSize({ width: 390, height: 900 });
    await openDevelopmentTarget(page, 'setup', 'v012-install-prerequisite');
    await setView(page, 'Studio locale', locale);
    await page.evaluate(() => document.fonts.ready);
    await expect.poll(async () => (await geometry()).height).toBe(logicalHeight);
    await setView(page, 'Preview scale', '50');
    await expect.poll(async () => (await geometry()).height).toBe(logicalHeight);
    expect((await geometry()).overlap).toBe(false);
    await setView(page, 'Preview scale', '100');
    await expect.poll(async () => (await geometry()).height).toBe(logicalHeight);
    expect((await geometry()).overlap).toBe(false);
    await setView(page, 'Preview scale', 'fit');
  }
});

test('v0.12 elevated uninstall keeps user data protected through Back', async ({ page }, info) => {
  await openDevelopmentTarget(page, 'setup', 'v012-uninstall-elevated');
  const window = setupWindow(page);
  const deleteData = window.getByRole('checkbox', { name: 'Also delete my ExoSnap data' });
  await expect(deleteData).toBeDisabled();
  await expect(deleteData).not.toBeChecked();
  await expect(window.getByText(/Run Setup without administrator elevation/)).toBeVisible();
  await window.getByRole('button', { name: 'Back', exact: true }).press('Enter');
  const command = window.getByRole('button', {
    name: 'Uninstall Remove ExoSnap from this computer',
    exact: true,
  });
  const glyphs = command.locator('.exo-icon');
  expect((await glyphs.nth(0).boundingBox())!.width).toBeCloseTo(16, 1);
  expect((await glyphs.nth(1).boundingBox())!.width).toBeCloseTo(12, 1);
  await window
    .getByRole('button', { name: 'Uninstall Remove ExoSnap from this computer', exact: true })
    .press('Enter');
  await expect(deleteData).toBeDisabled();
  await expect(deleteData).not.toBeChecked();
  await capture(page, info, 'setup-elevated-uninstall-dark-en');
});

for (const [scenario, reason] of [
  ['v012-scope-conflict', 'ExoSnap is installed for all users. Use Setup-AllUsers.exe.'],
  [
    'v012-external-owner',
    'This installation is maintained by an MSI installer or package manager. Use that installer to maintain it.',
  ],
]) {
  test(
    'v0.12 Setup refusal ' + scenario + ' keeps its cause available without an unsafe retry',
    async ({ page }, info) => {
      await openDevelopmentTarget(page, 'setup', scenario);
      const window = setupWindow(page);
      await expect(window.getByRole('button', { name: 'Install', exact: true })).toHaveCount(0);
      await expect(window.getByRole('button', { name: 'Retry', exact: true })).toHaveCount(0);
      await window.getByRole('button', { name: 'Details', exact: true }).press('Enter');
      await expect(page.getByRole('dialog', { name: 'Details', exact: true })).toContainText(
        reason,
      );
      await capture(page, info, 'setup-' + scenario.slice(5) + '-details-dark-en');
      await page.keyboard.press('Escape');
      await window.getByRole('button', { name: 'Open log', exact: true }).click();
      await expect(window.getByRole('status')).toContainText(reason);
    },
  );
}

test('v0.12 Setup declined approval remains cancellation and updater decline retries installation', async ({
  page,
}, info) => {
  await openClockedTarget(page, 'setup', 'v012-denied');
  const window = setupWindow(page);
  await expect(
    window.getByRole('heading', { name: 'Setup was cancelled', exact: true }),
  ).toBeVisible();
  await expect(
    window.getByText('Administrator approval was declined. Setup stopped.', { exact: true }),
  ).toBeVisible();
  await expect(window.getByRole('button', { name: 'Retry', exact: true })).toHaveCount(0);
  await capture(page, info, 'setup-permission-declined-dark-en');
  await window.focus();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('status')).toContainText('Window closed');
  await openDevelopmentTarget(page, 'updater', 'v012-uac-declined');
  const updater = page.getByRole('region', { name: 'ExoSnap Updater', exact: true });
  await expect(
    updater.getByRole('heading', { name: 'Administrator approval was canceled', exact: true }),
  ).toBeVisible();
  await updater.getByRole('button', { name: 'Retry', exact: true }).press('Enter');
  await expect(
    updater.getByRole('heading', { name: 'Installing new files', exact: true }),
  ).toBeVisible();
  await expect(
    updater.getByRole('button', { name: 'Close unavailable while updating', exact: true }),
  ).toBeDisabled();
  await expect(
    updater.getByRole('heading', { name: 'Downloading update', exact: true }),
  ).toHaveCount(0);
  await page.clock.runFor(3000);
  await expect(
    updater.getByRole('heading', { name: 'Version 0.12.0 is ready', exact: true }),
  ).toBeVisible();
  await capture(page, info, 'updater-retry-complete-dark-en');
  await openDevelopmentTarget(page, 'updater', 'v012-package-manager');
  await expect(
    updater.getByRole('heading', {
      name: 'Update this installation with its package manager',
      exact: true,
    }),
  ).toBeVisible();
  await expect(updater.getByRole('button', { name: 'Retry', exact: true })).toHaveCount(0);
  await updater.getByRole('button', { name: 'Close', exact: true }).press('Enter');
  await expect(page.getByRole('status')).toContainText('Window closed');
});

test('v0.12 ordinary diagnostics stay available with optional privileged collection off', async ({
  page,
}, info) => {
  await openClockedTarget(page, 'diagnostics', 'v012-companion-off');
  await expect(inDepth(page)).not.toBeChecked();
  await inDepth(page).focus();
  await page.keyboard.press('Space');
  await expect(inDepth(page)).toBeChecked();
  await expect(dpcSource(page)).toContainText('Privileged diagnostics off');
  await expect(dpcTile(page)).toContainText('DPC/ISR trace is not reporting');
  await expect(dpcTile(page)).not.toContainText('210 µs');
  await expect(page.getByRole('region', { name: 'Live pipeline', exact: true })).toBeVisible();
  await expect(page.locator('.app-ready')).toHaveAttribute('data-status', 'recording');
  await page.clock.runFor(1800);
  await expect(dpcSource(page)).toContainText('Privileged diagnostics off');
  await capture(page, info, 'diagnostics-without-rights-dark-en');
});

test('v0.12 consent retry and Settings navigation retain evidence and stop only privileged collection', async ({
  page,
}, info) => {
  await openClockedTarget(page, 'diagnostics', 'v012-companion-declined');
  await expect(inDepth(page)).toBeChecked();
  await expect(dpcSource(page)).toContainText('Administrator approval declined');
  await expect(page.locator('.app-ready')).toHaveAttribute('data-status', 'recording');
  await capture(page, info, 'diagnostics-declined-dark-en');
  await inDepth(page).press('Space');
  await expect(inDepth(page)).not.toBeChecked();
  await inDepth(page).press('Space');
  await expect(dpcSource(page)).toContainText('Starting');
  await page.clock.runFor(600);
  await expect(dpcSource(page)).toContainText('Waiting for kernel trace data');
  await expect(dpcTile(page)).not.toContainText('210 µs');
  await page.clock.runFor(600);
  await expect(dpcSource(page)).toContainText('Measuring');
  await expect(dpcTile(page)).toContainText('210 µs');
  await capture(page, info, 'diagnostics-companion-running-dark-en');
  await navigation(page).getByRole('button', { name: 'Settings', exact: true }).click();
  const policy = page.getByRole('combobox', {
    name: 'Administrator rights for in-depth diagnostics',
    exact: true,
  });
  await expect(policy).toHaveValue('Ask when enabled');
  await expect(page.locator('.app-ready')).toHaveAttribute('data-status', 'recording');
  await navigation(page).getByRole('button', { name: 'Diagnostics', exact: true }).click();
  await expect(inDepth(page)).toBeChecked();
  await expect(dpcSource(page)).toContainText('Measuring');
  await expect(dpcTile(page)).toContainText('210 µs');
  await navigation(page).getByRole('button', { name: 'Settings', exact: true }).click();
  await policy.selectOption('Without administrator rights');
  await page.clock.runFor(600);
  await navigation(page).getByRole('button', { name: 'Diagnostics', exact: true }).click();
  await expect(inDepth(page)).toBeChecked();
  await expect(dpcSource(page)).toContainText('Privileged diagnostics off');
  await expect(dpcTile(page)).not.toContainText('210 µs');
  await expect(page.getByRole('region', { name: 'Live pipeline', exact: true })).toBeVisible();
  await expect(page.locator('.app-ready')).toHaveAttribute('data-status', 'recording');
  await setView(page, 'Studio theme', 'light');
  await capture(page, info, 'diagnostics-policy-stopped-light-en');
  await navigation(page).getByRole('button', { name: 'Settings', exact: true }).click();
  await policy.selectOption('Ask when enabled');
  await page.clock.runFor(1800);
  await navigation(page).getByRole('button', { name: 'Diagnostics', exact: true }).click();
  await expect(dpcSource(page)).toContainText('Privileged diagnostics off');
  await inDepth(page).click();
  await inDepth(page).click();
  await expect(dpcSource(page)).toContainText('Starting');
  await page.clock.runFor(600);
  await page.clock.runFor(600);
  await expect(dpcSource(page)).toContainText('Measuring');
  await inDepth(page).click();
  await expect(inDepth(page)).not.toBeChecked();
  await expect(inDepth(page)).toBeDisabled();
  await page.clock.runFor(600);
  await expect(inDepth(page)).toBeEnabled();
  await expect(page.getByRole('region', { name: 'Live pipeline', exact: true })).toBeVisible();
});

for (const [scenario, reason] of [
  ['v012-companion-missing', 'Requires a verified ExoSnap package in a protected folder'],
  ['v012-companion-failed', 'Diagnostics companion stopped or incompatible'],
  ['v012-companion-waiting', 'Waiting for kernel trace data'],
]) {
  test(
    'v0.12 ' + scenario + ' keeps unavailable evidence distinct from a measured zero',
    async ({ page }, info) => {
      await openDevelopmentTarget(page, 'diagnostics', scenario);
      await expect(inDepth(page)).toBeChecked();
      await expect(dpcSource(page)).toContainText(reason);
      await expect(dpcTile(page)).toContainText('DPC/ISR trace is not reporting');
      await expect(dpcTile(page)).not.toContainText('210 µs');
      await expect(page.locator('.app-ready')).toHaveAttribute('data-status', 'recording');
      await expect(page.getByRole('region', { name: 'Live pipeline', exact: true })).toBeVisible();
      await capture(page, info, scenario.slice(5) + '-dark-en');
    },
  );
}
