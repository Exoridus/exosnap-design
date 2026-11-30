import { expect, test } from '@playwright/test';
import { setView } from './studio-toolbar';

const empty =
  'iframe.html?id=windows-notifications--empty&viewMode=story&globals=locale:de;theme:dark;scale:100';
const many =
  'iframe.html?id=windows-notifications--many&viewMode=story&globals=locale:de;theme:dark;scale:100';

test('native notification hub geometry, urgency, keyboard dismissal and both appearances', async ({
  page,
}, info) => {
  const errors: string[] = [];
  page.on('pageerror', (error) => errors.push(error.message));
  await page.goto(empty);
  const bell = page.locator('.exo-notification-bell');
  const hub = page.locator('.exo-notification-hub');
  await expect(bell).toHaveCSS('width', '40px');
  await expect(bell).toHaveCSS('height', '40px');
  await expect(hub).toHaveCSS('width', '380px');
  await expect(hub).toHaveCSS('height', '190px');
  await expect(bell.locator('[data-notification-dot]')).toHaveCount(0);
  let b = (await bell.boundingBox())!,
    h = (await hub.boundingBox())!;
  expect(h.x + h.width).toBeCloseTo(b.x + b.width, 0);
  expect(h.y - (b.y + b.height)).toBeCloseTo(4, 0);
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole('button', { name: 'View settings', exact: true }).focus();
  await page
    .getByTestId('desktop-viewport')
    .screenshot({ path: info.outputPath('notification-empty-dark-1280x800.png') });
  await page.keyboard.press('Escape');
  await expect(hub).toHaveCount(0);
  await expect(bell).toBeFocused();
  await bell.press('Enter');
  await expect(hub).toHaveCount(0);
  await bell.press('Space');
  await expect(hub).toBeVisible();
  await expect(hub).toBeFocused();
  await bell.click();
  await expect(hub).toHaveCount(0);
  await bell.click();
  await page.locator('.record-preview').click({ position: { x: 30, y: 120 } });
  await expect(hub).toHaveCount(0);

  await page.goto(many);
  await expect(bell).toHaveAccessibleName('Benachrichtigungen, 6 ungelesen');
  await expect(bell.locator('[data-notification-dot]')).toHaveAttribute('data-tone', 'error');
  expect(await bell.textContent()).toBe('');
  await expect(hub).toHaveCSS('height', '460px');
  await expect(hub.getByRole('listitem')).toHaveCount(7);
  await page.evaluate(() => document.fonts.ready);
  await page.getByRole('button', { name: 'View settings', exact: true }).focus();
  await page
    .getByTestId('desktop-viewport')
    .screenshot({ path: info.outputPath('notification-many-dark-1280x800.png') });
  await setView(page, 'Studio theme', 'light');
  await page
    .getByTestId('desktop-viewport')
    .screenshot({ path: info.outputPath('notification-many-light-1280x800.png') });
  await setView(page, 'Studio locale', 'en');
  await hub.getByRole('button', { name: 'Mark all read', exact: true }).click();
  await expect(bell).toHaveAccessibleName('Notifications');
  await expect(bell.locator('[data-notification-dot]')).toHaveCount(0);
  await expect(hub.getByRole('listitem')).toHaveCount(7);
  await hub
    .getByRole('listitem', { name: 'Success. Recording saved', exact: true })
    .getByRole('button', { name: 'Dismiss', exact: true })
    .click();
  await expect(hub.getByRole('listitem')).toHaveCount(6);
  await expect(
    hub.getByRole('listitem').first().getByRole('button', { name: 'Dismiss', exact: true }),
  ).toBeFocused();
  await setView(page, 'Window width', '860', 'fill');
  await setView(page, 'Window height', '700', 'fill');
  const viewport = page.getByTestId('desktop-viewport');
  await expect(viewport).toHaveCSS('width', '860px');
  await expect(viewport).toHaveCSS('height', '700px');
  await setView(page, 'Preview scale', '50');
  // ScaledStage applies the footprint's new size through a ResizeObserver.
  await expect(page.locator('.reference-stage-native')).toHaveCSS(
    'transform',
    'matrix(0.5, 0, 0, 0.5, 0, 0)',
  );
  h = (await hub.boundingBox())!;
  b = (await bell.boundingBox())!;
  expect(h.width).toBeCloseTo(190, 0);
  expect(h.y - (b.y + b.height)).toBeCloseTo(2, 0);
  const frame = (await page.getByTestId('desktop-viewport').boundingBox())!;
  expect(h.x).toBeGreaterThanOrEqual(frame.x);
  expect(h.x + h.width).toBeLessThanOrEqual(frame.x + frame.width + 1);
  await hub.getByRole('button', { name: 'Clear all notifications', exact: true }).click();
  await expect(hub).toHaveCSS('height', '190px');
  await expect(hub.getByText('You’re all caught up', { exact: true })).toBeVisible();
  await expect(hub).toBeFocused();
  expect(errors).toEqual([]);
});

test('a stopped simulated recording creates a retained Saved entry with a working Editor action', async ({
  page,
}) => {
  await page.goto(
    'iframe.html?id=windows-application--live&viewMode=story&globals=locale:en;theme:dark;scale:100',
  );
  const bell = page.locator('.exo-notification-bell');
  await page
    .locator('.record-start-split')
    .getByRole('button', { name: 'Record', exact: true })
    .click();
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.getByRole('button', { name: 'Resume', exact: true }).click();
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await expect(bell.locator('[data-notification-dot]')).toHaveCount(0);
  await bell.click();
  const hub = page.getByRole('dialog', { name: 'Notifications', exact: true });
  const saved = hub.getByRole('listitem', { name: 'Success. Recording saved', exact: true });
  await expect(saved).toHaveAttribute('data-origin', 'simulation');
  await expect(saved).toHaveAttribute('data-unread', 'false');
  await expect(saved).toContainText('Recording 1.mkv');
  await saved.getByRole('button', { name: 'Edit', exact: true }).click();
  await expect(page.locator('.editor-root')).toBeVisible();
  await expect(saved).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(bell).toBeFocused();
  await page
    .getByRole('navigation', { name: 'Page navigation' })
    .getByRole('button', { name: 'Record', exact: true })
    .click();
  await bell.click();
  await expect(hub.getByRole('listitem')).toHaveCount(1);
  await saved.getByRole('button', { name: 'Show in folder', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Show in folder', exact: true })).toContainText(
    'No file was created on this computer.',
  );
  await page.keyboard.press('Escape');
  await expect(hub).toBeVisible();
  await expect(hub.getByRole('button', { name: 'Mark all read', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Close recording review', exact: true }).click();
  await page
    .locator('.record-start-split')
    .getByRole('button', { name: 'Record', exact: true })
    .click();
  await page.getByRole('button', { name: 'Stop', exact: true }).click();
  await bell.click();
  await expect(hub.getByRole('listitem')).toHaveCount(2);
  await expect(hub.getByRole('listitem').first()).toContainText('Recording 2.mkv');
});

test('long notification history scrolls and restores its position without evicting retained entries', async ({
  page,
}) => {
  await page.goto(
    'iframe.html?id=components-notifications--long-history&viewMode=story&globals=locale:en;theme:dark',
  );
  const live = page.getByTestId('live-component');
  const hub = live.getByRole('dialog', { name: 'Notifications', exact: true });
  const list = hub.getByRole('list', { name: 'Notification history', exact: true });
  await expect(list).toHaveAttribute('data-notification-count', '120');
  expect(await list.getByRole('listitem').count()).toBeLessThan(25);
  const initialLastPosition = Number(
    await list.getByRole('listitem').last().getAttribute('aria-posinset'),
  );
  await expect(hub.getByRole('button', { name: 'Mark all read', exact: true })).toBeFocused();
  for (let press = 0; press < 22; press++) await page.keyboard.press('Tab');
  expect(
    await page.evaluate(() =>
      Number(document.activeElement?.closest('[aria-posinset]')?.getAttribute('aria-posinset')),
    ),
  ).toBeGreaterThan(initialLastPosition);
  const metrics = () =>
    list.evaluate((element) => ({
      top: element.scrollTop,
      total: element.scrollHeight,
      client: element.clientHeight,
      last: Number(
        Array.from(element.querySelectorAll('[aria-posinset]'))
          .at(-1)
          ?.getAttribute('aria-posinset'),
      ),
    }));
  await list.hover();
  // Firefox normalizes a large wheel gesture to roughly one viewport. Exercise
  // repeated real input until the measured list end, including height updates.
  for (let gesture = 0; gesture < 60; gesture++) {
    const before = await metrics();
    if (before.last === 120 && before.top + before.client >= before.total - 1) break;
    await page.mouse.wheel(0, 1200);
    await expect.poll(async () => (await metrics()).top).not.toBe(before.top);
  }
  const end = await metrics();
  expect(end.top + end.client).toBeCloseTo(end.total, 0);
  const oldest = list.getByRole('listitem', { name: 'Error. History event 1', exact: true });
  await expect(oldest).toBeInViewport({ ratio: 0.9 });
  await expect(oldest).toHaveAttribute('aria-posinset', '120');
  await oldest.getByRole('button', { name: 'View diagnostics', exact: true }).click();
  await expect(live.getByRole('status')).toHaveText('Example action: View diagnostics');
  await expect(oldest).toHaveAttribute('data-unread', 'false');
  await expect(list).toHaveAttribute('data-notification-count', '120');
  await page.keyboard.press('Escape');
  const bell = live.locator('.exo-notification-bell');
  await expect(bell).toBeFocused();
  await expect(bell).toHaveAccessibleName('Notifications, 119 unread');
  await bell.press('Space');
  await expect(oldest).toBeInViewport({ ratio: 0.9 });
  expect(await list.getByRole('listitem').count()).toBeLessThan(25);
  await hub.getByRole('button', { name: 'Clear all notifications', exact: true }).click();
  await expect(hub.getByText('You’re all caught up', { exact: true })).toBeVisible();
  await expect(bell).toHaveAccessibleName('Notifications');
});
