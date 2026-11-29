import { expect, test } from '@playwright/test';

test('source confidence preserves native cell geometry, semantic colors and exclusion in both appearances', async ({
  page,
}) => {
  for (const [theme, success, dim, warning] of [
    ['dark', 'rgb(132, 203, 162)', 'rgb(103, 103, 108)', 'rgb(230, 197, 124)'],
    ['light', 'rgb(20, 104, 66)', 'rgb(111, 119, 135)', 'rgb(121, 85, 19)'],
  ]) {
    await page.goto(
      `iframe.html?id=components-source-confidence--recorder-binding&viewMode=story&globals=theme:${theme};accent:aqua;locale:en`,
    );
    const readout = page
      .getByTestId('live-component')
      .getByRole('group', { name: 'Source confidence' });
    await expect(readout).toBeVisible();
    const bounds = await readout.boundingBox();
    expect(bounds?.width).toBeCloseTo(76, 1);
    expect(bounds?.height).toBeCloseTo(24, 1);
    await expect(readout).toHaveCSS('gap', '8px');
    const speaker = readout.locator('[data-source="speaker"]');
    const microphone = readout.locator('[data-source="microphone"]');
    await expect(speaker).toHaveCSS('width', '20px');
    await expect(speaker).toHaveCSS('height', '24px');
    await expect(speaker.locator('.exo-icon')).toHaveCSS('width', '18px');
    await expect(speaker.locator('.exo-icon')).toHaveCSS('height', '18px');
    await expect(speaker).toHaveCSS('color', success);
    await expect(microphone).toHaveCSS('color', dim);
    const slash = microphone.locator('.source-confidence-exclusion');
    await expect(slash).toHaveCSS('width', '20px');
    await expect(slash).toHaveCSS('height', '1px');
    await expect(slash).toHaveCSS('background-color', dim);
    const angle = await slash.evaluate((element) => {
      const matrix = new DOMMatrixReadOnly(getComputedStyle(element).transform);
      return (Math.atan2(matrix.b, matrix.a) * 180) / Math.PI;
    });
    expect(angle).toBeCloseTo(-45, 1);
    await expect(microphone).toHaveAttribute('title', 'Microphone: excluded.');
    await expect(readout.locator('button, input, [tabindex]')).toHaveCount(0);
    await page.goto(
      `iframe.html?id=components-source-confidence--recorder-binding&viewMode=story&globals=theme:${theme};accent:aqua;locale:en&args=audioFailure:true`,
    );
    await expect(speaker).toHaveCSS('color', warning);
    await expect(speaker).toHaveAttribute('title', /affected input is unspecified/);
    await expect(microphone).toHaveCSS('color', dim);
  }
  await page.goto(
    'iframe.html?id=components-source-confidence--indicators&viewMode=story&globals=theme:light;accent:aqua;locale:en&args=key:webcam;included:false;tone:error',
  );
  const excludedError = page
    .getByTestId('live-component')
    .locator('.source-confidence-cell[data-source="webcam"]');
  await expect(excludedError).toHaveCSS('color', 'rgb(161, 56, 39)');
  await expect(excludedError.locator('.source-confidence-exclusion')).toHaveCSS(
    'background-color',
    'rgb(111, 119, 135)',
  );
  await expect(excludedError).toHaveAttribute('title', 'Webcam: excluded. Error state.');
});

test('Recorder transport owns inclusion while the header remains a localized status readout', async ({
  page,
}) => {
  await page.goto(
    'iframe.html?id=windows-recorder--live&viewMode=story&globals=theme:dark;accent:aqua;locale:en;scale:100',
  );
  const readout = page.locator('.app-titlebar').getByRole('group', { name: 'Source confidence' });
  const microphone = readout.locator('[data-source="microphone"]');
  await expect(microphone).toHaveAttribute('data-included', 'false');
  await microphone.click();
  await expect(microphone).toHaveAttribute('data-included', 'false');
  const transport = page.locator('.record-source-toggles');
  await transport.getByRole('checkbox', { name: 'Microphone', exact: true }).click();
  await expect(microphone).toHaveAttribute('data-included', 'true');
  await expect(microphone).toHaveAttribute('title', 'Microphone: included.');
  await expect(microphone.locator('.source-confidence-exclusion')).toHaveCount(0);
  await expect(
    page.locator('.app-titlebar').getByRole('button', { name: 'Microphone', exact: true }),
  ).toHaveCount(0);
  await page.goto(
    'iframe.html?id=windows-recorder--audio-degraded&viewMode=story&globals=theme:light;accent:aqua;locale:de;scale:100',
  );
  const germanReadout = page.locator('.app-titlebar').getByRole('group', { name: 'Quellenstatus' });
  await expect(germanReadout.locator('[data-source="speaker"]')).toHaveAttribute(
    'data-tone',
    'warning',
  );
  await expect(germanReadout.locator('[data-source="speaker"]')).toHaveAttribute(
    'title',
    /betroffene Eingang.*nicht bekannt/,
  );
  await expect(germanReadout.locator('[data-source="microphone"]')).toHaveAttribute(
    'data-tone',
    'dim',
  );
  await expect(germanReadout.locator('[data-source="webcam"]')).toHaveAttribute('data-tone', 'dim');
});
