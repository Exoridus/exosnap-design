import { test, expect, type Page, type TestInfo } from '@playwright/test';
import { readFileSync } from 'node:fs';
import { readFile, writeFile } from 'node:fs/promises';
import ts from 'typescript';

// Run the actual dependency-free export module in a real browser. These small
// fixtures isolate rasterization from Studio journeys covered by the other suite.
const captureSource = ts.transpileModule(
  readFileSync(new URL('../src/inspector/capture.ts', import.meta.url), 'utf8'),
  {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  },
).outputText;

// Canvas PNGs use grayscale text coverage. Match that mode in this fixture's
// reference screenshot: Linux headless Chromium can otherwise use colored LCD
// subpixel edges, even when the embedded font bytes and glyph geometry agree.
const fontCaptureTest = test.extend({
  launchOptions: async ({ launchOptions }, provide) => {
    await provide({
      ...launchOptions,
      args: [...(launchOptions.args ?? []), '--disable-lcd-text'],
    });
  },
});

async function exportPNG(page: Page, selector: string, info: TestInfo, name: string) {
  const pending = page.waitForEvent('download');
  const dimensions = await page.evaluate(
    async ({ source, selector, name }) => {
      const exports = {} as {
        capturePNG: (element: HTMLElement) => Promise<{
          blob: Blob;
          width: number;
          height: number;
        }>;
        downloadBlob: (blob: Blob, name: string) => void;
      };
      new Function('exports', source)(exports);
      const result = await exports.capturePNG(document.querySelector<HTMLElement>(selector)!);
      exports.downloadBlob(result.blob, `${name}.png`);
      return { width: result.width, height: result.height };
    },
    { source: captureSource, selector, name },
  );
  const download = await pending;
  const path = await download.path();
  if (!path) throw new Error('The rendered PNG download was unavailable.');
  const png = await readFile(path);
  expect(png.subarray(1, 4).toString()).toBe('PNG');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([
    dimensions.width,
    dimensions.height,
  ]);
  const output = info.outputPath(`${name}.png`);
  await writeFile(output, png);
  await info.attach(`${name}.png`, { path: output, contentType: 'image/png' });
  return png;
}

async function samples(page: Page, png: Buffer, points: readonly (readonly [number, number])[]) {
  return page.evaluate(
    async ({ base64, points }) => {
      const image = new Image();
      image.src = `data:image/png;base64,${base64}`;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width;
      canvas.height = image.height;
      const context = canvas.getContext('2d')!;
      context.drawImage(image, 0, 0);
      return points.map(([x, y]) => [...context.getImageData(x, y, 1, 1).data]);
    },
    { base64: png.toString('base64'), points },
  );
}

async function compareRenderedPNG(
  page: Page,
  rendered: Buffer,
  exported: Buffer,
  info: TestInfo,
  name: string,
) {
  const metrics = await page.evaluate(
    async ({ rendered, exported }) => {
      const readPixels = async (base64: string) => {
        const image = new Image();
        image.src = `data:image/png;base64,${base64}`;
        await image.decode();
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d')!;
        context.drawImage(image, 0, 0);
        return {
          width: image.width,
          height: image.height,
          pixels: context.getImageData(0, 0, image.width, image.height).data,
        };
      };
      const [reference, capture] = await Promise.all([readPixels(rendered), readPixels(exported)]);
      let mismatchedPixels = 0;
      for (let offset = 0; offset < reference.pixels.length; offset += 4)
        if (
          reference.pixels
            .slice(offset, offset + 4)
            .some((value, channel) => value !== capture.pixels[offset + channel])
        )
          mismatchedPixels++;
      return {
        referenceDimensions: [reference.width, reference.height],
        captureDimensions: [capture.width, capture.height],
        comparedPixels: reference.width * reference.height,
        mismatchedPixels,
      };
    },
    { rendered: rendered.toString('base64'), exported: exported.toString('base64') },
  );
  const path = info.outputPath(`${name}-comparison.json`);
  await writeFile(path, JSON.stringify(metrics, null, 2));
  await info.attach(`${name}-comparison.json`, { path, contentType: 'application/json' });
  expect(metrics.captureDimensions).toEqual(metrics.referenceDimensions);
  expect(metrics.mismatchedPixels).toBe(0);
}

test('PNG keeps nested horizontal sticky headers in their normal, pinned and boundary-clamped positions', async ({
  page,
}, info) => {
  await page.setContent(`<!doctype html><style>
    body { margin:0; }
    #selection { position:relative;width:240px;height:132px;overflow:auto;scrollbar-width:none;background:#f4f4f4; }
    .content { position:relative;width:680px;height:132px; }
    .ruler { position:relative;height:24px;background:#102030; }
    .corner { position:sticky;left:0;width:64px;height:24px;background:#e8a32b; }
    .track { position:relative;display:flex;height:48px;background:#3c6b94; }
    .header { position:sticky;left:0;z-index:4;width:64px;flex:0 0 64px;background:#d1328b; }
    .limited { margin-left:80px;width:320px;height:60px;background:#87aacc; }
    .limited .header { background:#753ca6; }
  </style><div id="selection"><div class="content">
    <div class="ruler"><div class="corner"></div></div>
    <div class="track"><div class="header"></div></div>
    <div class="track limited"><div class="header"></div></div>
  </div></div>`);
  for (const [phase, scrollLeft, expectedLeft] of [
    ['normal', 0, 80],
    ['pinned', 120, 0],
    ['boundary', 380, -44],
  ] as const) {
    await page.locator('#selection').evaluate((element, value) => {
      element.scrollLeft = value;
    }, scrollLeft);
    expect(
      await page
        .locator('.limited .header')
        .evaluate((element) => element.getBoundingClientRect().left),
    ).toBe(expectedLeft);
    const name = `sticky-horizontal-${phase}`;
    const path = info.outputPath(`${name}-rendered.png`);
    const rendered = await page.locator('#selection').screenshot({ path });
    await info.attach(`${name}-rendered.png`, { path, contentType: 'image/png' });
    await compareRenderedPNG(
      page,
      rendered,
      await exportPNG(page, '#selection', info, name),
      info,
      name,
    );
    if (phase === 'pinned') {
      await page.locator('#selection').evaluate((element) => {
        (element as HTMLElement).style.transform = 'scale(0.5)';
        (element as HTMLElement).style.transformOrigin = 'top left';
      });
      const scaledName = 'sticky-horizontal-scaled';
      await compareRenderedPNG(
        page,
        rendered,
        await exportPNG(page, '#selection', info, scaledName),
        info,
        scaledName,
      );
      await page.locator('#selection').evaluate((element) => {
        (element as HTMLElement).style.transform = '';
      });
    }
  }
});

test('PNG keeps nested vertical sticky headers within their containing section', async ({
  page,
}, info) => {
  await page.setContent(`<!doctype html><style>
    body { margin:0; }
    #selection { width:180px;height:100px;overflow:auto;scrollbar-width:none;background:#f4f4f4; }
    .content { position:relative;box-sizing:border-box;padding-top:20px;height:320px; }
    .section { position:relative;height:100px;background:#3c6b94; }
    .header { position:sticky;top:0;height:24px;background:#e8a32b; }
  </style><div id="selection"><div class="content"><div class="section"><div class="header"></div></div></div></div>`);
  for (const [phase, scrollTop, expectedTop] of [
    ['normal', 0, 20],
    ['pinned', 50, 0],
    ['boundary', 110, -14],
  ] as const) {
    await page.locator('#selection').evaluate((element, value) => {
      element.scrollTop = value;
    }, scrollTop);
    expect(
      await page.locator('.header').evaluate((element) => element.getBoundingClientRect().top),
    ).toBe(expectedTop);
    const name = `sticky-vertical-${phase}`;
    const path = info.outputPath(`${name}-rendered.png`);
    const rendered = await page.locator('#selection').screenshot({ path });
    await info.attach(`${name}-rendered.png`, { path, contentType: 'image/png' });
    await compareRenderedPNG(
      page,
      rendered,
      await exportPNG(page, '#selection', info, name),
      info,
      name,
    );
  }
});

test('offscreen selected content-box capture keeps its measured border and excludes authoring overlays', async ({
  page,
}, info) => {
  await page.setContent(`<!doctype html>
    <style>body { margin: 0; }</style>
    <div style="position:relative;width:100px;height:60px;overflow:hidden">
      <div id="selection" style="position:absolute;left:300px;top:200px;box-sizing:content-box;width:180px;height:48px;padding:12px;border:4px solid #1e2832;background:#abcdef">
        <div data-capture-exclude style="position:absolute;inset:0;background:#ff00ff"></div>
        <div class="studio-selection-box" style="position:absolute;inset:0;border:4px solid #ff00ff"></div>
      </div>
    </div>`);
  expect(
    await page.locator('#selection').evaluate((element) => (element as HTMLElement).offsetWidth),
  ).toBe(212);
  const png = await exportPNG(page, '#selection', info, 'offscreen-content-box');
  expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([212, 80]);
  expect(
    await samples(page, png, [
      [2, 40],
      [210, 40],
      [106, 2],
      [106, 78],
      [100, 40],
    ]),
  ).toEqual([
    [30, 40, 50, 255],
    [30, 40, 50, 255],
    [30, 40, 50, 255],
    [30, 40, 50, 255],
    [171, 205, 239, 255],
  ]);
});

test('PNG keeps horizontal and vertical scroll offsets for a direct SVG child', async ({
  page,
}, info) => {
  await page.setContent(`<!doctype html>
    <div id="selection" style="width:180px;height:100px;overflow:hidden">
      <svg xmlns="http://www.w3.org/2000/svg" width="420" height="300" style="display:block">
        <rect width="420" height="300" fill="#123456" />
        <rect x="80" y="70" width="180" height="100" fill="#21bc76" />
      </svg>
    </div>`);
  await page.locator('#selection').evaluate((element) => {
    element.scrollLeft = 80;
    element.scrollTop = 70;
  });
  const png = await exportPNG(page, '#selection', info, 'scrolled-svg');
  expect(
    await samples(page, png, [
      [2, 2],
      [90, 50],
      [177, 97],
    ]),
  ).toEqual([
    [33, 188, 118, 255],
    [33, 188, 118, 255],
    [33, 188, 118, 255],
  ]);
});

test('PNG keeps the visible line of directly scrolled text', async ({ page }, info) => {
  await page.setContent(`<!doctype html>
    <div id="selection" style="width:220px;height:24px;overflow:hidden;white-space:pre;font:24px/24px monospace;color:#000;background:#fff">████████
        ████
████████</div>`);
  await page.locator('#selection').evaluate((element) => {
    element.scrollTop = 24;
  });
  const png = await exportPNG(page, '#selection', info, 'scrolled-text');
  expect(
    await samples(page, png, [
      [4, 12],
      [130, 12],
    ]),
  ).toEqual([
    [255, 255, 255, 255],
    [0, 0, 0, 255],
  ]);
});

fontCaptureTest(
  'PNG embeds the original Hanken Grotesk, IBM Plex Mono and glyph asset with rendered pixels intact',
  async ({ page }, info) => {
    const assets = new Map(
      [
        'fonts/HankenGrotesk-Regular.ttf',
        'fonts/IBMPlexMono-Regular.ttf',
        'icons/exoglyph/speaker.svg',
      ].map((asset) => [
        `/assets/${asset}`,
        readFileSync(new URL(`../public/assets/${asset}`, import.meta.url)),
      ]),
    );
    await page.route('http://capture.exosnap.test/**', (route) => {
      const path = new URL(route.request().url()).pathname;
      const asset = assets.get(path);
      return route.fulfill(
        asset
          ? { body: asset, contentType: path.endsWith('.ttf') ? 'font/ttf' : 'image/svg+xml' }
          : {
              contentType: 'text/html',
              body: `<!doctype html><meta charset="utf-8"><style>
              @font-face { font-family:'Hanken Grotesk'; src:url('/assets/fonts/HankenGrotesk-Regular.ttf'); }
              @font-face { font-family:'IBM Plex Mono'; src:url('/assets/fonts/IBMPlexMono-Regular.ttf'); }
              body { margin:0; }
              #selection { position:relative;box-sizing:border-box;width:400px;height:116px;padding:12px;border:2px solid #556677;background:#f7f7f9;color:#18212a; }
            </style>
            <div id="selection">
              <div style="font:26px/36px 'Hanken Grotesk'">Hamburgefontsiv 0123456</div>
              <div style="font:22px/32px 'IBM Plex Mono'">00:12:34 · WMWM</div>
              <span style="position:absolute;right:12px;bottom:12px;width:24px;height:24px;background:#ca238f;mask:url('/assets/icons/exoglyph/speaker.svg') center/contain no-repeat"></span>
            </div>`,
            },
      );
    });
    await page.goto('http://capture.exosnap.test/');
    await page.evaluate(() => document.fonts.ready);
    expect(
      await page.evaluate(
        () =>
          document.fonts.check('26px "Hanken Grotesk"') &&
          document.fonts.check('22px "IBM Plex Mono"'),
      ),
    ).toBe(true);
    const renderedPath = info.outputPath('rendered-original-fonts.png');
    const rendered = await page.locator('#selection').screenshot({ path: renderedPath });
    await info.attach('rendered-original-fonts.png', {
      path: renderedPath,
      contentType: 'image/png',
    });
    const png = await exportPNG(page, '#selection', info, 'embedded-original-fonts');
    const pixels = await page.evaluate(
      async ({ rendered, exported }) => {
        const readPixels = async (base64: string) => {
          const image = new Image();
          image.src = `data:image/png;base64,${base64}`;
          await image.decode();
          const canvas = document.createElement('canvas');
          canvas.width = image.width;
          canvas.height = image.height;
          const context = canvas.getContext('2d')!;
          context.drawImage(image, 0, 0);
          return context.getImageData(0, 0, image.width, image.height).data;
        };
        const [reference, capture] = await Promise.all([
          readPixels(rendered),
          readPixels(exported),
        ]);
        let union = 0,
          mismatch = 0,
          referenceInk = 0,
          captureInk = 0,
          referenceGlyph = 0,
          captureGlyph = 0;
        for (let y = 12; y < 82; y++)
          for (let x = 12; x < 340; x++) {
            const offset = (y * 400 + x) * 4;
            const first = reference[offset] < 128,
              second = capture[offset] < 128;
            if (first) referenceInk++;
            if (second) captureInk++;
            if (first || second) union++;
            if (first !== second) mismatch++;
          }
        for (let offset = 0; offset < capture.length; offset += 4) {
          if (reference[offset] > 170 && reference[offset + 1] < 80 && reference[offset + 2] > 100)
            referenceGlyph++;
          if (capture[offset] > 170 && capture[offset + 1] < 80 && capture[offset + 2] > 100)
            captureGlyph++;
        }
        return { union, mismatch, referenceInk, captureInk, referenceGlyph, captureGlyph };
      },
      { rendered: rendered.toString('base64'), exported: png.toString('base64') },
    );
    const metrics = info.outputPath('font-and-glyph-comparison.json');
    await writeFile(metrics, JSON.stringify(pixels, null, 2));
    await info.attach('font-and-glyph-comparison.json', {
      path: metrics,
      contentType: 'application/json',
    });
    expect(pixels.referenceInk).toBeGreaterThan(500);
    expect(pixels.captureInk).toBeGreaterThan(500);
    expect(pixels.mismatch / pixels.union).toBeLessThan(0.08);
    expect(pixels.captureGlyph).toBeGreaterThan(8);
    expect(pixels.captureGlyph).toBeLessThan(24 * 24 * 0.8);
    expect(Math.abs(pixels.referenceGlyph - pixels.captureGlyph)).toBeLessThan(3);
  },
);
