import { useEffect, useRef, useState, type Dispatch } from 'react';
import { Button, Dialog, IconButton, Notice, Select, TextField } from '../../components';
import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';
import {
  editorProjectDirty,
  type EditorAction,
  type EditorProjectError,
  type EditorState,
} from '../../mocks/editor';
import { useDevelopmentTarget } from '../../targets/development';

// Store errors follow the pinned native German catalog. The two transaction
// fixture errors describe browser outcomes; the model retains its raw detail.
const projectErrorGerman: Record<EditorProjectError, string> = {
  conflict:
    'Dieses Projekt wurde außerhalb des Editors geändert. Verwende „Speichern unter“, um deine Änderungen zu behalten.',
  occupied: 'Wähle einen neuen Projektnamen, um die vorhandene Datei zu behalten.',
  unsupported: 'Dieses Projekt verwendet eine nicht unterstützte Dateiversion.',
  damaged: 'Das Projekt ist nicht lesbar oder beschädigt.',
  'write-failed':
    'Das Projekt konnte nicht gespeichert werden. Deine Änderungen und die zuvor gespeicherte Datei bleiben erhalten. Versuche es erneut oder wähle einen anderen Dateinamen.',
  changed: 'Der Arbeitsbereich wurde nach der Prüfung geändert. Prüfe ihn und versuche es erneut.',
};

export function EditorProjectAccess({
  state,
  dispatch,
}: {
  state: EditorState;
  dispatch: Dispatch<EditorAction>;
}) {
  const text = useText();
  const development = useDevelopmentTarget() && state.development;
  return (
    <Editable
      id="editor.project-access"
      name="Project actions"
      source="app/quick/ExoSnap/Quick/EditProjectActions.qml"
      layout="flow"
      className="editor-project-access"
    >
      <IconButton
        icon="layers"
        label={
          development && state.project.operation
            ? text('Projekt wird verarbeitet', 'Project operation in progress')
            : editorProjectDirty(state)
              ? text('Projekt (ungespeicherte Änderungen)', 'Project (unsaved changes)')
              : text('Projekt', 'Project')
        }
        selected={state.project.dialog === 'menu'}
        disabled={development && Boolean(state.project.operation)}
        onClick={() =>
          dispatch({
            type: 'PROJECT_DIALOG',
            dialog: state.project.dialog === 'menu' ? 'none' : 'menu',
          })
        }
      />
      {(editorProjectDirty(state) || state.project.recovery) && (
        <i className="editor-project-dirty" aria-hidden="true" />
      )}
    </Editable>
  );
}

export function EditorProjectStatus({ state }: { state: EditorState }) {
  const text = useText();
  const development = useDevelopmentTarget() && state.development;
  if (!development) return null;
  const operation = state.project.operation;
  const status = operation
    ? operation.kind === 'save'
      ? text('Projekt wird gespeichert…', 'Saving project…')
      : text('Projekt wird geöffnet…', 'Opening project…')
    : state.project.recovered
      ? text('Wiederhergestellte Kopie', 'Recovered copy')
      : editorProjectDirty(state)
        ? text('Ungespeicherte Änderungen', 'Unsaved changes')
        : !state.project.path
          ? text('Noch nicht gespeichert', 'Not saved yet')
          : text('Gespeichert', 'Saved');
  return (
    <Editable
      id="editor.project-status"
      name="Project save state"
      source="app/quick/ExoSnap/Quick/EditProjectActions.qml"
      layout="flow"
      className="editor-project-status"
    >
      <div role="status" aria-label={text('Projektstatus', 'Project status')} aria-live="polite">
        <strong title={state.project.name}>{state.project.name}</strong>
        <span
          className={
            operation || editorProjectDirty(state) ? 'editor-project-status-pending' : undefined
          }
        >
          {status}
        </span>
      </div>
      {state.project.recovered && (
        <p>
          {text(
            'Mit Speichern unter bleibt die Kopie erhalten. Der ursprüngliche Projektstand bleibt bestehen.',
            'Save As keeps the recovered copy and preserves the original project.',
          )}
        </p>
      )}
    </Editable>
  );
}

export function EditorProjectDialogs({
  state,
  dispatch,
}: {
  state: EditorState;
  dispatch: Dispatch<EditorAction>;
}) {
  const text = useText();
  const development = useDevelopmentTarget() && state.development;
  const [nameDraft, setNameDraft] = useState({
    project: state.project.name,
    value: state.project.name,
  });
  const [selected, setSelected] = useState('');
  const menu = useRef<HTMLDivElement>(null);
  const project = state.project;
  const germanError =
    development && project.errorKind && Object.hasOwn(projectErrorGerman, project.errorKind)
      ? projectErrorGerman[project.errorKind]
      : undefined;
  const name = development && nameDraft.project !== project.name ? project.name : nameDraft.value;
  const setName = (value: string) => setNameDraft({ project: project.name, value });
  const open = project.dialog;
  const close = () => dispatch({ type: 'PROJECT_CANCEL' });
  useEffect(() => {
    if (open !== 'menu') return;
    menu.current?.querySelector<HTMLButtonElement>('button')?.focus();
    const outside = (event: PointerEvent) => {
      if (
        !menu.current?.contains(event.target as Node) &&
        !(event.target as HTMLElement).closest('[data-editable-id="editor.project-access"]')
      )
        dispatch({ type: 'PROJECT_CANCEL' });
    };
    document.addEventListener('pointerdown', outside);
    return () => document.removeEventListener('pointerdown', outside);
  }, [open, dispatch]);
  const cancel = (
    <Button data-dialog-initial-focus="true" onClick={close}>
      {text('Abbrechen', 'Cancel')}
    </Button>
  );
  const save = () => dispatch({ type: 'PROJECT_SAVE', name: project.name });
  const saveAs = (copy = false) => {
    setName(copy ? project.name.replace(/\.exoproj$/i, '') + ' copy.exoproj' : project.name);
    dispatch({ type: 'PROJECT_DIALOG', dialog: 'save' });
  };
  return (
    <>
      {open === 'menu' && (
        <div
          className="editor-project-menu"
          role="menu"
          aria-label={text('Projekt', 'Project')}
          ref={menu}
          onKeyDown={(event) => {
            const buttons = Array.from(
              menu.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') || [],
            );
            const current = buttons.indexOf(document.activeElement as HTMLButtonElement);
            if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              close();
            } else if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
              event.preventDefault();
              buttons[
                event.key === 'Home'
                  ? 0
                  : event.key === 'End'
                    ? buttons.length - 1
                    : (current + (event.key === 'ArrowDown' ? 1 : buttons.length - 1)) %
                      buttons.length
              ]?.focus();
            }
          }}
        >
          <p title={project.name}>{project.name}</p>
          <button
            role="menuitem"
            type="button"
            onClick={() => dispatch({ type: 'PROJECT_REQUEST', action: 'new' })}
          >
            {text('Neues Projekt', 'New project')}
            <kbd>Ctrl+N</kbd>
          </button>
          <button
            role="menuitem"
            type="button"
            onClick={() => dispatch({ type: 'PROJECT_DIALOG', dialog: 'open' })}
          >
            {text('Projekt öffnen…', 'Open project…')}
            <kbd>Ctrl+O</kbd>
          </button>
          <button role="menuitem" type="button" onClick={save}>
            {text('Projekt speichern', 'Save project')}
            <kbd>Ctrl+S</kbd>
          </button>
          <button
            role="menuitem"
            type="button"
            onClick={() => {
              saveAs();
            }}
          >
            {text('Projekt speichern unter…', 'Save project as…')}
            <kbd>Ctrl+Shift+S</kbd>
          </button>
          {project.recovery && (
            <button
              role="menuitem"
              type="button"
              onClick={() => dispatch({ type: 'PROJECT_DIALOG', dialog: 'recovery' })}
            >
              {text('Projekt wiederherstellen…', 'Recover project…')}
            </button>
          )}
        </div>
      )}
      <div className="editor-project-dialogs">
        <Dialog
          open={open === 'discard'}
          title={text(
            'Änderungen vor dem Fortfahren speichern?',
            'Save changes before continuing?',
          )}
          onClose={close}
          footer={
            <>
              {cancel}
              <Button tone="destructive" onClick={() => dispatch({ type: 'PROJECT_DISCARD' })}>
                {text('Verwerfen', 'Discard')}
              </Button>
              <Button tone="primary" onClick={save}>
                {text('Speichern', 'Save')}
              </Button>
            </>
          }
        >
          <p>{project.name}</p>
        </Dialog>
        <Dialog
          open={open === 'save'}
          title={text('Projekt speichern unter', 'Save project as')}
          onClose={close}
          footer={
            <>
              {cancel}
              <Button
                tone="primary"
                disabled={!name.trim()}
                onClick={() =>
                  dispatch({ type: 'PROJECT_SAVE', name, ...(development ? { saveAs: true } : {}) })
                }
              >
                {text('Speichern', 'Save')}
              </Button>
            </>
          }
        >
          <div className="editor-dialog-fields">
            <TextField
              label={text('Projektdatei', 'Project file')}
              value={name}
              onChange={setName}
            />
            <p className="editor-secondary">
              {text(
                'Eine Projektkopie wird in dieser simulierten Sitzung behalten.',
                'A project snapshot is retained in this simulated session.',
              )}
            </p>
          </div>
        </Dialog>
        <Dialog
          open={open === 'open'}
          title={text('Projekt öffnen', 'Open project')}
          onClose={close}
          footer={
            <>
              {cancel}
              <Button
                tone="primary"
                disabled={!project.savedProjects.length}
                onClick={() =>
                  dispatch({
                    type: 'PROJECT_OPEN_SAVED',
                    id: selected || project.savedProjects[0].id,
                  })
                }
              >
                {text('Öffnen', 'Open')}
              </Button>
            </>
          }
        >
          <div className="editor-dialog-fields">
            {project.savedProjects.length ? (
              <Select
                label={text('Projektdatei', 'Project file')}
                value={selected || project.savedProjects[0].id}
                onChange={setSelected}
                options={project.savedProjects.map((saved) => ({
                  value: saved.id,
                  label: saved.name,
                }))}
              />
            ) : (
              <p>
                {text(
                  'Speichere zuerst ein Projekt, um es in dieser Sitzung wieder zu öffnen.',
                  'Save a project first to reopen its snapshot in this session.',
                )}
              </p>
            )}
            <p className="editor-secondary">
              {text(
                'Beispielprojekte dieser Sitzung · keine Dateisystemzugriffe',
                'Session fixture projects · no filesystem access',
              )}
            </p>
          </div>
        </Dialog>
        <Dialog
          open={open === 'recovery'}
          title={text('Editor-Projekt wiederherstellen', 'Recover an editor project')}
          onClose={close}
          footer={
            <>
              {cancel}
              <Button
                tone="primary"
                disabled={!project.recovery}
                onClick={() => dispatch({ type: 'PROJECT_REQUEST', action: 'recover' })}
              >
                {text('Öffnen', 'Open')}
              </Button>
            </>
          }
        >
          {development && (
            <p className="editor-project-recovery-note">
              {text(
                'Die Wiederherstellung öffnet eine ungespeicherte Kopie. Der Wiederherstellungsstand bleibt bis zum erfolgreichen Speichern erhalten.',
                'Recovery opens an unsaved copy. Its recovery snapshot stays available until an explicit save succeeds.',
              )}
            </p>
          )}
          <Select
            label={text('Wiederherstellung', 'Recovery')}
            value="recovery"
            onChange={() => {}}
            options={[
              {
                value: 'recovery',
                label: text(
                  'Ridge Run — Wiederherstellungsbeispiel',
                  'Ridge Run — recovery fixture',
                ),
              },
            ]}
          />
        </Dialog>
        <Dialog
          open={open === 'error'}
          title={text('Editor-Projekt', 'Editor project')}
          onClose={close}
          footer={
            <>
              <Button data-dialog-initial-focus="true" onClick={close}>
                OK
              </Button>
              {development && project.errorKind === 'write-failed' && (
                <Button onClick={save}>{text('Erneut versuchen', 'Try again')}</Button>
              )}
              {development &&
                ['write-failed', 'conflict', 'occupied'].includes(project.errorKind ?? '') && (
                  <Button tone="primary" onClick={() => saveAs(true)}>
                    {text('Projekt speichern unter…', 'Save project as…')}
                  </Button>
                )}
            </>
          }
        >
          <Notice
            tone="error"
            title={
              development &&
              ['write-failed', 'conflict', 'occupied'].includes(project.errorKind ?? '')
                ? text('Projekt wurde nicht gespeichert', 'Project was not saved')
                : development && project.errorKind === 'changed'
                  ? text('Projekt wurde geändert', 'Project changed')
                  : text('Projekt konnte nicht geöffnet werden', 'Project could not be opened')
            }
          >
            {germanError ? text(germanError, project.message) : project.message}
          </Notice>
        </Dialog>
      </div>
    </>
  );
}
