/* global document, Image */
import { chromium } from '@playwright/test';
import { readFile, writeFile } from 'node:fs/promises';
import { basename } from 'node:path';
import { createHash } from 'node:crypto';

// Compare actual captures; this neither renders a replacement UI nor accepts visual parity.
const args = process.argv.slice(2);
const option = (name) => args[args.indexOf(name) + 1];
if (!args.includes('--native') || !args.includes('--browser') || !args.includes('--out'))
  throw new Error(
    'Usage: node scripts/compare-native.mjs --native native.png --browser browser.png --out comparison.json [--region x,y,width,height]',
  );
const paths = { native: option('--native'), browser: option('--browser') };
const bytes = Object.fromEntries(
  await Promise.all(Object.entries(paths).map(async ([key, path]) => [key, await readFile(path)])),
);
const region = args.includes('--region') ? option('--region').split(',').map(Number) : null;
if (
  region &&
  (region.length !== 4 ||
    region.some((value) => !Number.isFinite(value) || value < 0) ||
    region[2] === 0 ||
    region[3] === 0)
)
  throw new Error('Region must be x,y,width,height with positive width and height.');
const browser = await chromium.launch(
  process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE
    ? { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE }
    : {},
);
let measurements;
try {
  const page = await browser.newPage();
  measurements = await page.evaluate(
    async ({ images, region }) => {
      const decode = async (src) => {
        const image = new Image();
        await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = reject;
          image.src = src;
        });
        const canvas = document.createElement('canvas');
        canvas.width = image.width;
        canvas.height = image.height;
        const context = canvas.getContext('2d');
        context.drawImage(image, 0, 0);
        return { width: image.width, height: image.height, context };
      };
      const [native, browser] = await Promise.all([decode(images.native), decode(images.browser)]);
      if (native.width !== browser.width || native.height !== browser.height)
        throw new Error(
          `Logical capture dimensions differ: ${native.width}×${native.height} vs ${browser.width}×${browser.height}. Match size and scale first.`,
        );
      const [x, y, width, height] = region ?? [0, 0, native.width, native.height];
      if (x + width > native.width || y + height > native.height)
        throw new Error('Comparison region exceeds capture bounds.');
      const first = native.context.getImageData(x, y, width, height).data;
      const second = browser.context.getImageData(x, y, width, height).data;
      let absolute = 0,
        squared = 0,
        changed = 0,
        over16 = 0;
      for (let offset = 0; offset < first.length; offset += 4) {
        let max = 0;
        for (let channel = 0; channel < 3; channel++) {
          const delta = Math.abs(first[offset + channel] - second[offset + channel]);
          absolute += delta;
          squared += delta * delta;
          max = Math.max(max, delta);
        }
        if (max) changed++;
        if (max > 16) over16++;
      }
      const pixels = width * height;
      return {
        dimensions: [native.width, native.height],
        region: [x, y, width, height],
        pixels,
        meanAbsoluteRgbError: absolute / (pixels * 3),
        rootMeanSquareRgbError: Math.sqrt(squared / (pixels * 3)),
        differentPixelFraction: changed / pixels,
        fractionWithChannelErrorOver16: over16 / pixels,
      };
    },
    {
      images: Object.fromEntries(
        Object.entries(bytes).map(([key, value]) => [
          key,
          `data:image/png;base64,${value.toString('base64')}`,
        ]),
      ),
      region,
    },
  );
} finally {
  await browser.close();
}
const report = {
  schemaVersion: 'exosnap-design.capture-comparison.v1',
  captures: Object.fromEntries(
    Object.entries(paths).map(([key, path]) => [
      key,
      { file: basename(path), sha256: createHash('sha256').update(bytes[key]).digest('hex') },
    ]),
  ),
  measurements,
  qualification: 'not-qualified',
  note: 'Raw RGB comparison of same-size real captures. Font rasterization, fixture content and historical native baseline differences contribute. No acceptance threshold or native equivalence is inferred.',
};
await writeFile(option('--out'), JSON.stringify(report, null, 2) + '\n');
console.log(JSON.stringify(report, null, 2));
