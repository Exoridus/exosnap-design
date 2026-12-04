import { readFile, readdir, stat } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { execFileSync } from 'node:child_process';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const revision = 'cee33654a26bb10e3ad020e62f75e2c4756d337b';
const captureRevision = '69a17774178de752f59305330ba05a3a8ec08a8a';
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
const [assets, samples, images, sources, components, scenarios, coverage, tokens, support] =
  await Promise.all([
    json('references/assets.json'),
    json('references/public-samples.json'),
    json('references/native-screenshot-index.json'),
    json('references/source-manifest.json'),
    json('references/source-inventory.json'),
    json('references/scenarios.json'),
    json('references/component-coverage.json'),
    json('src/tokens/native-tokens.json'),
    json('references/scenario-support.json'),
  ]);
for (const [name, document] of Object.entries({
  sources,
  components,
  coverage,
  support,
})) {
  assert(document.sourceRevision === revision, `Baseline mismatch in ${name}`);
}
for (const [name, document] of Object.entries({ assets, samples, images, scenarios, tokens }))
  assert(document.sourceRevision === captureRevision, `Historical provenance changed in ${name}`);
const baseline = await json('references/product-baseline.json');
assert(baseline.sourceRevision === revision, 'Current release baseline mismatch');
assert(baseline.referenceCaptureRevision === captureRevision, 'Capture baseline mismatch');
assert(
  sources.nativeCaptureSourceRevision === captureRevision,
  'Capture binary provenance mismatch',
);
for (const changed of baseline.changedSourceFiles)
  assert(
    sources.sourceFiles.find((source) => source.path === changed.path)?.sha256 ===
      changed.releaseSourceSha256,
    `Release reconciliation hash mismatch: ${changed.path}`,
  );
assert(
  new Set(assets.assets.map((asset) => asset.path)).size === assets.assets.length,
  'Duplicate asset provenance',
);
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
async function sourceFiles(directory) {
  const entries = await readdir(safePath(directory), { withFileTypes: true });
  const nested = await Promise.all(
    entries.map((entry) =>
      entry.isDirectory()
        ? sourceFiles(`${directory}/${entry.name}`)
        : [`${directory}/${entry.name}`],
    ),
  );
  return nested.flat();
}
const assetFiles = (await sourceFiles('public/assets')).filter((file) =>
  /\.(svg|ttf|png)$/.test(file),
);
assert(
  assetFiles.length === assets.assets.length,
  'Every distributed visual asset needs provenance',
);
for (const filename of assetFiles)
  assert(
    assets.assets.some((asset) => asset.path === filename),
    `Uncatalogued visual asset: ${filename}`,
  );
// Inspector provenance must resolve to real pinned files, including nested components
// and Editor's static prefix. This covers newly extracted product compositions too.
for (const filename of await sourceFiles('src')) {
  if (!filename.endsWith('.tsx')) continue;
  const contents = await readFile(safePath(filename), 'utf8');
  const literals = [...contents.matchAll(/source=["']([^"']+\.qml)["']/g)].map((match) => match[1]);
  const prefix = contents.match(/const SOURCE = ['"]([^'"]+)['"]/u)?.[1];
  if (prefix)
    for (const match of contents.matchAll(/source=\{`\$\{SOURCE\}([^`]+\.qml)`\}/g))
      literals.push(prefix + match[1]);
  for (const sourcePath of literals)
    assert(
      sourceByPath.has(sourcePath),
      `Unrecognized QML provenance in ${filename}: ${sourcePath}`,
    );
}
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
  assert(
    sourceByPath.get(item.sourcePath)?.sha256 === item.sourceSha256,
    `Coverage source hash mismatch: ${item.nativeName}`,
  );
  assert(
    item.qualification === 'not-qualified',
    `Unreviewed visual qualification: ${item.nativeName}`,
  );
  if (item.implementationFile)
    assert(
      (await stat(safePath(item.implementationFile))).isFile(),
      `Missing implementation file: ${item.nativeName}`,
    );
}
for (const status of ['implemented', 'composed', 'partial', 'notimplemented'])
  assert(
    coverage.counts[status] === coverage.components.filter((item) => item.status === status).length,
    `Coverage count mismatch: ${status}`,
  );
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
    composition.sourceRevision === captureRevision && composition.sourcePaths.length > 0,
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
const supportedFamilies = new Set(support.families.map((item) => item.key));
const nativeFamilies = new Set(
  scenarios.compositions.map((item) => `${item.area}/${item.scenario}`),
);
assert(
  support.families.length === 219 && supportedFamilies.size === 219,
  'Expected 219 unique support rows',
);
assert(
  [...nativeFamilies].every((key) => supportedFamilies.has(key)),
  'Missing native support family',
);
const presets = new Map(support.presets.map((item) => [item.id, item]));
assert(
  presets.size === support.presets.length && presets.size === support.counts.localPresets,
  'Local preset count mismatch',
);
for (const preset of support.presets) {
  assert(
    (await stat(safePath(preset.implementationFile))).isFile(),
    `Missing preset implementation: ${preset.id}`,
  );
  assert(
    preset.visualQualification === 'not-qualified',
    `Unreviewed preset fidelity: ${preset.id}`,
  );
}
let supportCompositionCount = 0;
for (const family of support.families) {
  assert(
    ['local-preset', 'reference-only'].includes(family.support),
    `Unknown simulation status: ${family.key}`,
  );
  assert(
    family.visualQualification === 'not-qualified',
    `Unreviewed family fidelity: ${family.key}`,
  );
  assert(presets.has(family.baselinePresetId), `Unknown related baseline: ${family.key}`);
  assert(
    family.support === 'local-preset' ? presets.has(family.presetId) : family.presetId === null,
    `Invalid preset claim: ${family.key}`,
  );
  assert(
    family.compositionCount === family.compositionKeys.length &&
      family.compositionKeys.every((key) => keys.has(key)),
    `Invalid support composition mapping: ${family.key}`,
  );
  supportCompositionCount += family.compositionCount;
}
assert(supportCompositionCount === 614, 'Support ledger must preserve all 614 compositions');
assert(
  support.families.filter((item) => item.support === 'local-preset').length ===
    support.counts.familiesWithLocalPreset,
  'Local-family count mismatch',
);
assert(
  support.families.filter((item) => item.support === 'reference-only').length ===
    support.counts.referenceOnlyFamilies,
  'Reference-only count mismatch',
);
for (const relative of [
  'LICENSES/native-GPL-3.0.txt',
  'public/assets/licenses/Hanken-Grotesk-OFL.txt',
  'public/assets/licenses/IBM-Plex-OFL.txt',
])
  assert((await stat(safePath(relative))).size > 4000, `Missing/short license notice: ${relative}`);
const ibm = await readFile(safePath('public/assets/licenses/IBM-Plex-OFL.txt'));
assert(sha(ibm) === assets.fontLicenseSupplement.sha256, 'IBM notice hash mismatch');
const development = await json('references/development-v012.json');
assert(
  development.version === 1 && development.productVersion === '0.12',
  'Unknown development inventory',
);
assert(
  development.acceptedBaseline === revision,
  'Development inventory must preserve accepted Current',
);
assert(
  development.sourceCommit === '6eeebec5f805cac09e342285cc8f029ba61b2c6c' &&
    development.sourceRepository === 'Exoridus/exosnap' &&
    development.sourceBranch === 'next',
  'Unexpected development source identity',
);
assert(
  new Set(development.sourceFiles.map((file) => file.path)).size === development.sourceFiles.length,
  'Duplicate development provenance',
);
const nativeRoot = process.env.EXOSNAP_NATIVE_SOURCE
  ? path.resolve(root, process.env.EXOSNAP_NATIVE_SOURCE)
  : null;
if (nativeRoot)
  assert(
    execFileSync('git', ['-C', nativeRoot, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim() ===
      development.sourceCommit,
    'Local native reference must be the pinned development commit',
  );
for (const file of development.sourceFiles) {
  safePath(file.path);
  assert(/^[a-f0-9]{64}$/.test(file.sha256), `Missing development source hash: ${file.path}`);
  assert(
    Number.isSafeInteger(file.bytes) && file.bytes > 0,
    `Invalid development source size: ${file.path}`,
  );
  assert(
    ['Setup', 'Projects', 'Diagnostics'].includes(file.group),
    `Unknown development workflow: ${file.path}`,
  );
  if (nativeRoot) {
    const bytes = await readFile(path.join(nativeRoot, file.path));
    assert(
      sha(bytes) === file.sha256 && bytes.length === file.bytes,
      `Development source differs: ${file.path}`,
    );
  }
}
console.log(
  `Reference verification passed: ${checks} integrity checks; ${assets.assets.length} assets, ${samples.samples.length} original PNGs, ${components.components.length} source components, ${support.counts.compositions} compositions, ${scenarios.scenarios?.length ?? 171} native scenarios, ${support.counts.localPresets} local presets; ${development.sourceFiles.length} pinned development sources${nativeRoot ? ' verified against native bytes' : ' (inventory validated)'}.`,
);
