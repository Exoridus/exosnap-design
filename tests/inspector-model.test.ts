import { describe, expect, it } from 'vitest';
import {
  createDocument,
  parseDocument,
  encodeShare,
  decodeShare,
  cssSuggestions,
} from '../src/inspector/format';
import { History } from '../src/inspector/history';
import { migrateDocument } from '../src/inspector/document';
import { snapValue, resizeBox } from '../src/inspector/snapping';

describe('portable inspector documents', () => {
  it('retains stable references and appearance through an export/share round trip', () => {
    const document = createDocument('recorder-main', { theme: 'light', width: 960 });
    document.overrides['recorder.toolbar'] = { style: { gap: 24, color: 'var(--exo-accent)' } };
    expect(parseDocument(JSON.stringify(document)).overrides['recorder.toolbar'].style?.gap).toBe(
      24,
    );
    expect(decodeShare(encodeShare(document))).toEqual(document);
  });
  it('preserves compact auxiliary window dimensions through validation and sharing', () => {
    const document = createDocument('windows-auxiliary--updater', { width: 480, height: 176 });
    expect(decodeShare(encodeShare(document)).globals).toMatchObject({ width: 480, height: 176 });
  });
  it.each([
    { background: 'url(https://tracker.invalid/pixel)' },
    { color: 'var(--unknown-token)' },
    { position: 'fixed' },
    { width: 'expression(alert(1))' },
    { opacity: -1 },
    { width: 'bananas' },
    { display: 24 },
    { color: '#xyz' },
  ])('rejects unsafe or unsupported style values before applying them: %j', (style) => {
    const document = createDocument('test');
    expect(() =>
      parseDocument(JSON.stringify({ ...document, overrides: { a: { style } } })),
    ).toThrow();
  });
  it('rejects unknown versions, prototype keys, invalid parents and oversized imports', () => {
    const document = createDocument('test');
    expect(() => parseDocument(JSON.stringify({ ...document, componentVersion: '999' }))).toThrow(
      /version/i,
    );
    expect(() =>
      parseDocument(
        JSON.stringify(document).replace('"overrides":{}', '"overrides":{"__proto__":{}}'),
      ),
    ).toThrow();
    document.added = [{ id: 'a', parentId: 'a', component: 'Button', text: 'Bad' }];
    expect(() => parseDocument(JSON.stringify(document))).toThrow(/parent|cycle/i);
    expect(() => parseDocument(' '.repeat(600_000))).toThrow(/large|size/i);
  });
  it.each(['theme', 'accent', 'locale'] as const)(
    'rejects an array masquerading as the %s scalar',
    (key) => {
      const document = createDocument('test');
      expect(() =>
        parseDocument(
          JSON.stringify({
            ...document,
            globals: { ...document.globals, [key]: [document.globals[key]] },
          }),
        ),
      ).toThrow(/theme|locale|accent/i);
    },
  );
  it('rejects an array masquerading as an added component type', () => {
    const document = createDocument('test');
    expect(() =>
      parseDocument(
        JSON.stringify({
          ...document,
          added: [{ id: 'new-button', parentId: 'frame', component: ['Button'], text: 'Action' }],
        }),
      ),
    ).toThrow(/component/i);
  });
  it('round-trips explicit Target review status and rejects unsupported approval metadata', () => {
    const document = { ...createDocument('test'), target: { status: 'approved' } };
    expect(parseDocument(JSON.stringify(document))).toEqual(document);
    expect(decodeShare(encodeShare(document as ReturnType<typeof createDocument>))).toEqual(
      document,
    );
    for (const target of [
      null,
      { status: ['approved'] },
      { status: 'accepted' },
      { approved: true },
    ])
      expect(() => parseDocument(JSON.stringify({ ...document, target }))).toThrow(/target/i);
  });
  it('requires a new review after migrating an approved historical Target', () => {
    const migrated = migrateDocument({
      ...createDocument('test'),
      baseline: '69a17774178de752f59305330ba05a3a8ec08a8a',
      target: { status: 'approved' },
    });
    expect(migrated.target?.status).toBe('proposed');
    expect(migrated.originBaseline).toBe('69a17774178de752f59305330ba05a3a8ec08a8a');
  });
  it('exports source-oriented CSS without executable content', () => {
    const document = createDocument('recorder');
    document.overrides['record.button'] = {
      text: 'Start',
      style: { paddingLeft: 24, gridColumn: 2 },
    };
    const css = cssSuggestions(document, [
      { id: 'record.button', name: 'Record', source: 'qml/Recorder.qml' },
    ]);
    expect(css).toContain('qml/Recorder.qml');
    expect(css).toContain('padding-left: 24px');
    expect(css).toContain('grid-column: 2;');
    expect(css).toContain('[data-editable-id="record.button"]');
  });
});

describe('authoring history', () => {
  it('coalesces a full drag into one undo operation and clears an abandoned redo branch', () => {
    const history = new History({ width: 100 });
    history.begin();
    history.set({ width: 120 });
    history.set({ width: 160 });
    history.commit();
    expect(history.undo()).toEqual({ width: 100 });
    expect(history.redo()).toEqual({ width: 160 });
    history.undo();
    history.set({ width: 104 });
    expect(history.canRedo).toBe(false);
    expect(history.undo()).toEqual({ width: 100 });
  });
});

describe('layout manipulation', () => {
  it('snaps to nearby sibling centers before the grid, and honors a zoom-corrected delta', () => {
    expect(snapValue(101, [100, 240], 8, 4)).toEqual({ value: 100, guide: 100 });
    expect(snapValue(75, [], 8, 4).value).toBe(72);
    expect(resizeBox({ width: 100, height: 80 }, { x: 24, y: 16 }, 0.5, 'se', false)).toEqual({
      width: 148,
      height: 112,
    });
  });
  it('does not create negative or zero dimensions when dragged across the opposite edge', () => {
    expect(resizeBox({ width: 100, height: 80 }, { x: -500, y: -500 }, 1, 'se', false)).toEqual({
      width: 8,
      height: 8,
    });
  });
  it('preserves the unaffected dimension when resizing just one edge', () => {
    expect(resizeBox({ width: 100, height: 83 }, { x: 24, y: 0 }, 1, 'e')).toEqual({
      width: 128,
      height: 83,
    });
  });
});
