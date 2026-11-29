import { execFileSync } from 'node:child_process';
import { cpSync, writeFileSync } from 'node:fs';
execFileSync(process.execPath, ['node_modules/vite/bin/vite.js', 'build'], { stdio: 'inherit' });
cpSync('dist/studio', 'storybook-static/studio', { recursive: true });
writeFileSync('storybook-static/.nojekyll', '');
