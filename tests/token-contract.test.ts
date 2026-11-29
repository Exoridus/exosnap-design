import { describe, expect, it } from 'vitest';
import { themeProperties } from '../src/tokens/theme';
import {
  createDocument,
  cssSuggestions,
  decodeShare,
  encodeShare,
  parseDocument,
} from '../src/inspector/format';

describe('painted semantic colors remain portable authoring tokens', () => {
  it.each(['dark', 'light'] as const)('round-trips every emitted %s appearance role', (theme) => {
    const document = createDocument('windows-application--live', { theme });
    document.tokens = Object.fromEntries(
      Object.entries(themeProperties(theme, 'violet')).map(([name, value]) => [
        name.replace(/^--exo-/, ''),
        String(value),
      ]),
    );
    document.overrides['app.chrome'] = {
      style: { backgroundColor: 'var(--exo-warning-surface)', color: 'var(--exo-success-ink)' },
    };
    expect(parseDocument(JSON.stringify(document))).toEqual(document);
    expect(decodeShare(encodeShare(document))).toEqual(document);
    expect(cssSuggestions(document, [])).toContain(`--exo-paused: ${document.tokens.paused};`);
    document.tokens.paused = 'url(https://example.invalid/pixel)';
    expect(() => parseDocument(JSON.stringify(document))).toThrow(/token|unsafe/i);
  });
});
