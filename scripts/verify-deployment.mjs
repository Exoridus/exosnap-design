import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const baseline = JSON.parse(await readFile('references/product-baseline.json', 'utf8'));
// A successful deployment API call is not proof that a CDN serves this revision.
const url = new URL('build-info.json', process.env.SITE_URL);
url.searchParams.set('revision', process.env.GITHUB_SHA || 'local');
let lastError;
for (let attempt = 0; attempt < 8; attempt++) {
  try {
    const response = await fetch(url, { cache: 'no-store' });
    assert(response.ok, `Build manifest HTTP ${response.status}`);
    const manifest = await response.json();
    assert.equal(manifest.sourceCommit, process.env.GITHUB_SHA, 'Published source revision');
    assert.equal(manifest.sourceDirty, false, 'Release must use a clean source tree');
    assert.equal(manifest.nativeBaseline, baseline.sourceRevision, 'Released native baseline');
    assert.equal(
      manifest.referenceCaptureBaseline,
      baseline.referenceCaptureRevision,
      'Historical capture provenance',
    );
    console.log(`Verified published revision ${manifest.sourceCommit}`);
    lastError = undefined;
    break;
  } catch (error) {
    lastError = error;
    if (attempt < 7) await new Promise((resolve) => setTimeout(resolve, 5000));
  }
}
if (lastError) throw lastError;
