import type { Page } from '@playwright/test';

export async function setView(
  page: Page,
  name: string,
  value: string,
  action: 'selectOption' | 'fill' = 'selectOption',
) {
  const trigger = page.getByRole('button', { name: 'View settings', exact: true });
  if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
  const control = page
    .getByRole('group', { name: 'View settings', exact: true })
    .getByLabel(name, { exact: true });
  if (action === 'fill') await control.fill(value);
  else await control.selectOption(value);
  await trigger.click();
}

export async function studioAction(page: Page, name: string) {
  const trigger = page.getByRole('button', { name: 'Export options', exact: true });
  if ((await trigger.getAttribute('aria-expanded')) !== 'true') await trigger.click();
  await page
    .getByRole('group', { name: 'Export options', exact: true })
    .getByRole('button', { name, exact: true })
    .click();
}

export async function editMode(page: Page, active = true) {
  const studio = page.getByTestId('studio-editor');
  if ((await studio.getAttribute('data-workspace')) === 'current') {
    if (active)
      await studio.getByRole('button', { name: /^(Open in Lab|Reopen Lab draft)$/ }).click();
    return;
  }
  await studio
    .locator('.studio-mode')
    .getByRole('button', { name: active ? 'Edit design' : 'Preview', exact: true })
    .click();
}
