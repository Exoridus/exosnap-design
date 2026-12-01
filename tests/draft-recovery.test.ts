import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createDocument, LEGACY_BASELINE, parseDocument } from '../src/inspector/format';
import {
  clearDraftRecovery,
  readDraftRecovery,
  writeDraftRecovery,
} from '../src/inspector/draftRecovery';
import type { DesignDocument } from '../src/inspector/types';

const key = 'exosnap-design:v1:recovery:test-story';
const draft = (text = 'Recover this edit'): DesignDocument => ({
  ...createDocument('test-story'),
  name: 'Recovery design',
  composition: 'custom',
  overrides: { 'record.button': { text } },
});

beforeEach(() => localStorage.clear());
afterEach(() => vi.restoreAllMocks());

describe('durable draft recovery journal', () => {
  it('distinguishes an absent recovery from a stored document', () => {
    expect(readDraftRecovery('test-story')).toBeUndefined();
    clearDraftRecovery('test-story', draft());
    expect(localStorage.getItem(key)).toBeNull();
  });

  it('writes the complete versioned document synchronously so an interrupted save remains recoverable', () => {
    const document: DesignDocument = {
      ...draft(),
      baseline: LEGACY_BASELINE,
      globals: { theme: 'light', accent: 'violet', locale: 'en', width: 1400, height: 900 },
      sources: { 'record.button': { name: 'Record button', source: 'app/RecordButton.qml' } },
      tokens: { accent: '#aabbcc' },
      added: [{ id: 'added.note', parentId: 'record.root', component: 'Text', text: 'Keep me' }],
    };

    writeDraftRecovery(document);

    const bytes = localStorage.getItem(key);
    expect(bytes).not.toBeNull();
    expect(parseDocument(bytes!)).toEqual(document);
    expect(readDraftRecovery('test-story')).toEqual(document);
    expect(readDraftRecovery('test-story')).not.toBe(document);
    expect(localStorage.getItem(key)).toBe(bytes);
  });

  it('retains the newest completed edit when another primary save has not completed', () => {
    writeDraftRecovery(draft('First edit'));
    writeDraftRecovery(draft('Newer edit'));

    expect(readDraftRecovery('test-story')?.overrides['record.button'].text).toBe('Newer edit');
  });

  it('does not let completion of an older save delete a newer recovery document', () => {
    const first = draft('First edit');
    const latest = draft('Newer edit');
    writeDraftRecovery(first);
    writeDraftRecovery(latest);

    clearDraftRecovery('test-story', first);

    expect(readDraftRecovery('test-story')).toEqual(latest);
  });

  it('clears only a recovery whose canonical content matches the completed save', () => {
    const document = draft();
    localStorage.setItem(
      key,
      JSON.stringify(
        {
          ...document,
          globals: {
            height: document.globals.height,
            width: document.globals.width,
            locale: document.globals.locale,
            accent: document.globals.accent,
            theme: document.globals.theme,
          },
        },
        null,
        2,
      ),
    );

    clearDraftRecovery('test-story', document);

    expect(localStorage.getItem(key)).toBeNull();
  });

  it('retains recovery when CSS declaration order changes the saved design', () => {
    const completed: DesignDocument = {
      ...draft(),
      overrides: { 'record.button': { style: { margin: '8px', marginLeft: '24px' } } },
    };
    const newer: DesignDocument = {
      ...draft(),
      overrides: { 'record.button': { style: { marginLeft: '24px', margin: '8px' } } },
    };
    writeDraftRecovery(newer);

    clearDraftRecovery('test-story', completed);

    expect(readDraftRecovery('test-story')).toEqual(newer);
  });

  it.each([
    '',
    '{broken JSON',
    JSON.stringify({ format: 'exosnap.design-experiment', version: 99 }),
  ])(
    'preserves unreadable recovery bytes while read, replacement and conditional clearing reject: %j',
    (original) => {
      localStorage.setItem(key, original);

      expect(() => readDraftRecovery('test-story')).toThrow();
      expect(() => writeDraftRecovery(draft())).toThrow();
      expect(() => clearDraftRecovery('test-story', draft())).toThrow();
      expect(localStorage.getItem(key)).toBe(original);
    },
  );

  it('allows an explicit discard of unreadable recovery without touching another workspace', () => {
    localStorage.setItem(key, '{broken JSON');
    writeDraftRecovery(draft('Another workspace'), 'another-workspace');

    clearDraftRecovery('test-story');

    expect(localStorage.getItem(key)).toBeNull();
    expect(readDraftRecovery('another-workspace')?.overrides['record.button'].text).toBe(
      'Another workspace',
    );
  });

  it('validates new content before it can replace the last recovery', () => {
    writeDraftRecovery(draft('Keep the valid edit'));
    const original = localStorage.getItem(key);

    expect(() => writeDraftRecovery({ ...draft(), name: '' })).toThrow(/name/i);

    expect(localStorage.getItem(key)).toBe(original);
  });

  it('keys imported documents by the workspace while preserving their original story identity', () => {
    writeDraftRecovery(draft(), 'destination-workspace');

    expect(readDraftRecovery('test-story')).toBeUndefined();
    expect(readDraftRecovery('destination-workspace')?.storyId).toBe('test-story');
    clearDraftRecovery('destination-workspace', draft());
    expect(readDraftRecovery('destination-workspace')).toBeUndefined();
  });

  it.each([
    ['read', 'getItem', () => readDraftRecovery('test-story')],
    ['write', 'setItem', () => writeDraftRecovery(draft('Newer edit'))],
    ['conditional clear', 'getItem', () => clearDraftRecovery('test-story', draft())],
    ['discard', 'removeItem', () => clearDraftRecovery('test-story')],
  ] as const)(
    'propagates %s storage failure without erasing the prior recovery',
    (_name, method, operation) => {
      writeDraftRecovery(draft());
      const original = localStorage.getItem(key);
      const failure = vi.spyOn(Storage.prototype, method).mockImplementation(() => {
        throw new Error('Storage unavailable');
      });

      expect(operation).toThrow('Storage unavailable');

      failure.mockRestore();
      expect(localStorage.getItem(key)).toBe(original);
    },
  );
});
