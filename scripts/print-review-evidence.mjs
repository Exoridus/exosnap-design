import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readdir, readFile, writeFile } from 'node:fs/promises';
import { basename, join } from 'node:path';

const expected = new Map([
  ['review-current.png', 'Current: quiet contextual header on the released reference'],
  ['review-lab-inspector.png', 'Lab: authored Editor spacing and inspector'],
  ['review-target.png', 'Targets: independent proposed Editor snapshot'],
  ['review-lab-gesture-50.png', 'Lab: completed move/resize and undo/redo at 50%'],
  ['review-lab-gesture-100.png', 'Lab: completed move/resize and undo/redo at 100%'],
  ['review-target-export.png', 'Target PNG: locally approved synthetic browser fixture'],
  ['review-v012-current-retained.png', 'Current: released default composition retained at 1440px'],
  ['review-v012-catalog-1440.png', 'v0.12: proposed workflow catalog at desktop width'],
  ['review-v012-catalog-390.png', 'v0.12: proposed workflow catalog at phone width'],
  ['review-v012-authoring-900.png', 'v0.12: keyboard authoring in a constrained host'],
  [
    'review-v012-authoring-390.png',
    'v0.12: keyboard activation and inspector focus at phone width',
  ],
  ['review-v012-target.png', 'v0.12: independent proposed Target after scene editing'],
  ['review-v012-target-export.png', 'v0.12: actual PNG extracted from proposed Target ZIP'],
  ['setup-prerequisite-dark-en.png', 'v0.12: current-user Setup with runtime prerequisite'],
  ['setup-prerequisite-light-de.png', 'v0.12: prerequisite copy and actions in German/light'],
  ['diagnostics-companion-running-dark-en.png', 'v0.12: optional collector with sample evidence'],
  ['diagnostics-policy-stopped-light-en.png', 'v0.12: collection stopped through Settings policy'],
  ['v012-editor-recovery-dark.png', 'v0.12: retained interrupted-project recovery'],
  ['v012-editor-relink-review-dark.png', 'v0.12: reviewed missing-media replacement'],
  ['v012-editor-multitrack-dark.png', 'v0.12: linked multi-track Editor workspace'],
  ['review-v012-recording-failed.png', 'v0.12: retained recording after failed finalization'],
]);
const git = (...args) => execFileSync('git', args, { encoding: 'utf8' }).trim();
const source = { commit: git('rev-parse', 'HEAD'), tree: git('rev-parse', 'HEAD^{tree}') };
if (git('status', '--porcelain', '--untracked-files=no'))
  throw new Error('Review images must remain tied to an unchanged tracked source tree.');

async function imagePaths(root) {
  const paths = [];
  for (const entry of await readdir(root, { withFileTypes: true })) {
    const path = join(root, entry.name);
    if (entry.isDirectory()) paths.push(...(await imagePaths(path)));
    else if (entry.isFile() && expected.has(entry.name)) paths.push(path);
  }
  return paths;
}

const paths = (await imagePaths('test-results')).sort();
const counts = new Map();
const images = [];
for (const path of paths) {
  const name = basename(path);
  const count = (counts.get(name) ?? 0) + 1;
  counts.set(name, count);
  if (count > 2) throw new Error(`Unexpected duplicate review image: ${name}`);
  const data = await readFile(path);
  if (
    data.length < 24 ||
    data.length > 2_000_000 ||
    data.subarray(0, 8).toString('hex') !== '89504e470d0a1a0a'
  )
    throw new Error(`Invalid or oversized review PNG: ${path}`);
  const metadata = {
    ...source,
    path,
    label: expected.get(name),
    bytes: data.length,
    sha256: createHash('sha256').update(data).digest('hex'),
    width: data.readUInt32BE(16),
    height: data.readUInt32BE(20),
  };
  images.push(metadata);
  console.log(`REVIEW_IMAGE_BEGIN ${JSON.stringify(metadata)}`);
  const encoded = data.toString('base64');
  let chunks = 0;
  for (let offset = 0; offset < encoded.length; offset += 4096) {
    console.log(
      `REVIEW_IMAGE_CHUNK ${JSON.stringify({
        path,
        index: chunks++,
        data: encoded.slice(offset, offset + 4096),
      })}`,
    );
  }
  console.log(`REVIEW_IMAGE_END ${JSON.stringify({ path, chunks })}`);
}
const missing = [...expected.keys()].filter((name) => !counts.has(name));
const receipt = {
  ...source,
  browserResult: process.env.BROWSER_TEST_RESULT,
  runId: process.env.GITHUB_RUN_ID,
  runAttempt: process.env.GITHUB_RUN_ATTEMPT,
  images,
  missing,
};
await writeFile('test-results/review-evidence.json', JSON.stringify(receipt, null, 2) + '\n');
console.log(`REVIEW_EVIDENCE_RECEIPT ${JSON.stringify(receipt)}`);
if (process.env.BROWSER_TEST_RESULT === 'success' && missing.length)
  throw new Error(`The passing browser run omitted required review images: ${missing.join(', ')}`);
