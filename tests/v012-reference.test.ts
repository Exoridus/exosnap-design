import { describe, expect, it } from 'vitest';
import { BASELINE, createDocument, parseDocument } from '../src/inspector/format';
import { createTargetSnapshot, targetForEditing } from '../src/targets/model';
import { serializeDocument } from '../src/inspector/serialize';
import { targetHandoff } from '../src/targets/handoff';
import { tsxSuggestions } from '../src/inspector/tsx';

const development = {
  version: '0.12',
  sourceCommit: '6eeebec5f805cac09e342285cc8f029ba61b2c6c',
};
const proposal = () => ({
  ...createTargetSnapshot(createDocument('windows-application--live')),
  composition: 'product',
  scene: { surface: 'setup', scenario: 'v012-install' },
  development,
});

describe('explicit v0.12 development reference', () => {
  it('round-trips development provenance without advancing the accepted baseline', () => {
    const parsed = parseDocument(JSON.stringify(proposal()));
    expect(parsed.baseline).toBe(BASELINE);
    expect(parsed).toHaveProperty('development', development);
    expect(parseDocument(serializeDocument(parsed))).toEqual(parsed);
    expect(targetForEditing(parsed)).toHaveProperty('development', development);
    expect(createTargetSnapshot(parsed)).toHaveProperty('development', development);
    expect(createDocument('windows-application--live')).not.toHaveProperty('development');
  });

  it.each([
    { version: '0.13', sourceCommit: development.sourceCommit },
    { version: '0.12', sourceCommit: '0000000000000000000000000000000000000000' },
    { ...development, approved: true },
  ])('rejects unsupported development identity before importing %j', (invalid) => {
    expect(() => parseDocument(JSON.stringify({ ...proposal(), development: invalid }))).toThrow(
      /development/i,
    );
  });

  it('rejects a development-only state without its pinned source reference', () => {
    const { development: _development, ...unqualified } = proposal();
    expect(() => parseDocument(JSON.stringify(unqualified))).toThrow(/development/i);
  });

  it('rejects unknown development scenes instead of replaying a fallback', () => {
    expect(() =>
      parseDocument(
        JSON.stringify({
          ...proposal(),
          scene: { surface: 'setup', scenario: 'v012-not-implemented' },
        }),
      ),
    ).toThrow(/development.*scene/i);
  });

  it('exports accepted and development provenance without linking development changes to v0.11', () => {
    const document = parseDocument(
      JSON.stringify({
        ...proposal(),
        sources: {
          'setup.root': { name: 'Setup', source: 'apps/setup/quick/SetupMain.qml' },
        },
        overrides: { 'setup.root': { style: { padding: 18 } } },
      }),
    );
    const handoff = targetHandoff(document);
    expect(handoff).toContain(`Accepted Current baseline`);
    expect(handoff).toContain(BASELINE);
    expect(handoff).toContain('Development evidence');
    expect(handoff).toContain(
      `https://github.com/Exoridus/exosnap/blob/${development.sourceCommit}/apps/setup/quick/SetupMain.qml`,
    );
    expect(handoff).not.toContain(
      `https://github.com/Exoridus/exosnap/blob/${BASELINE}/apps/setup/quick/SetupMain.qml`,
    );
    expect(handoff).toContain('SHA-256');
    expect(tsxSuggestions(document)).toContain(
      `Development reference: ExoSnap v0.12 @ ${development.sourceCommit}`,
    );
  });
});
