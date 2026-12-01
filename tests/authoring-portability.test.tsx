import React from 'react';
import * as JSXRuntime from 'react/jsx-runtime';
import ts from 'typescript';
import { beforeAll, describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { BASELINE, LEGACY_BASELINE, createDocument, parseDocument } from '../src/inspector/format';
import {
  canMoveAdded,
  duplicateAdded,
  migrateDocument,
  moveAdded,
  portableDocument,
} from '../src/inspector/document';
import { tsxSuggestions } from '../src/inspector/tsx';
import { DesignReplay } from '../src/inspector/DesignReplay';
import { ScenarioComposition } from '../src/workflows/ScenarioComposition';
import { CompositionWorkshop } from '../src/experiments/CompositionWorkshop';
import { EnvironmentContext } from '../src/workflows/environment';
import { mkdirSync, writeFileSync } from 'node:fs';
import { basename, dirname, join, resolve } from 'node:path';
import { createHash } from 'node:crypto';

function workshopDocument() {
  return portableDocument(
    {
      ...createDocument('windows-application--live', { locale: 'en', width: 1280, height: 800 }),
      composition: 'workshop',
      scene: { surface: 'workshop', scenario: 'default' },
      overrides: { 'lab.title': { text: 'Reconstructed Workshop' } },
    },
    [],
  );
}

function replayDocument() {
  const document = portableDocument(
    createDocument('windows-application--live', {
      locale: 'en',
      theme: 'light',
      width: 1280,
      height: 800,
    }),
    [
      {
        id: 'recorder.record-button',
        name: 'Record',
        source: 'app/quick/ExoSnap/Quick/RecordSplitButton.qml',
        component: 'Button',
      },
    ],
    { surface: 'record', scenario: 'ready' },
  );
  document.name = 'Reconstructed capture';
  document.overrides['recorder.record-button'] = {
    component: 'Button',
    styleTarget: 'component',
    text: 'Capture from TSX',
    style: { padding: 18, whiteSpace: 'nowrap' },
  };
  return document;
}

beforeAll(() => {
  globalThis.ResizeObserver = class {
    observe() {}
    unobserve() {}
    disconnect() {}
  };
});
describe('portable design handoff', () => {
  it('semantically compiles emitted product, Workshop and custom modules against the real repository imports', () => {
    const configPath = ts.findConfigFile(process.cwd(), ts.sys.fileExists, 'tsconfig.json')!;
    const config = ts.readConfigFile(configPath, ts.sys.readFile);
    expect(config.error).toBeUndefined();
    const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, dirname(configPath));
    expect(parsed.errors).toEqual([]);
    const product = replayDocument();
    const fixtures: [string, typeof product][] = [
      ['generated-product.tsx', product],
      ['generated-workshop.tsx', workshopDocument()],
      ['generated-custom.tsx', createDocument('custom-story')],
    ];
    const sources = new Map(
      fixtures.map(([name, document]) => [resolve('src/targets', name), tsxSuggestions(document)]),
    );
    const host = ts.createCompilerHost(parsed.options);
    const readSource = host.getSourceFile.bind(host);
    const readFile = host.readFile.bind(host);
    const fileExists = host.fileExists.bind(host);
    host.fileExists = (file) => sources.has(resolve(file)) || fileExists(file);
    host.readFile = (file) => sources.get(resolve(file)) ?? readFile(file);
    host.getSourceFile = (file, languageVersion, onError, createNew) => {
      const source = sources.get(resolve(file));
      return source === undefined
        ? readSource(file, languageVersion, onError, createNew)
        : ts.createSourceFile(file, source, languageVersion, true, ts.ScriptKind.TSX);
    };
    const program = ts.createProgram([...sources.keys()], parsed.options, host);
    const diagnostics = ts.getPreEmitDiagnostics(program);
    expect(
      ts.formatDiagnostics(diagnostics, {
        getCurrentDirectory: () => process.cwd(),
        getCanonicalFileName: (file) => file,
        getNewLine: () => '\n',
      }),
    ).toBe('');
    if (process.env.AUTHORING_REPLAY_EVIDENCE_DIR) {
      mkdirSync(process.env.AUTHORING_REPLAY_EVIDENCE_DIR, { recursive: true });
      for (const [file, source] of sources)
        writeFileSync(join(process.env.AUTHORING_REPLAY_EVIDENCE_DIR, basename(file)), source);
      writeFileSync(
        join(process.env.AUTHORING_REPLAY_EVIDENCE_DIR, 'semantic-compilation.json'),
        JSON.stringify(
          {
            generatedBy: 'tsxSuggestions',
            compiledBy: 'typescript.createProgram',
            configuration: 'tsconfig.json',
            realRepositoryImports: true,
            modules: ['generated-product.tsx', 'generated-workshop.tsx', 'generated-custom.tsx'],
            sourceSHA256: Object.fromEntries(
              [...sources].map(([file, source]) => [
                basename(file),
                createHash('sha256').update(source).digest('hex'),
              ]),
            ),
            diagnostics: [],
          },
          null,
          2,
        ),
      );
    }
  }, 20_000);

  it('validates composition identity and refuses a TSX product that cannot be reconstructed', () => {
    const base = createDocument('windows-application--live');
    expect(() => parseDocument(JSON.stringify({ ...base, composition: ['product'] }))).toThrow(
      'composition',
    );
    expect(() => parseDocument(JSON.stringify({ ...base, composition: 'product' }))).toThrow(
      'requires a scene',
    );
    expect(() =>
      tsxSuggestions({
        ...base,
        composition: 'product',
        scene: { surface: 'unregistered', scenario: 'ready' },
      }),
    ).toThrow('Unsupported product scene');
    const legacyWorkshop = {
      ...createDocument('design-lab-compositions--workshop'),
      composition: undefined,
      scene: { surface: 'record', scenario: 'ready' },
    };
    expect(tsxSuggestions(legacyWorkshop)).toContain('<CompositionWorkshop />');
    expect(tsxSuggestions({ ...legacyWorkshop, composition: 'product' })).toContain(
      '<ScenarioComposition scene={design.scene!} />',
    );
  });

  it('compiles and renders the actual exported Workshop module with its authored content and live handlers', () => {
    const document = workshopDocument();
    const source = tsxSuggestions(document);
    const compiled = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
      },
      reportDiagnostics: true,
    });
    expect(compiled.diagnostics).toEqual([]);
    const exports: { default?: React.ComponentType } = {};
    const modules: Record<string, unknown> = {
      'react/jsx-runtime': JSXRuntime,
      '../inspector/DesignReplay': { DesignReplay },
      '../experiments/CompositionWorkshop': { CompositionWorkshop },
      '../foundations/global.css': {},
    };
    new Function('require', 'exports', compiled.outputText)((name: string) => {
      if (!(name in modules)) throw new Error(`Unexpected generated import ${name}`);
      return modules[name];
    }, exports);
    const Reconstructed = exports.default!;
    render(<Reconstructed />);
    expect(screen.getByText('Reconstructed Workshop')).toBeInTheDocument();
    expect(screen.getByRole('progressbar', { name: 'Preview progress' })).toHaveAttribute(
      'aria-valuenow',
      '32',
    );
    fireEvent.click(screen.getByRole('button', { name: 'Simulate progress' }));
    expect(screen.getByRole('progressbar', { name: 'Preview progress' })).toHaveAttribute(
      'aria-valuenow',
      '49',
    );
    if (process.env.AUTHORING_REPLAY_EVIDENCE_DIR) {
      mkdirSync(process.env.AUTHORING_REPLAY_EVIDENCE_DIR, { recursive: true });
      writeFileSync(
        join(process.env.AUTHORING_REPLAY_EVIDENCE_DIR, 'generated-workshop.tsx'),
        source,
      );
      writeFileSync(
        join(process.env.AUTHORING_REPLAY_EVIDENCE_DIR, 'compiled-workshop.cjs'),
        compiled.outputText,
      );
    }
  });

  it('preserves legacy provenance until explicit migration and rejects unsupported provenance', () => {
    const legacy = { ...createDocument('test'), baseline: LEGACY_BASELINE };
    expect(parseDocument(JSON.stringify(legacy)).baseline).toBe(LEGACY_BASELINE);
    expect(migrateDocument(legacy)).toMatchObject({
      baseline: BASELINE,
      originBaseline: LEGACY_BASELINE,
    });
    expect(() => parseDocument(JSON.stringify({ ...legacy, originBaseline: 'made-up' }))).toThrow(
      'provenance',
    );
    expect(() => tsxSuggestions(legacy)).toThrow('Migrate');
  });

  it('moves and duplicates only added branches without parent cycles or stale free-layout coordinates', () => {
    const document = createDocument('test');
    document.added = [
      { id: 'card', parentId: 'frame-a', component: 'Card', text: 'Card' },
      { id: 'button', parentId: 'card', component: 'Button', text: 'Action' },
    ];
    document.overrides.card = {
      style: { position: 'absolute', left: 48, top: 16, order: 2, width: 220 },
    };
    const nodes = [
      { id: 'frame-a', name: 'A', container: true },
      { id: 'frame-b', name: 'B', container: true },
      { id: 'card', name: 'Card', container: true },
      { id: 'button', name: 'Button', container: false },
    ];
    expect(canMoveAdded(document, 'frame-a', 'frame-b', nodes)).toBe(false);
    expect(canMoveAdded(document, 'card', 'button', nodes)).toBe(false);
    expect(canMoveAdded(document, 'card', 'card', nodes)).toBe(false);
    const moved = moveAdded(document, 'card', 'frame-b', nodes);
    expect(moved.added[0]).toMatchObject({ id: 'card', parentId: 'frame-b' });
    expect(moved.added[1].parentId).toBe('card');
    expect(moved.overrides.card.style).toEqual({ width: 220 });
    let count = 0;
    const copy = duplicateAdded(moved, 'card', () => `copy-${++count}`);
    expect(copy.document.added).toHaveLength(4);
    expect(copy.document.added[3].parentId).toBe(copy.id);
    expect(parseDocument(JSON.stringify(copy.document))).toEqual(copy.document);
  });

  it('compiles exported TSX and reconstructs the real shared composition, overrides and working handlers', () => {
    const document = replayDocument();
    const source = tsxSuggestions(document);
    const compiled = ts.transpileModule(source, {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
      },
      reportDiagnostics: true,
    });
    expect(compiled.diagnostics).toEqual([]);
    const exports: { default?: React.ComponentType } = {};
    const modules: Record<string, unknown> = {
      'react/jsx-runtime': JSXRuntime,
      '../inspector/DesignReplay': { DesignReplay },
      '../workflows/ScenarioComposition': { ScenarioComposition },
      '../foundations/global.css': {},
    };
    new Function('require', 'exports', compiled.outputText)((name: string) => {
      if (!(name in modules)) throw new Error(`Unexpected generated import ${name}`);
      return modules[name];
    }, exports);
    const Reconstructed = exports.default!;
    render(
      <EnvironmentContext.Provider
        value={{
          scene: { surface: 'settings', scenario: 'settings-standard', revision: 3 },
          setGlobals: () => {},
          setViewport: () => {},
          setReference: () => {},
        }}
      >
        <Reconstructed />
      </EnvironmentContext.Provider>,
    );
    const button = screen.getByRole('button', { name: 'Capture from TSX' });
    expect(button).toHaveStyle({ padding: '18px', whiteSpace: 'nowrap' });
    expect(screen.getByTestId('design-replay')).toHaveStyle({ width: '1280px', height: '800px' });
    fireEvent.click(button);
    expect(screen.getByRole('button', { name: 'Pause' })).toBeEnabled();
    const evidence = process.env.AUTHORING_REPLAY_EVIDENCE_DIR;
    if (evidence) {
      mkdirSync(evidence, { recursive: true });
      writeFileSync(join(evidence, 'generated-replay.tsx'), source);
      writeFileSync(join(evidence, 'compiled-replay.cjs'), compiled.outputText);
      writeFileSync(
        join(evidence, 'replay-verification.json'),
        JSON.stringify(
          {
            generatedBy: 'tsxSuggestions',
            compiledBy: 'typescript.transpileModule',
            sourceSHA256: createHash('sha256').update(source).digest('hex'),
            diagnostics: compiled.diagnostics,
            assertions: [
              'actual generated default component rendered',
              'ambient Settings scene did not replace exported Recorder scene',
              'authored Button label/padding/white-space matched',
              'logical dimensions 1280x800 matched',
              'original Record handler transitioned to visible enabled Pause',
            ],
          },
          null,
          2,
        ),
      );
    }
  });

  it('exports an explicit composition wrapper for an unknown custom scene', () => {
    const document = {
      ...createDocument('custom-story'),
      scene: { surface: 'custom-surface', scenario: 'custom-scenario' },
    };
    const source = tsxSuggestions(document);
    expect(source).toContain('{ children }: { children: ReactNode }');
    expect(source).not.toContain('import { ScenarioComposition }');
  });
});
