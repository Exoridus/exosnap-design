import { expect, test, type Page } from '@playwright/test';

async function openCatalog(page: Page, family: string) {
  await page.goto(
    `iframe.html?id=components-controls--${family}&viewMode=story&globals=theme:dark;accent:aqua;locale:en;scale:100`,
  );
  await expect(page.locator('.catalog-page')).toBeVisible();
}

test('menu waits for visible placement, keeps focused item on reposition, and returns focus', async ({
  page,
}) => {
  await openCatalog(page, 'overlays');
  const trigger = page.getByRole('button', { name: 'Preset actions', exact: true });
  await expect(trigger).not.toHaveAttribute('aria-controls');
  await trigger.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: 'Duplicate preset' })).toBeFocused();
  await page.keyboard.press('End');
  const last = page.getByRole('menuitem', { name: 'Delete preset', exact: true });
  await expect(last).toBeFocused();
  await page.setViewportSize({ width: 1460, height: 1000 });
  await expect(last).toBeFocused();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: 'Export preset' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).not.toBeVisible();
  await expect(trigger).toBeFocused();
  await expect(trigger).not.toHaveAttribute('aria-controls');
  await page.keyboard.press('ArrowUp');
  await expect(last).toBeFocused();
});

test('menu action gives confirmation Cancel focus and dialog restores its visible invoker', async ({
  page,
}) => {
  await openCatalog(page, 'overlays');
  const trigger = page.getByRole('button', { name: 'Preset actions', exact: true });
  await trigger.focus();
  await page.keyboard.press('ArrowUp');
  await expect(page.getByRole('menuitem', { name: 'Delete preset', exact: true })).toBeFocused();
  await page.keyboard.press('Enter');
  const confirm = page.getByRole('dialog', { name: 'Delete this fixture?' });
  await expect(confirm.getByRole('button', { name: 'Cancel', exact: true })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(confirm).not.toBeVisible();
  await expect(trigger).toBeFocused();
  const rename = page.getByRole('button', { name: 'Rename preset', exact: true });
  await rename.click();
  const dialog = page.getByRole('dialog', { name: 'Rename preset' });
  const close = dialog.getByRole('button', { name: 'Close', exact: true });
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(dialog.getByRole('button', { name: 'Save name' })).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(rename).toBeFocused();
});

test('browser range keys, switch activation and search clear preserve their form contracts', async ({
  page,
}) => {
  await openCatalog(page, 'selection');
  const range = page.getByRole('slider', { name: 'Quality', exact: true });
  await expect(range).toHaveValue('75');
  await range.focus();
  await page.keyboard.press('ArrowRight');
  await expect(range).toHaveValue('76');
  await page.keyboard.press('End');
  await expect(range).toHaveValue('100');
  await page.keyboard.press('Home');
  await expect(range).toHaveValue('0');
  await expect(page.getByRole('slider', { name: 'Unavailable gain' })).toBeDisabled();
  const toggle = page.getByRole('switch', { name: 'Capture cursor' });
  await toggle.focus();
  await page.keyboard.press('Space');
  await expect(toggle).toHaveAttribute('aria-checked', 'false');
  await page.keyboard.press('Enter');
  await expect(toggle).toHaveAttribute('aria-checked', 'true');
  await expect(page.getByRole('switch', { name: 'Disabled switch' })).toBeDisabled();
  const display = page.getByRole('radio', { name: 'Display', exact: true });
  await display.focus();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('radio', { name: 'Window', exact: true })).toBeFocused();
  await page.keyboard.press('End');
  await expect(page.getByRole('radio', { name: 'Region', exact: true })).toHaveAttribute(
    'aria-checked',
    'true',
  );
  await page.keyboard.press('Home');
  await expect(display).toBeFocused();
  await openCatalog(page, 'fields');
  const search = page.getByRole('searchbox');
  await search.fill('Ridge');
  await page.getByRole('button', { name: 'Clear search' }).click();
  await expect(search).toHaveValue('');
  await expect(search).toBeFocused();
});
