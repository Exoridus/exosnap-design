import { readFile, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const revision = '69a17774178de752f59305330ba05a3a8ec08a8a';
let checks = 0;
const assert = (condition, message) => {
  if (!condition) throw new Error(message);
  checks++;
};
function safePath(relative) {
  assert(typeof relative === 'string' && relative.length > 0, 'Path must be a nonempty string');
  assert(
    !path.isAbsolute(relative) &&
      !relative.split(/[\\/]/).includes('..') &&
      !/^[a-z]:/i.test(relative),
    `Unsafe relative path: ${relative}`,
  );
  const resolved = path.resolve(root, relative);
  assert(resolved.startsWith(root + path.sep), `Escaped repository root: ${relative}`);
  return resolved;
}
async function json(relative) {
  const contents = await readFile(safePath(relative), 'utf8');
  assert(!contents.includes('/workspace/'), `Local workspace metadata in ${relative}`);
  assert(!/[A-Za-z]:[\\/]+Users[\\/]/.test(contents), `User path metadata in ${relative}`);
  return JSON.parse(contents);
}
const sha = (bytes) => createHash('sha256').update(bytes).digest('hex');
const [assets, samples, images, sources, components, scenarios, coverage, tokens] =
  await Promise.all([
    json('references/assets.json'),
    json('references/public-samples.json'),
    json('references/native-screenshot-index.json'),
    json('references/source-manifest.json'),
    json('references/source-inventory.json'),
    json('references/scenarios.json'),
    json('references/component-coverage.json'),
    json('src/tokens/native-tokens.json'),
  ]);
for (const [name, document] of Object.entries({
  assets,
  samples,
  images,
  sources,
  components,
  scenarios,
  coverage,
  tokens,
})) {
  assert(document.sourceRevision === revision, `Baseline mismatch in ${name}`);
}
assert(assets.assets.length === 82, 'Expected 82 imported assets');
for (const asset of assets.assets) {
  const bytes = await readFile(safePath(asset.path));
  assert(sha(bytes) === asset.sha256, `Asset hash mismatch: ${asset.path}`);
  assert(bytes.length === asset.bytes, `Asset size mismatch: ${asset.path}`);
  assert(['OFL-1.1', 'GPL-3.0'].includes(asset.license), `Unrecorded asset license: ${asset.path}`);
  if (asset.path.endsWith('.svg')) {
    const svg = bytes.toString('utf8');
    assert(
      !/<(?:script|foreignObject)\b|\son\w+\s*=|(?:href|src)\s*=\s*["'](?:https?:|file:|javascript:|\/\/)/i.test(
        svg,
      ),
      `Unexpected active/external SVG content: ${asset.path}`,
    );
  }
}
assert(samples.samples.length === 14, 'Expected 14 public native images');
assert(images.images.length === 1496, 'Expected 1,496 native metadata records');
const imageByPath = new Map(images.images.map((image) => [image.capture, image]));
assert(imageByPath.size === 1496, 'Duplicate native screenshot identities');
for (const sample of samples.samples) {
  const bytes = await readFile(safePath(`public/${sample.file}`));
  assert(sha(bytes) === sample.sha256, `Native image hash mismatch: ${sample.file}`);
  assert(
    bytes.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10])),
    `Invalid PNG signature: ${sample.file}`,
  );
  assert(
    bytes.readUInt32BE(16) === sample.width && bytes.readUInt32BE(20) === sample.height,
    `PNG dimensions mismatch: ${sample.file}`,
  );
  assert(
    imageByPath.get(sample.nativeCapture)?.sha256 === sample.sha256,
    `Sample is absent from native index: ${sample.file}`,
  );
  assert(
    sample.webFidelity === 'not-qualified',
    `Input sample must not claim React fidelity: ${sample.file}`,
  );
}
assert(
  samples.samples.reduce((sum, item) => sum + item.bytes, 0) < 8 * 1024 * 1024,
  'Public native references exceed 8 MB',
);
assert(sources.sourceFiles.length === 173, 'Expected 173 source manifest entries');
const sourceByPath = new Map(sources.sourceFiles.map((source) => [source.path, source]));
assert(components.components.length === 145, 'Expected 145 native components');
assert(
  new Set(components.components.map((item) => item.id)).size === 145,
  'Duplicate semantic component IDs',
);
for (const component of components.components) {
  assert(
    sourceByPath.get(component.sourcePath)?.sha256 === component.sourceSha256,
    `Component source hash mismatch: ${component.name}`,
  );
  assert(
    component.sourceUrl.includes(`/blob/${revision}/`),
    `Unpinned component URL: ${component.name}`,
  );
}
assert(coverage.components.length === 145, 'Expected a coverage record for every native component');
const coverageNames = new Set(coverage.components.map((item) => item.nativeName));
for (const component of components.components)
  assert(coverageNames.has(component.name), `Missing component coverage: ${component.name}`);
for (const item of coverage.components) {
  assert(
    ['implemented', 'composed', 'partial', 'notimplemented'].includes(item.status),
    `Unknown coverage status: ${item.nativeName}`,
  );
  if (item.implementationFile)
    assert(
      (await stat(safePath(item.implementationFile))).isFile(),
      `Missing implementation file: ${item.nativeName}`,
    );
}
assert(scenarios.compositions.length === 614, 'Expected 614 reference compositions');
const keys = new Set(scenarios.compositions.map((item) => item.key));
assert(
  keys.size === 614 && new Set(scenarios.compositions.map((item) => item.id)).size === 614,
  'Duplicate composition identity',
);
assert(
  new Set(scenarios.compositions.map((item) => `${item.area}/${item.scenario}`)).size === 219,
  'Scenario family count changed',
);
assert(
  scenarios.registeredApplicationScenarios.length === 171,
  'Expected 171 registered application scenarios',
);
for (const composition of scenarios.compositions) {
  assert(
    composition.sourceRevision === revision && composition.sourcePaths.length > 0,
    `Unmapped composition: ${composition.key}`,
  );
  assert(
    composition.webFidelity === 'not-qualified',
    `Reference data cannot claim visual qualification: ${composition.key}`,
  );
  for (const reference of composition.nativeReferences) {
    if (reference.presentInSuppliedNativeArchive)
      assert(
        imageByPath.get(reference.capture)?.sha256 === reference.sha256,
        `Capture mapping mismatch: ${composition.key}`,
      );
    if (reference.publicFile)
      assert(
        (await stat(safePath(`public/${reference.publicFile}`))).isFile(),
        `Missing public image: ${reference.publicFile}`,
      );
  }
}
for (const scenario of scenarios.registeredApplicationScenarios)
  for (const key of scenario.referenceCompositions)
    assert(keys.has(key), `Unknown scenario composition: ${key}`);
for (const relative of [
  'LICENSES/native-GPL-3.0.txt',
  'public/assets/licenses/Hanken-Grotesk-OFL.txt',
  'public/assets/licenses/IBM-Plex-OFL.txt',
])
  assert((await stat(safePath(relative))).size > 4000, `Missing/short license notice: ${relative}`);
const ibm = await readFile(safePath('public/assets/licenses/IBM-Plex-OFL.txt'));
assert(sha(ibm) === assets.fontLicenseSupplement.sha256, 'IBM notice hash mismatch');
console.log(
  `Reference verification passed: ${checks} integrity checks; 82 assets, 14 original PNGs, 145 source components, 614 compositions, 171 scenarios.`,
);
