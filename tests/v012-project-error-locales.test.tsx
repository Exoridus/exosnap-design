import { render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import { DesignContext } from '../src/inspector/context';
import { createDocument } from '../src/inspector/format';
import { createEditorState, type EditorProjectError, type EditorState } from '../src/mocks/editor';
import { DEVELOPMENT_REFERENCE } from '../src/targets/developmentReference';
import { ThemeProvider } from '../src/tokens/theme';
import { EditorProjectDialogs } from '../src/windows/editor/EditorProjectActions';

function fixture(state: EditorState, locale: 'de' | 'en', development = true) {
  const document = {
    ...createDocument('project-error-locale', { locale }),
    ...(development ? { development: DEVELOPMENT_REFERENCE } : {}),
  };
  return (
    <ThemeProvider locale={locale}>
      <DesignContext.Provider
        value={{
          document,
          enabled: false,
          selected: null,
          registry: new Map(),
          register: () => () => {},
          select: () => {},
          change: () => {},
          patch: () => {},
        }}
      >
        <EditorProjectDialogs state={state} dispatch={vi.fn()} />
      </DesignContext.Provider>
    </ThemeProvider>
  );
}

const translated: [EditorProjectError, string][] = [
  [
    'conflict',
    'Dieses Projekt wurde außerhalb des Editors geändert. Verwende „Speichern unter“, um deine Änderungen zu behalten.',
  ],
  ['occupied', 'Wähle einen neuen Projektnamen, um die vorhandene Datei zu behalten.'],
  ['unsupported', 'Dieses Projekt verwendet eine nicht unterstützte Dateiversion.'],
  ['damaged', 'Das Projekt ist nicht lesbar oder beschädigt.'],
  [
    'write-failed',
    'Das Projekt konnte nicht gespeichert werden. Deine Änderungen und die zuvor gespeicherte Datei bleiben erhalten. Versuche es erneut oder wähle einen anderen Dateinamen.',
  ],
  [
    'changed',
    'Der Arbeitsbereich wurde nach der Prüfung geändert. Prüfe ihn und versuche es erneut.',
  ],
];

it.each(translated)(
  'renders %s in the live locale without rewriting the model detail',
  (errorKind, german) => {
    const state = createEditorState('v012-project-ready', true);
    state.project = {
      ...state.project,
      dialog: 'error',
      errorKind,
      message: `Specific ${errorKind} detail`,
    };
    const original = structuredClone(state.project);
    const view = render(fixture(state, 'de'));
    expect(screen.getByRole('alert')).toHaveTextContent(german);
    view.rerender(fixture(state, 'en'));
    expect(screen.getByRole('alert')).toHaveTextContent(original.message);
    view.rerender(fixture(state, 'de'));
    expect(screen.getByRole('alert')).toHaveTextContent(german);
    expect(state.project).toEqual(original);
  },
);

it('keeps the released error body unchanged in German', () => {
  const state = createEditorState('v012-project-conflict', true);
  const original = state.project.message;
  render(fixture(state, 'de', false));
  expect(screen.getByRole('alert')).toHaveTextContent(original);
});

it('keeps specific model detail when no known error kind is available', () => {
  const state = createEditorState('v012-project-ready', true);
  state.project = {
    ...state.project,
    dialog: 'error',
    errorKind: undefined,
    message: 'Specific fixture failure detail',
  };
  render(fixture(state, 'de'));
  expect(screen.getByRole('alert')).toHaveTextContent(state.project.message);
});
