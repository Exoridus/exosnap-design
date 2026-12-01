import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';

const root = 'docs/evidence/studio-qualification-2026-12-01/';
const manifest = JSON.parse(await readFile(root + 'history-manifest.json', 'utf8'));
assert.equal(manifest.schemaVersion, 1);
const expected = new Map([
  [1, ['3805dc3e67b1c6f44fbdea1627aa611d942b6c58', 76]],
  [2, ['174ae2ff081cd88ce6cb9fc5ad66476b04acc512', 26]],
]);
assert.equal(manifest.sources.length, expected.size);
const paths = new Set();
const sources = new Set();
let bytes = 0;
for (const snapshot of manifest.sources) {
  const identity = expected.get(snapshot.pullRequest);
  assert.ok(identity, 'Unexpected historical source');
  assert.ok(!sources.has(snapshot.pullRequest), 'Duplicate historical source');
  sources.add(snapshot.pullRequest);
  assert.equal(snapshot.head, identity[0]);
  assert.equal(snapshot.files.length, identity[1]);
  const prefix = root + `original-pr${snapshot.pullRequest}/`;
  assert.equal(snapshot.archivePrefix, prefix);
  for (const entry of snapshot.files) {
    assert.ok(!entry.sourcePath.split('/').includes('..'), 'Invalid historical source path');
    assert.equal(entry.path, prefix + entry.sourcePath);
    assert.ok(!paths.has(entry.path), 'Duplicate preserved file');
    paths.add(entry.path);
    const data = await readFile(entry.path);
    assert.equal(data.length, entry.bytes, `Historical byte count changed: ${entry.path}`);
    const blob = createHash('sha1')
      .update(`blob ${data.length}\0`)
      .update(data)
      .digest('hex');
    assert.equal(blob, entry.gitBlobSha1, `Historical Git blob changed: ${entry.path}`);
    bytes += data.length;
  }
}
console.log(
  `Verified ${paths.size} historical files (${bytes} bytes) against both immutable sources.`,
);
