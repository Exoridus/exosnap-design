import { describe, expect, it } from 'vitest';
import { portableDocument } from '../src/inspector/document';
import { createDocument, parseDocument } from '../src/inspector/format';
import type { DesignSource } from '../src/inspector/types';

describe('portable source metadata', () => {
  it('drops more than 500 inactive navigation mappings before validating the current export', () => {
    const document = createDocument('windows-application--live');
    document.sources = Object.fromEntries(
      Array.from({ length: 520 }, (_, index) => [
        `historical.${index}`,
        { name: `Inactive surface ${index}`, source: 'app/quick/ExoSnap/Quick/RecordPage.qml' },
      ]),
    );
    document.sources['settings.root'] = {
      name: 'Settings page',
      source: 'app/quick/ExoSnap/Quick/SettingsPage.qml',
    };
    const portable = portableDocument(
      document,
      [
        {
          id: 'settings.format',
          name: 'Recording format',
          parentId: 'settings.root',
          source: 'app/quick/ExoSnap/Quick/SettingsPage.qml',
        },
      ],
      { surface: 'settings', scenario: 'settings-standard' },
    );
    expect(Object.keys(portable.sources!).sort()).toEqual(['settings.format', 'settings.root']);
    expect(portable.sources?.['settings.root'].source).toBe(
      'app/quick/ExoSnap/Quick/SettingsPage.qml',
    );
    expect(parseDocument(JSON.stringify(portable))).toEqual(portable);
    expect(Object.keys(document.sources)).toHaveLength(521);
  });

  it('retains authored offscreen nodes, added branches and their ancestors while refreshing current registrations', () => {
    const document = createDocument('windows-application--live');
    const sources: Record<string, DesignSource> = {
      'application.root': { name: 'Application', source: 'app/quick/ExoSnap/Quick/Main.qml' },
      'recorder.root': { name: 'Recorder', parentId: 'application.root' },
      'recorder.actions': { name: 'Actions', parentId: 'recorder.root' },
      'recorder.record-button': {
        name: 'Record',
        component: 'Button',
        source: 'app/quick/ExoSnap/Quick/RecordButton.qml',
        parentId: 'recorder.actions',
      },
      'added.card': {
        name: 'Added card',
        component: 'Card',
        source: 'Added in design experiment',
        parentId: 'recorder.actions',
      },
      'added.text': {
        name: 'Added text',
        component: 'Text',
        source: 'Added in design experiment',
        parentId: 'added.card',
      },
      'settings.root': { name: 'Stale settings name', parentId: 'unrelated.navigation' },
      'unrelated.navigation': { name: 'Unrelated visited surface' },
    };
    document.sources = sources;
    document.overrides = { 'recorder.record-button': { text: 'Authored offscreen label' } };
    document.added = [
      { id: 'added.card', parentId: 'recorder.actions', component: 'Card', text: 'Added card' },
      { id: 'added.text', parentId: 'added.card', component: 'Text', text: 'Added text' },
    ];
    const portable = portableDocument(document, [
      {
        id: 'settings.root',
        name: 'Current settings page',
        source: 'app/quick/ExoSnap/Quick/SettingsPage.qml',
      },
    ]);
    expect(Object.keys(portable.sources!).sort()).toEqual([
      'added.card',
      'added.text',
      'application.root',
      'recorder.actions',
      'recorder.record-button',
      'recorder.root',
      'settings.root',
    ]);
    expect(portable.sources?.['recorder.record-button']).toEqual(sources['recorder.record-button']);
    expect(portable.sources?.['added.text']).toEqual(sources['added.text']);
    expect(portable.sources?.['settings.root']).toEqual({
      name: 'Current settings page',
      source: 'app/quick/ExoSnap/Quick/SettingsPage.qml',
    });
    expect(portable.overrides['recorder.record-button'].text).toBe('Authored offscreen label');
    expect(portable.added).toEqual(document.added);
  });

  it('terminates ancestor traversal for source cycles allowed by existing imported documents', () => {
    const document = createDocument('custom-story');
    document.sources = {
      first: { name: 'First', parentId: 'second' },
      second: { name: 'Second', parentId: 'first' },
      stale: { name: 'Unrelated' },
    };
    document.overrides.first = { text: 'Authored' };
    const portable = portableDocument(document, []);
    expect(Object.keys(portable.sources!).sort()).toEqual(['first', 'second']);
  });
});
