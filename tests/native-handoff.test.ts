import { describe, expect, it } from 'vitest';
import { createDocument } from '../src/inspector/format';
import { targetHandoff } from '../src/targets/handoff';
import type { DesignDocument } from '../src/inspector/types';
import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

const document = (): DesignDocument => ({
  ...createDocument('windows-application--live', {
    theme: 'light',
    accent: 'violet',
    locale: 'en',
    width: 1000,
    height: 720,
  }),
  name: 'Recorder target',
  composition: 'product',
  scene: { surface: 'record', scenario: 'paused' },
  target: {
    status: 'approved',
    originName: 'Recorder target',
    intent: '',
    acceptanceCriteria: [],
    approvedBy: 'Maintainer',
  },
  sources: {
    'recorder.record-button': {
      name: 'RecordButton',
      source: 'app/quick/ExoSnap/Quick/RecordSplitButton.qml',
      parentId: 'recorder.actions',
      component: 'Button',
    },
    'recorder.actions': {
      name: 'RecordActions',
      source: 'app/quick/ExoSnap/Quick/RecordTransportDock.qml',
    },
  },
  overrides: {
    'recorder.record-button': {
      component: 'Button',
      styleTarget: 'component',
      text: 'Capture target',
      style: { padding: 18, whiteSpace: 'nowrap' },
    },
    'unmapped.layer': { hidden: true },
  },
  tokens: { accent: '#126b7a', 'space-md': '14px' },
  added: [
    { id: 'target.note', parentId: 'recorder.actions', component: 'Text', text: 'Review first' },
  ],
});

function payloads(markdown: string) {
  return [...markdown.matchAll(/```json\n([\s\S]*?)\n```/g)].map((match) => JSON.parse(match[1]));
}

describe('native Target handoff', () => {
  it('exports the saved status, reproduction context and source-scoped authored changes without mutating the Target', () => {
    const saved = document();
    const before = structuredClone(saved);
    const result = targetHandoff(saved);
    const [target, changes] = payloads(result);
    expect(target).toEqual({
      name: 'Recorder target',
      status: 'approved',
      baseline: 'cee33654a26bb10e3ad020e62f75e2c4756d337b',
      storyId: 'windows-application--live',
      composition: 'product',
      scene: { surface: 'record', scenario: 'paused' },
      globals: { theme: 'light', accent: 'violet', locale: 'en', width: 1000, height: 720 },
    });
    expect(changes).toEqual({
      overrides: saved.overrides,
      tokens: { accent: '#126b7a', 'space-md': '14px' },
      instances: [
        {
          id: 'recorder.record-button',
          name: 'RecordButton',
          source: 'app/quick/ExoSnap/Quick/RecordSplitButton.qml',
          parentId: 'recorder.actions',
          parentSource: 'app/quick/ExoSnap/Quick/RecordTransportDock.qml',
          component: 'Button',
          changes: {
            component: 'Button',
            styleTarget: 'component',
            text: 'Capture target',
            style: { padding: 18, whiteSpace: 'nowrap' },
          },
        },
        {
          id: 'unmapped.layer',
          name: 'unmapped.layer',
          source: null,
          parentId: null,
          parentSource: null,
          component: null,
          changes: { hidden: true },
        },
      ],
      added: [
        {
          id: 'target.note',
          parentId: 'recorder.actions',
          parentSource: 'app/quick/ExoSnap/Quick/RecordTransportDock.qml',
          component: 'Text',
          text: 'Review first',
        },
      ],
    });
    expect(saved).toEqual(before);
    expect(targetHandoff(saved)).toBe(result);
    if (process.env.AUTHORING_REPLAY_EVIDENCE_DIR) {
      mkdirSync(process.env.AUTHORING_REPLAY_EVIDENCE_DIR, { recursive: true });
      writeFileSync(join(process.env.AUTHORING_REPLAY_EVIDENCE_DIR, 'native-handoff.md'), result);
    }
  });

  it('treats an older Target without review metadata as proposed and preserves migration provenance', () => {
    const saved = document();
    delete saved.target;
    saved.originBaseline = '69a17774178de752f59305330ba05a3a8ec08a8a';
    expect(payloads(targetHandoff(saved))[0]).toMatchObject({
      status: 'proposed',
      baseline: 'cee33654a26bb10e3ad020e62f75e2c4756d337b',
      originBaseline: '69a17774178de752f59305330ba05a3a8ec08a8a',
    });
    expect(saved.target).toBeUndefined();
  });

  it('produces identical handoff bytes for equivalent property-map order while retaining addition order', () => {
    const first = document();
    const second = structuredClone(first);
    second.tokens = { 'space-md': '14px', accent: '#126b7a' };
    second.overrides = {
      'unmapped.layer': { hidden: true },
      'recorder.record-button': {
        style: { padding: 18, whiteSpace: 'nowrap' },
        text: 'Capture target',
        styleTarget: 'component',
        component: 'Button',
      },
    };
    second.sources = Object.fromEntries(Object.entries(second.sources!).reverse());
    expect(targetHandoff(second)).toBe(targetHandoff(first));
    second.added.push({
      id: 'target.badge',
      parentId: 'recorder.actions',
      component: 'Badge',
      text: 'Preview',
    });
    expect(payloads(targetHandoff(second))[1].added.map((item: { id: string }) => item.id)).toEqual(
      ['target.note', 'target.badge'],
    );
  });

  it('rejects invalid documents instead of exporting an unsupported baseline or unsafe authored style', () => {
    expect(() => targetHandoff({ ...document(), baseline: 'unknown' })).toThrow('baseline');
    expect(() =>
      targetHandoff({
        ...document(),
        overrides: {
          'recorder.record-button': { style: { background: 'url(https://example.test)' } },
        },
      }),
    ).toThrow('style');
  });

  it('links only recorded native sources at the saved baseline and names the Target bundle companions', () => {
    const saved = document();
    saved.sources!['unmapped.layer'] = {
      name: 'Unknown source',
      source: 'app/quick/ExoSnap/Quick/Invented.qml',
    };
    const links = [...targetHandoff(saved).matchAll(/\[[^\]]+\]\(([^)]+)\)/g)].map(
      (match) => match[1],
    );
    expect(links).toEqual(
      expect.arrayContaining([
        'design.json',
        'Design.tsx',
        'screenshot.png',
        'https://github.com/Exoridus/exosnap-design',
        'https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/RecordSplitButton.qml',
        'https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/RecordTransportDock.qml',
      ]),
    );
    expect(links.some((link) => link.endsWith('/Invented.qml'))).toBe(false);
  });

  it('preserves authored CSS shorthand precedence in the handoff changes', () => {
    const saved = document();
    saved.overrides = {
      'recorder.record-button': { style: { borderColor: '#d00', border: '2px solid #00f' } },
    };
    const changes = payloads(targetHandoff(saved))[1];
    const element = globalThis.document.createElement('div');
    Object.assign(element.style, changes.instances[0].changes.style);
    expect(element.style.borderTopColor).toBe('rgb(0, 0, 255)');
  });

  it('preserves the effective value when a document contains both supported spellings of a token', () => {
    const saved = document();
    saved.tokens = { accent: '#d00', '--exo-accent': '#00f' };
    const changes = payloads(targetHandoff(saved))[1];
    const element = globalThis.document.createElement('div');
    for (const [key, value] of Object.entries(changes.tokens))
      element.style.setProperty(`--exo-${key.replace(/^--exo-/, '')}`, String(value));
    expect(element.style.getPropertyValue('--exo-accent')).toBe('#00f');
  });
});
