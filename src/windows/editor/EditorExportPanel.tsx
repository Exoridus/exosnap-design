import { useState, type Dispatch } from 'react';
import { Button, Notice, Select, TextField } from '../../components';
import { Editable } from '../../inspector/Editable';
import { useT, useText } from '../../locales';
import {
  editorDocumentIdentity,
  editorExportRange,
  editorOriginalStreamsReason,
  timecode,
  type EditorAction,
  type EditorState,
} from '../../mocks/editor';

import { EditorDialog } from './EditorDialog';

export function EditorExportPanel({
  state,
  dispatch,
}: {
  state: EditorState;
  dispatch: Dispatch<EditorAction>;
}) {
  const text = useText();
  const t = useT();
  const [resultOpen, setResultOpen] = useState(false);
  const job = state.exportJob;
  const options = state.exportOptions;
  const range = editorExportRange(state);
  const missing = state.document.clips.some((clip) => clip.missing);
  const originalReason = editorOriginalStreamsReason(state);
  const tracks = state.document.tracks.filter((track) => track.kind === 'audio' && !track.muted);
  const outdated = Boolean(
    job.document && editorDocumentIdentity(job.document) !== editorDocumentIdentity(state.document),
  );
  const settings = job.status === 'idle' || job.status === 'cancelled';
  const enabled = Boolean(
    range &&
    !missing &&
    options.filename.trim() &&
    !(options.audio === 'original' && originalReason),
  );
  const file = `${options.filename}.${options.format}`;
  return (
    <Editable
      id="editor.export"
      name="Export options"
      source="app/quick/ExoSnap/Quick/EditExportPanel.qml"
      layout="flex"
      container
      className="editor-export-options"
    >
      {job.status === 'running' ? (
        <>
          <h3>{text('Wird exportiert…', 'Exporting…')}</h3>
          <div className="editor-export-percentage">
            {Math.round(job.progress)}
            <span>%</span>
          </div>
          <progress
            aria-label={text('Exportfortschritt', 'Export progress')}
            value={job.progress}
            max={100}
          />
          <p className="editor-export-file" title={file}>
            {file}
          </p>
          <p className="editor-secondary">
            {text('Verbleibend', 'Remaining')}: {Math.ceil((100 - job.progress) * 0.08)} s
          </p>
          <p className="editor-secondary">
            {text(
              'Du kannst weiter bearbeiten. Neue Änderungen gehören nicht zu diesem Export.',
              'You can keep editing. Changes made now are not part of this export.',
            )}
          </p>
          <Button onClick={() => dispatch({ type: 'EXPORT_CANCEL' })}>{t('cancel')}</Button>
        </>
      ) : (
        <>
          {job.status === 'complete' && (
            <Notice tone="success" title={text('Export abgeschlossen', 'Export complete')}>
              {file}
            </Notice>
          )}
          {job.status === 'failed' && (
            <Notice tone="error" title={text('Export fehlgeschlagen', 'Export failed')}>
              {job.error ||
                text(
                  'Die Beispieldatei konnte nicht exportiert werden.',
                  'The fixture export could not be completed.',
                )}
            </Notice>
          )}
          {job.status === 'cancelled' && (
            <Notice tone="neutral" title={text('Export abgebrochen', 'Export cancelled')} />
          )}
          {settings && (
            <>
              <Select
                label="Format"
                value={options.format}
                options={[
                  { value: 'mkv', label: 'Matroska (.mkv)' },
                  { value: 'mp4', label: 'MPEG-4 (.mp4)' },
                ]}
                onChange={(value) => dispatch({ type: 'EXPORT_OPTION', key: 'format', value })}
              />
              <TextField
                label={text('Dateiname', 'File name')}
                value={options.filename}
                onChange={(value) => dispatch({ type: 'EXPORT_OPTION', key: 'filename', value })}
              />
              <Select
                label={text('Bereich', 'Range')}
                value={options.range}
                options={[
                  { value: 'entire', label: text('Gesamte Timeline', 'Entire timeline') },
                  { value: 'occupied', label: text('Belegter Inhalt', 'Occupied content') },
                  { value: 'result', label: text('Ergebnisbereich', 'Result range') },
                  { value: 'time', label: text('I/O-Zeitbereich', 'I/O time range') },
                  { value: 'selected', label: text('Ausgewählte Clips', 'Selected clips') },
                ]}
                onChange={(value) => dispatch({ type: 'EXPORT_OPTION', key: 'range', value })}
              />
              <Select
                label={text('Größe', 'Size')}
                value={options.size}
                options={[
                  { value: 'source', label: text('Originalgröße', 'Original size') },
                  { value: '2160', label: '3840 × 2160 (4K)' },
                  { value: '1080', label: '1920 × 1080' },
                  { value: '720', label: '1280 × 720' },
                ]}
                onChange={(value) => dispatch({ type: 'EXPORT_OPTION', key: 'size', value })}
              />
              <h3>{text('Ergebnis', 'Result')}</h3>
              <button
                type="button"
                className="editor-result-option"
                aria-pressed={options.audio === 'stereo'}
                onClick={() => dispatch({ type: 'EXPORT_OPTION', key: 'audio', value: 'stereo' })}
              >
                <strong>{text('Fertiger Stereo-Mix', 'Finished stereo mix')}</strong>
                <span>
                  {text(
                    'Aktivierte Audiospuren mit Clip- und Spureinstellungen mischen. Solo und Vorschau-Lautstärke ändern den Export nicht.',
                    'Mix enabled audio tracks with clip and track settings. Solo and preview volume do not affect export.',
                  )}
                </span>
              </button>
              <button
                type="button"
                className="editor-result-option"
                aria-pressed={options.audio === 'original'}
                disabled={Boolean(originalReason)}
                onClick={() => dispatch({ type: 'EXPORT_OPTION', key: 'audio', value: 'original' })}
              >
                <strong>{text('Original-Streams behalten', 'Keep original streams')}</strong>
                <span>
                  {originalReason
                    ? text(
                        'Der Schnitt muss Audio unverändert aus einer einzelnen Quelle übernehmen können.',
                        originalReason,
                      )
                    : text(
                        'Quellspuren unverändert übernehmen.',
                        'Copy original audio streams unchanged.',
                      )}
                </span>
              </button>
            </>
          )}
          {(settings || job.status === 'review') && (
            <>
              {job.status === 'review' && (
                <div className="editor-export-review">
                  <h3>{text('Export prüfen', 'Review export')}</h3>
                  <p>
                    {text('Rendern nach', 'Render to')} {options.format.toUpperCase()} · H.264
                  </p>
                  <p className="editor-export-file" title={file}>
                    {file}
                  </p>
                  <p>
                    {text('Audio', 'Audio')}:{' '}
                    {tracks.length
                      ? `${tracks.map((track) => track.name).join(', ')} → 48 kHz stereo`
                      : text('Kein Audio', 'No audio')}
                  </p>
                  <p className="editor-secondary">
                    {text(
                      'Aktivierte Spuren mit Clip- und Spureinstellungen.',
                      'Enabled tracks with clip and track settings.',
                    )}
                  </p>
                </div>
              )}
              <div className="editor-export-summary">
                <span>{t('duration')}</span>
                <strong>{range ? timecode(range.end - range.start) : '—'}</strong>
                <span>{text('Bildrate', 'Frame rate')}</span>
                <strong>30 fps</strong>
                {range && (
                  <>
                    <span>{text('Bereich', 'Range')}</span>
                    <strong>
                      {timecode(range.start)} — {timecode(range.end)}
                    </strong>
                  </>
                )}
              </div>
              {!range && (
                <Notice title={text('Kein Exportbereich', 'No export range')}>
                  {options.range === 'selected'
                    ? text('Wähle Clips in der Timeline aus.', 'Select clips in the timeline.')
                    : text(
                        'Setze mit I und O einen Zeitbereich.',
                        'Set a time range with I and O.',
                      )}
                </Notice>
              )}
              {missing && (
                <Notice title={text('Medien fehlen', 'Media missing')}>
                  {text(
                    'Verbinde die fehlenden Quellen vor dem Export.',
                    'Relink missing sources before export.',
                  )}
                </Notice>
              )}
              <div className="editor-export-footer">
                {job.status === 'review' ? (
                  <Button size="compact" onClick={() => dispatch({ type: 'EXPORT_RESET' })}>
                    {text('Zurück', 'Back')}
                  </Button>
                ) : (
                  <Button
                    size="compact"
                    disabled={!enabled}
                    onClick={() => dispatch({ type: 'EXPORT_REVIEW' })}
                  >
                    {text('Export prüfen', 'Review export')}
                  </Button>
                )}
                <Button
                  tone="primary"
                  disabled={!enabled}
                  onClick={() => dispatch({ type: 'EXPORT_START' })}
                >
                  {t('export')}
                </Button>
              </div>
            </>
          )}
          {(job.status === 'complete' || job.status === 'failed') && (
            <>
              <dl className="editor-export-result">
                <dt>{text('Datei', 'File')}</dt>
                <dd title={file}>{file}</dd>
                <dt>{text('Ordner', 'Folder')}</dt>
                <dd>Sample exports</dd>
              </dl>
              {outdated && (
                <p className="editor-secondary">
                  {text(
                    'Der Schnitt wurde nach diesem Export geändert. Ein neuer Export verwendet den aktuellen Stand.',
                    'The edit changed after this export. New export uses the current state.',
                  )}
                </p>
              )}
              <div className="editor-export-footer">
                <Button size="compact" onClick={() => dispatch({ type: 'EXPORT_RESET' })}>
                  {job.status === 'complete'
                    ? text('Neuer Export', 'New export')
                    : text('Zurück zu Einstellungen', 'Back to settings')}
                </Button>
                <Button
                  tone="primary"
                  onClick={() =>
                    job.status === 'failed'
                      ? dispatch({ type: 'EXPORT_START' })
                      : setResultOpen(true)
                  }
                >
                  {job.status === 'failed'
                    ? text('Erneut versuchen', 'Try again')
                    : text('Im Ordner zeigen', 'Show in folder')}
                </Button>
              </div>
            </>
          )}
        </>
      )}
      <p className="editor-fixture-note">
        {text(
          'Simulierter Export · kein Encoding oder Dateizugriff',
          'Simulated export · no encoding or file access',
        )}
      </p>
      <EditorDialog
        open={resultOpen}
        title={text('Simuliertes Exportergebnis', 'Simulated export result')}
        onClose={() => setResultOpen(false)}
        footer={<Button onClick={() => setResultOpen(false)}>OK</Button>}
      >
        <p>{file}</p>
        <p className="editor-secondary">
          {text(
            'Diese Vorschau zeigt den abgeschlossenen Exportablauf. Es wurde keine Mediendatei erzeugt.',
            'This preview shows the completed export flow. No media file was produced.',
          )}
        </p>
      </EditorDialog>
    </Editable>
  );
}
