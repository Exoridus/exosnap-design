import React from 'react';
import * as JSXRuntime from 'react/jsx-runtime';
import ts from 'typescript';
import { resolve } from 'node:path';
import { describe, expect, it } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { createDocument } from '../src/inspector/format';
import { tsxSuggestions } from '../src/inspector/tsx';
import { DesignReplay } from '../src/inspector/DesignReplay';
import { CompositionWorkshop } from '../src/experiments/CompositionWorkshop';
import type { DesignDocument } from '../src/inspector/types';
import { builtinTargets } from '../src/targets/catalog';
import { ScenarioComposition } from '../src/workflows/ScenarioComposition';

function workshopDocument(): DesignDocument {
  return {
    ...createDocument('design-lab-compositions--workshop', { locale: 'en' }),
    overrides: {
      'lab.title': { text: 'Stable exported design' },
      'lab.cards': { style: { paddingLeft: 35, padding: 12 } },
    },
    tokens: { text: '#ffffff', background: '#222222' },
    sources: {
      'lab.title': { name: 'Title', component: 'Text' },
      'lab.cards': { name: 'Cards', parentId: 'lab.root' },
    },
    added: [
      { id: 'later-name', parentId: 'lab.cards', component: 'Text', text: 'First addition' },
      { id: 'earlier-name', parentId: 'lab.cards', component: 'Text', text: 'Second addition' },
    ],
  };
}

describe('repository-native TSX exports', () => {
  it('produces the same source when unordered document maps arrive in a different insertion order', () => {
    const first = workshopDocument();
    const reordered: DesignDocument = {
      ...Object.fromEntries(Object.entries(first).reverse()),
      overrides: Object.fromEntries(Object.entries(first.overrides).reverse()),
      sources: Object.fromEntries(
        Object.entries(first.sources!)
          .reverse()
          .map(([id, value]) => [id, Object.fromEntries(Object.entries(value).reverse())]),
      ),
      tokens: Object.fromEntries(Object.entries(first.tokens).reverse()),
      globals: {
        height: first.globals.height,
        width: first.globals.width,
        locale: first.globals.locale,
        accent: first.globals.accent,
        theme: first.globals.theme,
      },
    } as DesignDocument;
    expect(tsxSuggestions(reordered)).toBe(tsxSuggestions(first));
  });

  it('preserves ordered additions and CSS shorthand precedence when reconstructing the exported module', () => {
    const document = workshopDocument();
    document.overrides['lab.title'].style = { paddingLeft: 35, padding: 12 };
    document.tokens = { background: '#111111', '--exo-background': '#222222' };
    const compiled = ts.transpileModule(tsxSuggestions(document), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    });
    const modules: Record<string, unknown> = {
      'react/jsx-runtime': JSXRuntime,
      '../inspector/DesignReplay': { DesignReplay },
      '../experiments/CompositionWorkshop': { CompositionWorkshop },
      '../foundations/global.css': {},
    };
    const exported: { default?: React.ComponentType; design?: DesignDocument } = {};
    new Function('require', 'exports', compiled.outputText)((name: string) => {
      if (!(name in modules)) throw new Error(`Unexpected generated import ${name}`);
      return modules[name];
    }, exported);
    const Replay = exported.default!;
    render(<Replay />);
    expect(screen.getByText('Stable exported design')).toHaveStyle({ paddingLeft: '12px' });
    expect(screen.getByTestId('design-replay').style.getPropertyValue('--exo-background')).toBe(
      '#222222',
    );
    expect(
      screen
        .getByText('First addition')
        .compareDocumentPosition(screen.getByText('Second addition')) &
        Node.DOCUMENT_POSITION_FOLLOWING,
    ).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(exported.design?.added.map((item) => item.text)).toEqual([
      'First addition',
      'Second addition',
    ]);
  });

  // Compiling the complete shared import graph needs a larger budget on cold CI workers.
  it('typechecks the actual emitted product, Workshop, development and custom exports with their real imports', () => {
    const workshop = workshopDocument();
    const product: DesignDocument = {
      ...createDocument('windows-application--live'),
      composition: 'product',
      scene: { surface: 'record', scenario: 'ready' },
    };
    const custom = createDocument('custom-composition');
    const files = new Map(
      [product, workshop, custom, ...builtinTargets.map((item) => item.document)].map(
        (document, index) => [
          resolve(`src/targets/qualification-export-${index}.tsx`),
          tsxSuggestions(document),
        ],
      ),
    );
    const config = ts.readConfigFile(resolve('tsconfig.json'), ts.sys.readFile);
    const options = ts.parseJsonConfigFileContent(config.config, ts.sys, process.cwd()).options;
    const host = ts.createCompilerHost(options);
    const readSource = host.getSourceFile.bind(host);
    host.getSourceFile = (name, languageVersion, onError, shouldCreateNewSourceFile) =>
      files.has(name)
        ? ts.createSourceFile(name, files.get(name)!, languageVersion, true, ts.ScriptKind.TSX)
        : readSource(name, languageVersion, onError, shouldCreateNewSourceFile);
    const program = ts.createProgram([...files.keys()], options, host);
    const diagnostics = ts.getPreEmitDiagnostics(program);
    expect(
      ts.formatDiagnosticsWithColorAndContext(diagnostics, {
        getCurrentDirectory: () => process.cwd(),
        getCanonicalFileName: (name) => name,
        getNewLine: () => '\n',
      }),
    ).toBe('');
  }, 20_000);

  it('runs the actual exported development module with its original installer handlers', () => {
    const source = builtinTargets.find(
      (item) => item.id === 'builtin:setup:v012-install',
    )!.document;
    const document = { ...source, globals: { ...source.globals, locale: 'en' as const } };
    const compiled = ts.transpileModule(tsxSuggestions(document), {
      compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX },
    });
    const modules: Record<string, unknown> = {
      'react/jsx-runtime': JSXRuntime,
      '../inspector/DesignReplay': { DesignReplay },
      '../workflows/ScenarioComposition': { ScenarioComposition },
      '../foundations/global.css': {},
    };
    const exported: { default?: React.ComponentType; design?: DesignDocument } = {};
    new Function('require', 'exports', compiled.outputText)((name: string) => {
      if (!(name in modules)) throw new Error(`Unexpected generated import ${name}`);
      return modules[name];
    }, exported);
    const Replay = exported.default!;
    render(<Replay />);
    expect(exported.design?.development).toEqual(document.development);
    expect(exported.design?.baseline).toBe(document.baseline);
    expect(screen.getByText(/For your Windows account/)).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: /^Install$/ }));
    expect(screen.getByRole('progressbar')).toBeInTheDocument();
  });
});
