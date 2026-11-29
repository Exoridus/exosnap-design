import { expect, test, type Page } from '@playwright/test';

async function openFixture(page: Page, kind: 'recorder' | 'auxiliary', story: string) {
  await page.goto(`iframe.html?id=windows-${kind}--${story}&globals=locale:en;theme:dark`);
  await expect(page.getByTestId('desktop-viewport')).toBeVisible();
}

test('native source picker retains capture until confirmation and preserves window identity', async ({
  page,
}) => {
  await openFixture(page, 'recorder', 'source-windows-many');
  await page.getByRole('spinbutton', { name: 'Window width', exact: true }).fill('860');
  await page.getByRole('spinbutton', { name: 'Window height', exact: true }).fill('700');
  const picker = page.getByRole('dialog', { name: 'Choose capture source' });
  const shellSettings = page.locator('.app-titlebar').getByRole('button', {
    name: 'Settings',
    exact: true,
  });
  const settingsBox = await shellSettings.boundingBox();
  expect(settingsBox).not.toBeNull();
  await page.mouse.click(
    settingsBox!.x + settingsBox!.width / 2,
    settingsBox!.y + settingsBox!.height / 2,
  );
  await expect(picker).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Display: Display 1', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Display: Display 1', exact: true }).click();
  await picker.getByRole('searchbox', { name: 'Search windows' }).fill('Notepad');
  await picker.getByRole('button', { name: 'Untitled Notepad', exact: true }).click();
  await picker.getByRole('button', { name: 'Cancel', exact: true }).click();
  await page.getByRole('button', { name: 'Display: Display 1', exact: true }).click();
  await picker.getByRole('searchbox', { name: 'Search windows' }).fill('Notepad');
  await picker.getByRole('button', { name: 'Untitled Notepad', exact: true }).dblclick();
  await expect(picker).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Window: Untitled', exact: true })).toBeVisible();
});

test('native region preset stays pending and creates an editable physical-pixel rectangle', async ({
  page,
}) => {
  await openFixture(page, 'recorder', 'source-region');
  const picker = page.getByRole('dialog', { name: 'Choose capture source' });
  await picker.getByRole('button', { name: '1:1', exact: true }).click();
  await expect(picker).toBeVisible();
  await picker.getByRole('button', { name: 'Use source' }).click();
  await expect(page.getByText('756 × 756 px', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Use selected region' }).click();
  await expect(
    page.getByRole('button', { name: 'Region: Display 1 (756 × 756)', exact: true }),
  ).toBeVisible();
});

test('native Setup preserves the shortcut preference and confirms cancellation', async ({
  page,
}) => {
  await openFixture(page, 'auxiliary', 'live');
  const shortcut = page.getByRole('checkbox', { name: 'Create a desktop shortcut' });
  await expect(shortcut).not.toBeChecked();
  await shortcut.check();
  await page.getByRole('button', { name: 'View license' }).click();
  await expect(page.getByRole('dialog', { name: 'License' })).toContainText(
    'GNU GENERAL PUBLIC LICENSE',
  );
  await page.keyboard.press('Escape');
  await expect(shortcut).toBeChecked();
  await page.getByRole('button', { name: 'Install', exact: true }).click();
  await page.getByRole('button', { name: 'Cancel', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Cancel Setup?' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Installing ExoSnap' })).toBeVisible();
});

test('native Updater cancel dialog protects the running operation by default', async ({ page }) => {
  await openFixture(page, 'auxiliary', 'updater');
  await page.getByRole('button', { name: 'Cancel update', exact: true }).click();
  const confirm = page.getByRole('dialog', { name: 'Cancel this update?' });
  await expect(confirm.getByRole('button', { name: 'Keep updating' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('heading', { name: 'Downloading update' })).toBeVisible();
  await openFixture(page, 'auxiliary', 'updater-installing');
  await expect(
    page.getByRole('button', { name: 'Close unavailable while updating' }),
  ).toBeDisabled();
  await expect(page.getByRole('button', { name: 'Cancel update' })).toHaveCount(0);
});

test('native crash consent keeps its decision strip visible and commits only an explicit choice', async ({
  page,
}) => {
  await openFixture(page, 'recorder', 'crash-report-expanded');
  await page.getByRole('spinbutton', { name: 'Window width', exact: true }).fill('860');
  await page.getByRole('spinbutton', { name: 'Window height', exact: true }).fill('700');
  const dialog = page.getByRole('dialog', {
    name: 'The previous session did not shut down normally',
  });
  await dialog.focus();
  await page.keyboard.press('Enter');
  await expect(dialog).toBeVisible();
  const checkbox = dialog.getByRole('checkbox', {
    name: 'Remember this choice for future crashes',
  });
  await expect(checkbox).toBeVisible();
  await checkbox.check();
  await dialog.getByRole('button', { name: "Don't send", exact: true }).click();
  await expect(dialog).not.toBeVisible();
});

test('native recording review seeks, plays and returns to capture without losing source', async ({
  page,
}) => {
  await openFixture(page, 'recorder', 'review');
  await expect(page.locator('.recording-review-surface img')).toHaveJSProperty(
    'naturalWidth',
    1280,
  );
  await page.getByRole('slider', { name: 'Seek recording' }).fill('24000');
  await page.getByRole('button', { name: 'Play recording' }).first().click();
  await expect(page.getByRole('button', { name: 'Pause playback' })).toBeVisible();
  await page.getByRole('button', { name: 'Close recording review' }).click();
  await expect(page.locator('.recording-review')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Display: Display 1', exact: true })).toBeVisible();
});

test('native quick controls collapse independently of recording state', async ({ page }) => {
  await openFixture(page, 'auxiliary', 'quick-controls');
  await page.getByRole('button', { name: 'Collapse quick controls' }).click();
  await expect(page.locator('.aux-quick-controls')).toHaveCSS('width', '44px');
  await page.getByRole('button', { name: 'Expand quick controls' }).click();
  await expect(page.locator('.aux-quick-controls')).toHaveCSS('width', '194px');
  await page.getByRole('button', { name: 'Pause recording' }).click();
  await expect(page.getByRole('button', { name: 'Resume recording' })).toBeVisible();
});
