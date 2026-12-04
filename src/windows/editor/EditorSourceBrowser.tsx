import { useId, useRef, useState, type Dispatch } from 'react';
import {
  Button,
  Checkbox,
  Icon,
  IconButton,
  Menu,
  RidgeScene,
  Select,
  TextField,
} from '../../components';
import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';
import {
  sourceChoiceReview,
  timecode,
  type EditorAction,
  type EditorSource,
  type EditorState,
} from '../../mocks/editor';

import { EditorDialog } from './EditorDialog';
import { EditorProjectStatus } from './EditorProjectActions';

const SOURCE = 'app/quick/ExoSnap/Quick/';

export function EditorSourceCard({
  source,
  index,
  dispatch,
}: {
  source: EditorSource;
  index: number;
  dispatch: Dispatch<EditorAction>;
}) {
  const text = useText();
  const needsChoice = source.audioStreams.length > 0 && !source.selectedStreams.length;
  const add = () =>
    needsChoice
      ? dispatch({ type: 'SOURCE_CHOICE_OPEN', sourceId: source.id })
      : dispatch({ type: 'ADD_MEDIA', sourceId: source.id });
  return (
    <Editable
      id={`editor.source.${source.id}`}
      name={source.name}
      source={`${SOURCE}EditSourceBrowser.qml`}
      layout="flex"
      container
      className="editor-source-row"
    >
      <button
        className="editor-source-card"
        type="button"
        title={source.name}
        onClick={() =>
          source.available ? add() : dispatch({ type: 'RELINK', sourceId: source.id })
        }
        draggable={source.available}
        onDragStart={(event) =>
          event.dataTransfer.setData('application/x-exosnap-source', source.id)
        }
      >
        <span className="editor-source-thumbnail" aria-hidden="true">
          {!source.available ? (
            <Icon name="preview-broken" size={24} />
          ) : source.kind === 'audio' ? (
            <Icon name="speaker" size={24} />
          ) : (
            <RidgeScene thumbnail time={index * 40} />
          )}
        </span>
        <span>
          <strong>{source.name}</strong>
          <small>
            {!source.available
              ? text('Quelle nicht gefunden', 'Source not found')
              : needsChoice
                ? text('Audiostream auswählen…', 'Choose source audio…')
                : `${timecode(source.duration).slice(0, 5)} / ${source.kind === 'video' ? `${source.width} × ${source.height} / ${source.fps} fps` : text('Nur Audio', 'Audio only')}`}
          </small>
        </span>
        <Icon name={source.available ? 'plus' : 'refresh'} size={16} />
      </button>
      <Menu
        label={text(`${source.name} Aktionen`, `${source.name} actions`)}
        items={[
          {
            label: text('Zur Timeline hinzufügen', 'Add to timeline'),
            icon: 'plus',
            disabled: !source.available,
            onClick: add,
          },
          {
            label: text('Quellaudio wählen', 'Choose source audio'),
            icon: 'speaker',
            disabled: !source.available || !source.audioStreams.length,
            onClick: () => dispatch({ type: 'SOURCE_CHOICE_OPEN', sourceId: source.id }),
          },
          {
            label: text('Quelle neu verbinden', 'Relink source'),
            icon: 'refresh',
            onClick: () => dispatch({ type: 'RELINK', sourceId: source.id }),
          },
        ]}
      />
    </Editable>
  );
}

export function EditorSourceBrowser({
  state,
  dispatch,
  pinned = false,
  canPin = true,
  onPin,
  onClose,
}: {
  state: EditorState;
  dispatch: Dispatch<EditorAction>;
  pinned?: boolean;
  canPin?: boolean;
  onPin?: () => void;
  onClose?: () => void;
}) {
  const text = useText();
  const [search, setSearch] = useState('');
  const [importOpen, setImportOpen] = useState(false);
  const [fixture, setFixture] = useState<'intro' | 'commentary'>('intro');
  const [refreshed, setRefreshed] = useState(false);
  const tabRef = useRef<HTMLDivElement>(null);
  const id = useId();
  const tabs = [
    { value: 'project' as const, label: text('Projekt', 'Project') },
    { value: 'folders' as const, label: text('Ordner', 'Folders') },
    { value: 'recordings' as const, label: text('Aufnahmen', 'Recordings') },
  ];
  const sources = state.document.sources.filter((source) =>
    source.name.toLowerCase().includes(search.toLowerCase()),
  );
  return (
    <Editable
      id={state.leftPanel === 'project' ? 'editor.project' : 'editor.media'}
      name="Media browser"
      source={`${SOURCE}EditSourceBrowser.qml`}
      layout="flex"
      container
      className="editor-source-browser"
    >
      <div className="editor-source-toolbar">
        <div
          className="editor-source-tabs"
          role="tablist"
          aria-label={text('Medien', 'Media sources')}
          ref={tabRef}
          onKeyDown={(event) => {
            if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
            event.preventDefault();
            const current = tabs.findIndex((tab) => tab.value === state.mediaTab);
            const next =
              event.key === 'Home'
                ? 0
                : event.key === 'End'
                  ? 2
                  : (current + (event.key === 'ArrowRight' ? 1 : 2)) % 3;
            dispatch({ type: 'MEDIA_TAB', tab: tabs[next].value });
            tabRef.current?.querySelectorAll<HTMLButtonElement>('[role="tab"]')[next]?.focus();
          }}
        >
          {tabs.map((tab) => (
            <button
              key={tab.value}
              id={`${id}-${tab.value}`}
              type="button"
              role="tab"
              aria-selected={state.mediaTab === tab.value}
              aria-controls={`${id}-panel`}
              tabIndex={state.mediaTab === tab.value ? 0 : -1}
              onClick={() => dispatch({ type: 'MEDIA_TAB', tab: tab.value })}
            >
              {tab.label}
            </button>
          ))}
        </div>
        <span className="editor-source-add">
          <Icon name="plus" size={16} />
          <Menu
            label={text('Medien hinzufügen', 'Add media')}
            items={[
              {
                label: text('Dateien hinzufügen', 'Add files'),
                icon: 'plus',
                onClick: () => setImportOpen(true),
              },
              {
                label: text('Ordner hinzufügen', 'Add folder'),
                icon: 'folder',
                onClick: () => dispatch({ type: 'FOLDER_ADD' }),
              },
            ]}
          />
        </span>
        {onPin && (
          <IconButton
            icon="pin"
            label={pinned ? text('Lösen', 'Unpin') : text('Anheften', 'Pin')}
            selected={pinned}
            disabled={!pinned && !canPin}
            onClick={onPin}
          />
        )}
        {onClose && (
          <IconButton
            icon="close"
            label={text('Medien schließen', 'Close Media')}
            onClick={onClose}
          />
        )}
      </div>
      {state.mediaTab === 'project' && <EditorProjectStatus state={state} />}
      {state.pendingImports.length > 0 && (
        <div className="editor-import-actions">
          <Button size="compact" onClick={() => dispatch({ type: 'PLACE_IMPORTED' })}>
            {text('Importierte Medien platzieren', 'Place imported media')}
          </Button>
          <Button size="compact" onClick={() => dispatch({ type: 'IMPORT_CANCEL' })}>
            {text('Platzierung abbrechen', 'Cancel placement')}
          </Button>
        </div>
      )}
      <div
        className="editor-source-content"
        role="tabpanel"
        id={`${id}-panel`}
        aria-labelledby={`${id}-${state.mediaTab}`}
      >
        {state.mediaTab === 'folders' ? (
          state.folderAdded ? (
            <>
              <div className="editor-folder-actions">
                <Button size="compact" onClick={() => setRefreshed(true)}>
                  {text('Aktualisieren', 'Refresh')}
                </Button>
                <Button size="compact" onClick={() => dispatch({ type: 'FOLDER_REMOVE' })}>
                  {text('Stammordner entfernen', 'Remove root')}
                </Button>
              </div>
              <button
                className="editor-folder-root"
                type="button"
                aria-expanded={state.folderExpanded}
                onClick={() => dispatch({ type: 'FOLDER_EXPAND' })}
              >
                <Icon name="folder" size={16} />
                <span>{text('Beispielaufnahmen', 'Sample recordings')}</span>
                <span>{state.folderExpanded ? '−' : '+'}</span>
              </button>
              {state.folderExpanded && (
                <div className="editor-folder-children">
                  {sources.map((source, index) => (
                    <EditorSourceCard
                      key={source.id}
                      source={source}
                      index={index}
                      dispatch={dispatch}
                    />
                  ))}
                  <Button
                    size="compact"
                    onClick={() => {
                      dispatch({ type: 'IMPORT_FIXTURE', fixture: 'intro' });
                    }}
                  >
                    {text('Intro card.mp4 importieren', 'Import Intro card.mp4')}
                  </Button>
                </div>
              )}
              {refreshed && (
                <p role="status" className="editor-secondary">
                  {text('Beispielordner aktualisiert.', 'Sample folder refreshed.')}
                </p>
              )}
            </>
          ) : (
            <div className="editor-source-empty">
              <Icon name="folder" size={28} />
              <p>{text('Keine Ordner hinzugefügt.', 'No folders added.')}</p>
              <Button size="compact" onClick={() => dispatch({ type: 'FOLDER_ADD' })}>
                {text('Beispielordner hinzufügen', 'Add sample folder')}
              </Button>
            </div>
          )
        ) : (
          <>
            {state.mediaTab === 'recordings' && (
              <p className="editor-secondary editor-source-context">
                {text('Zuletzt verwendete Beispielaufnahmen', 'Recent sample recordings')}
              </p>
            )}
            {state.document.sources.length > 3 && (
              <TextField
                label={text('Aufnahmen durchsuchen', 'Search recordings')}
                value={search}
                onChange={setSearch}
              />
            )}
            {sources.length ? (
              sources.map((source, index) => (
                <EditorSourceCard
                  key={source.id}
                  source={source}
                  index={index}
                  dispatch={dispatch}
                />
              ))
            ) : (
              <div className="editor-source-empty">
                <Icon name="layers" size={28} />
                <p>{text('Noch keine Medien im Projekt.', 'No media in this project yet.')}</p>
                <Button size="compact" onClick={() => setImportOpen(true)}>
                  {text('Dateien hinzufügen', 'Add files')}
                </Button>
              </div>
            )}
          </>
        )}
      </div>
      <p className="editor-fixture-note">
        {text('Simulierte Medien · keine lokalen Dateien', 'Simulated media · no local files')}
      </p>
      <EditorDialog
        open={importOpen}
        title={text('Dateien hinzufügen', 'Add files')}
        onClose={() => setImportOpen(false)}
        footer={
          <>
            <Button data-dialog-initial-focus="true" onClick={() => setImportOpen(false)}>
              {text('Abbrechen', 'Cancel')}
            </Button>
            <Button
              tone="primary"
              onClick={() => {
                dispatch({ type: 'IMPORT_FIXTURE', fixture });
                setImportOpen(false);
              }}
            >
              {text('Beispieldatei importieren', 'Import fixture')}
            </Button>
          </>
        }
      >
        <div className="editor-dialog-fields">
          <p>
            {text(
              'Diese Medien sind deterministische Beispieldaten. Es werden keine lokalen Dateien gelesen.',
              'These files are deterministic media fixtures. No local media is read.',
            )}
          </p>
          <Select
            label={text('Datei', 'File')}
            value={fixture}
            options={[
              { value: 'intro', label: 'Intro card.mp4 · 00:08 · 1920 × 1080' },
              { value: 'commentary', label: 'Commentary.wav · 01:00 · Game / Microphone' },
            ]}
            onChange={(value) => setFixture(value as 'intro' | 'commentary')}
          />
        </div>
      </EditorDialog>
    </Editable>
  );
}

export function EditorSourceChoice({
  state,
  dispatch,
}: {
  state: EditorState;
  dispatch: Dispatch<EditorAction>;
}) {
  const text = useText();
  const review = sourceChoiceReview(state);
  const choice = state.sourceChoice;
  return (
    <div className="editor-source-choice-dialog">
      <EditorDialog
        open={Boolean(review && choice)}
        title={
          review ? `Audio: ${review.source.name}` : text('Quellaudio wählen', 'Choose source audio')
        }
        onClose={() => dispatch({ type: 'SOURCE_CHOICE_CANCEL' })}
        footer={
          <>
            <Button
              data-dialog-initial-focus="true"
              onClick={() => dispatch({ type: 'SOURCE_CHOICE_CANCEL' })}
            >
              {text('Abbrechen', 'Cancel')}
            </Button>
            <Button
              tone="primary"
              disabled={!review?.canApply}
              onClick={() => dispatch({ type: 'SOURCE_CHOICE_APPLY' })}
            >
              {text('Anwenden', 'Apply')}
            </Button>
          </>
        }
      >
        {review && choice && (
          <Editable
            id="editor.source-choice"
            name="Source audio choice"
            source={`${SOURCE}EditSourceChoice.qml`}
            layout="flex"
            container
            className="editor-dialog-fields"
          >
            {review.source.audioStreams.map((stream) => (
              <Checkbox
                key={stream.id}
                label={`${stream.name} · ${stream.role === 'mix' ? text('Gemischt', 'Mixed') : 'Audio'} · ${stream.channels} ${text('Kanäle', 'channels')}`}
                checked={choice.selectedStreams.includes(stream.id)}
                onChange={(selected) =>
                  dispatch({ type: 'SOURCE_CHOICE_STREAM', id: stream.id, selected })
                }
              />
            ))}
            {review.overlapRequired && (
              <Checkbox
                label={text(
                  'Die benannten Streams trotz überlappender Inhalte zusammen einschließen',
                  'Include the named streams together despite overlapping content',
                )}
                checked={choice.overlapConfirmed}
                onChange={(value) => dispatch({ type: 'SOURCE_CHOICE_OVERLAP', value })}
              />
            )}
            <p className="editor-secondary" role="status">
              {!review.selected.length
                ? text('Wähle mindestens einen Audiostream.', 'Choose at least one audio stream.')
                : review.overlapRequired && !choice.overlapConfirmed
                  ? text(
                      'Bestätige überlappende Inhalte, um diese Streams gemeinsam zu verwenden.',
                      'Confirm overlapping content to use these streams together.',
                    )
                  : text(
                      'Die ausgewählten Streams werden für diese Quelle verwendet.',
                      'The selected streams will be used for this source.',
                    )}
            </p>
          </Editable>
        )}
      </EditorDialog>
    </div>
  );
}
