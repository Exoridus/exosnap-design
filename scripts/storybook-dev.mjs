import './runtime-compat.mjs';
import { fileURLToPath, URL } from 'node:url';
// Hosting preview runners append Vite's --strictPort. Storybook already binds
// the supplied port; its CLI does not recognize that Vite-specific flag.
const extra = process.argv.slice(2).filter((arg) => arg !== '--strictPort');
const entry = new URL('../node_modules/storybook/dist/bin/dispatcher.js', import.meta.url);
process.argv = [
  process.execPath,
  fileURLToPath(entry),
  'dev',
  '--port',
  '6006',
  '--host',
  '0.0.0.0',
  '--no-open',
  '--disable-telemetry',
  ...extra,
];
await import(entry.href);
