import { execFileSync } from 'node:child_process';
import { cpSync, writeFileSync } from 'node:fs';
execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], { stdio: 'inherit' });
cpSync('dist/studio', 'storybook-static/studio', { recursive: true });
writeFileSync('storybook-static/.nojekyll', '');
let sourceCommit = process.env.GITHUB_SHA || 'unversioned';
let sourceDirty = false;
try {
  if (!process.env.GITHUB_SHA)
    sourceCommit = execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim();
  sourceDirty =
    execFileSync('git', ['status', '--porcelain'], { encoding: 'utf8' }).trim().length > 0;
} catch {
  /* A downloaded source archive may not contain .git. */
}
writeFileSync(
  'storybook-static/build-info.json',
  JSON.stringify(
    {
      product: 'ExoSnap Design',
      version: '0.1.0',
      sourceCommit,
      sourceDirty,
      nativeBaseline: 'cee33654a26bb10e3ad020e62f75e2c4756d337b',
      referenceCaptureBaseline: '69a17774178de752f59305330ba05a3a8ec08a8a',
      builtAt: new Date().toISOString(),
    },
    null,
    2,
  ) + '\n',
);
