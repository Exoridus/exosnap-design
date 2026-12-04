import { expect, type Page } from '@playwright/test';
import { setView } from './studio-toolbar';

export async function openDevelopmentTarget(page: Page, surface: string, scenario: string) {
  await page.goto('studio/');
  await page.getByRole('button', { name: 'Targets', exact: true }).click();
  await page
    .getByLabel('Open saved target', { exact: true })
    .selectOption(`builtin:${surface}:${scenario}`);
  await expect(page.getByText('v0.12 development', { exact: true })).toBeVisible();
  await setView(page, 'Studio locale', 'en');
}
