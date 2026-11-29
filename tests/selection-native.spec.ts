import { expect, test, type Locator, type Page } from '@playwright/test';
import tokens from '../src/tokens/native-tokens.json' with { type: 'json' };

type Theme = 'dark' | 'light';
type Accent = 'aqua' | 'sky' | 'violet' | 'magenta';
const accents: Accent[] = ['aqua', 'sky', 'violet', 'magenta'];
// QColor lighter(114)/darker(105) applied to the pinned native accent palette.
const hoveredAccent = {
  dark: {
    aqua: [177, 247, 239],
    sky: [145, 209, 247],
    violet: [207, 192, 255],
    magenta: [255, 184, 233],
  },
  light: {
    aqua: [17, 118, 110],
    sky: [23, 107, 136],
    violet: [101, 75, 190],
    magenta: [158, 57, 120],
  },
};

async function openSelection(
  page: Page,
  story: 'check' | 'range',
  args = '',
  theme: Theme = 'dark',
  accent: Accent = 'aqua',
) {
  await page.goto(
    `iframe.html?id=components-selection--${story}&viewMode=story&globals=theme:${theme};accent:${accent};locale:en;scale:100${args ? `&args=${args}` : ''}`,
  );
  const live = page.getByTestId('live-component');
  await expect(live).toBeVisible();
  await expect(page.locator('.exo-theme').first()).toHaveAttribute('data-accent', accent);
  await expect(live.locator(story === 'check' ? '.exo-check' : '.exo-slider')).toHaveAttribute(
    'data-theme',
    theme,
  );
  return live;
}

function rgb(hex: string) {
  return [1, 3, 5].map((offset) => Number.parseInt(hex.slice(offset, offset + 2), 16));
}

async function color(locator: Locator, property: string, pseudo?: string) {
  return locator.evaluate(
    (node, options) => {
      const value = getComputedStyle(node, options.pseudo).getPropertyValue(options.property);
      const canvas = document.createElement('canvas');
      canvas.width = canvas.height = 1;
      const context = canvas.getContext('2d')!;
      context.fillStyle = value;
      context.fillRect(0, 0, 1, 1);
      return Array.from(context.getImageData(0, 0, 1, 1).data).slice(0, 3);
    },
    { property, pseudo },
  );
}

function expectColor(actual: number[], expected: number[]) {
  actual.forEach((channel, index) =>
    expect(Math.abs(channel - expected[index])).toBeLessThanOrEqual(1),
  );
}

test('checkbox label, Space and mixed state retain native input behavior after custom drawing', async ({
  page,
}) => {
  let live = await openSelection(page, 'check');
  const checkbox = live.getByRole('checkbox', { name: 'Include audio tracks' });
  await expect(checkbox).toHaveJSProperty('indeterminate', true);
  const labelBounds = await live.locator('.exo-check-label').boundingBox();
  await page.mouse.click(
    labelBounds!.x + labelBounds!.width / 2,
    labelBounds!.y + labelBounds!.height / 2,
  );
  await expect(checkbox).toBeChecked();
  await expect(checkbox).toHaveJSProperty('indeterminate', false);
  await checkbox.focus();
  await page.keyboard.press('Space');
  await expect(checkbox).not.toBeChecked();
  await page.keyboard.press('Tab');
  await page.keyboard.press('Shift+Tab');
  await expect(checkbox).toBeFocused();
  const row = live.locator('.exo-check');
  await expect(row).toHaveCSS('box-shadow', /inset/);
  const bounds = await checkbox.boundingBox();
  expect(bounds!.height).toBe(24);
  const rowBounds = await row.boundingBox();
  expect(bounds!.width).toBeCloseTo(rowBounds!.width, 1);
  await page.screenshot({ path: test.info().outputPath('checkbox-keyboard-dark-candidate.png') });

  live = await openSelection(page, 'check', 'checked:true;indeterminate:false;disabled:true');
  const disabled = live.getByRole('checkbox');
  await expect(disabled).toBeDisabled();
  const disabledBounds = await disabled.boundingBox();
  await page.mouse.click(
    disabledBounds!.x + disabledBounds!.width / 2,
    disabledBounds!.y + disabledBounds!.height / 2,
  );
  await page.keyboard.press('Space');
  await expect(disabled).toBeChecked();
  await expect(disabled).not.toBeFocused();
});

test('slider pointer, fractional steps and Arrow/Home/End remain bounded browser operations', async ({
  page,
}) => {
  let live = await openSelection(page, 'range', 'min:-10;max:10;step:2.5;value:0');
  const range = live.getByRole('slider', { name: 'Quality' });
  await range.focus();
  await page.keyboard.press('ArrowRight');
  await expect(range).toHaveValue('2.5');
  await page.keyboard.press('ArrowDown');
  await expect(range).toHaveValue('0');
  await page.keyboard.press('End');
  await expect(range).toHaveValue('10');
  await expect(live.locator('output')).toHaveText('10');
  await page.keyboard.press('ArrowRight');
  await expect(range).toHaveValue('10');
  await page.keyboard.press('Home');
  await expect(range).toHaveValue('-10');
  await expect(live.locator('output')).toHaveText('-10');
  await page.keyboard.press('ArrowLeft');
  await expect(range).toHaveValue('-10');
  await page.keyboard.press('ArrowUp');
  await expect(range).toHaveValue('-7.5');
  const bounds = await range.boundingBox();
  const y = bounds!.y + bounds!.height / 2;
  await page.mouse.click(bounds!.x + 14 + (bounds!.width - 28) / 4, y);
  await expect(range).toHaveValue('-5');
  await page.mouse.move(bounds!.x + 14 + (bounds!.width - 28) / 4, y);
  await page.mouse.down();
  await page.mouse.move(bounds!.x + bounds!.width + 30, y, { steps: 6 });
  await page.mouse.up();
  await expect(range).toHaveValue('10');
  await expect(live.locator('output')).toHaveText('10');

  live = await openSelection(page, 'range', 'min:-10;max:10;step:2.5;value:0;disabled:true');
  const disabled = live.getByRole('slider');
  await expect(disabled).toBeDisabled();
  const disabledBounds = await disabled.boundingBox();
  await page.mouse.click(
    disabledBounds!.x + disabledBounds!.width * 0.8,
    disabledBounds!.y + disabledBounds!.height / 2,
  );
  await page.keyboard.press('End');
  await expect(disabled).toHaveValue('0');
  await expect(disabled).not.toBeFocused();
});

for (const theme of ['dark', 'light'] as const) {
  test(`native checkbox and slider drawing follows the ${theme} palette and all four accents`, async ({
    page,
    browserName,
  }) => {
    for (const accent of accents) {
      let live = await openSelection(
        page,
        'check',
        'checked:true;indeterminate:false',
        theme,
        accent,
      );
      await page.mouse.move(0, 0);
      const indicator = live.locator('.exo-check-indicator');
      await expect(indicator).toHaveCSS('width', '18px');
      await expect(indicator).toHaveCSS('height', '18px');
      await expect(indicator).toHaveCSS('border-radius', '4px');
      await expect(indicator).toHaveCSS('border-top-width', '1px');
      await expect(live.locator('.exo-check-mark')).toBeVisible();
      await expect(live.locator('.exo-check-mark')).toHaveAttribute('width', '12');
      expectColor(await color(indicator, 'background-color'), rgb(tokens.accents[accent][theme]));
      await live.locator('.exo-check').hover();
      expectColor(await color(indicator, 'background-color'), hoveredAccent[theme][accent]);
      const disabledIndicator = page
        .locator('.component-specimens .exo-check[data-disabled="true"] .exo-check-indicator')
        .first();
      expectColor(
        await color(disabledIndicator, 'background-color'),
        rgb(tokens.appearance[theme].surface),
      );
      expectColor(await color(disabledIndicator, 'color'), rgb(tokens.appearance[theme].textDim));
      await expect(disabledIndicator.locator('..')).toHaveCSS('opacity', '1');
      if (accent === 'violet') {
        await page.screenshot({
          path: test.info().outputPath(`checkbox-${theme}-violet-candidate.png`),
        });
      }

      live = await openSelection(page, 'range', 'value:75', theme, accent);
      await page.mouse.move(0, 0);
      const range = live.getByRole('slider');
      await expect(range).toHaveCSS('height', '30px');
      await expect(range).toHaveCSS('padding', '6px');
      await expect(range).toHaveCSS('appearance', 'none');
      // Gecko exposes its native range pseudo boxes to getComputedStyle.
      // Chromium's closed range shadow tree is covered by real interactions and captures.
      if (browserName === 'firefox') {
        const dimensions = await range.evaluate((node) => ({
          track: getComputedStyle(node, '::-moz-range-track').height,
          thumbWidth: getComputedStyle(node, '::-moz-range-thumb').width,
          thumbHeight: getComputedStyle(node, '::-moz-range-thumb').height,
        }));
        expect(dimensions).toEqual({ track: '4px', thumbWidth: '16px', thumbHeight: '16px' });
        expectColor(
          await color(range, 'background-color', '::-moz-range-thumb'),
          rgb(tokens.appearance[theme].text),
        );
        await range.hover();
        expectColor(
          await color(range, 'background-color', '::-moz-range-thumb'),
          theme === 'dark' ? [255, 255, 255] : [22, 26, 34],
        );
        await range.focus();
        await page.keyboard.press('ArrowLeft');
        expectColor(
          await color(range, 'border-top-color', '::-moz-range-thumb'),
          rgb(tokens.accents[accent][theme]),
        );
        const disabledRange = page.locator('.component-specimens .exo-slider > input:disabled');
        expectColor(
          await color(disabledRange, 'background-color', '::-moz-range-thumb'),
          rgb(tokens.appearance[theme].textDim),
        );
      }
      if (accent === 'violet') {
        await page.screenshot({
          path: test.info().outputPath(`slider-${theme}-violet-candidate.png`),
        });
      }
    }
  });
}

test('forced presentation states share real native colors and remain subordinate to disabled', async ({
  page,
  browserName,
}) => {
  let live = await openSelection(
    page,
    'check',
    'checked:true;indeterminate:false',
    'dark',
    'violet',
  );
  await live.locator('.exo-check').hover();
  const hoverColor = await color(live.locator('.exo-check-indicator'), 'background-color');
  await live.getByRole('checkbox').focus();
  await page.keyboard.press('Space');
  const focusBorder = await live
    .locator('.exo-check')
    .evaluate((node) => getComputedStyle(node).boxShadow);

  live = await openSelection(
    page,
    'check',
    'checked:true;indeterminate:false;state:hover',
    'dark',
    'violet',
  );
  await page.mouse.move(0, 0);
  expectColor(await color(live.locator('.exo-check-indicator'), 'background-color'), hoverColor);
  await expect(live.getByRole('checkbox')).not.toBeFocused();
  live = await openSelection(
    page,
    'check',
    'checked:true;indeterminate:false;state:focused',
    'dark',
    'violet',
  );
  await page.mouse.move(0, 0);
  await expect(live.locator('.exo-check')).toHaveCSS('box-shadow', focusBorder);
  live = await openSelection(
    page,
    'check',
    'checked:true;indeterminate:false;state:focused;disabled:true',
    'dark',
    'violet',
  );
  await expect(live.locator('.exo-check')).toHaveCSS('box-shadow', 'none');
  expectColor(
    await color(live.locator('.exo-check-indicator'), 'background-color'),
    rgb(tokens.appearance.dark.surface),
  );

  const thumbColor = (range: Locator) =>
    color(
      range,
      browserName === 'firefox' ? 'background-color' : '--exo-slider-thumb',
      browserName === 'firefox' ? '::-moz-range-thumb' : undefined,
    );
  live = await openSelection(page, 'range', 'value:75', 'dark', 'violet');
  const range = live.getByRole('slider');
  const bounds = await range.boundingBox();
  await page.mouse.move(bounds!.x + bounds!.width / 2, bounds!.y + bounds!.height / 2);
  await page.mouse.down();
  const pressedColor = await thumbColor(range);
  await page.mouse.up();
  live = await openSelection(page, 'range', 'value:75;state:pressed', 'dark', 'violet');
  await page.mouse.move(0, 0);
  expectColor(await thumbColor(live.getByRole('slider')), pressedColor);
  await expect(live.getByRole('slider')).toHaveValue('75');
  await expect(live.getByRole('slider')).not.toBeFocused();
  live = await openSelection(
    page,
    'range',
    'value:75;state:pressed;disabled:true',
    'dark',
    'violet',
  );
  expectColor(await thumbColor(live.getByRole('slider')), rgb(tokens.appearance.dark.textDim));
  await expect(live.getByRole('slider')).toBeDisabled();
});
