import { useEffect, useState } from 'react';
import { Button, Icon, Notice } from '../../components';
import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';
import { useEnvironment } from '../../workflows/environment';
import { RegionSelection } from '../RegionSelection';
import { InstallerWindow } from './InstallerWindow';
import { RecoveryOverlay } from './RecoveryOverlay';
import { CrashReportOverlay, RecordingErrorOverlay, WhatsNewOverlay } from './ReportOverlays';
import { CountdownOverlay, QuickControlPill, RecordingHud } from './CaptureOverlays';
import './auxiliary-native.css';

export type AuxiliarySurface =
  | 'setup'
  | 'updater'
  | 'region'
  | 'hud'
  | 'countdown'
  | 'notifications'
  | 'gamepad'
  | 'recovery'
  | 'crash-report'
  | 'recording-error'
  | 'whats-new'
  | 'quick-controls';

export function Auxiliary({
  surface = 'setup',
  scenario = '',
}: {
  surface?: AuxiliarySurface;
  scenario?: string;
}) {
  const text = useText();
  const { setReference } = useEnvironment();
  useEffect(() => {
    setReference(
      surface,
      scenario ||
        (surface === 'updater'
          ? 'download'
          : surface === 'region'
            ? 'region-selection-drawn'
            : 'ready'),
    );
  }, [surface, scenario, setReference]);
  if (surface === 'setup' || surface === 'updater')
    return <InstallerWindow key={`${surface}:${scenario}`} kind={surface} scenario={scenario} />;
  if (surface === 'recovery') return <RecoveryOverlay key={scenario} scenario={scenario} />;
  if (surface === 'crash-report') return <CrashReportOverlay key={scenario} scenario={scenario} />;
  if (surface === 'recording-error')
    return <RecordingErrorOverlay key={scenario} scenario={scenario} />;
  if (surface === 'whats-new') return <WhatsNewOverlay key={scenario} scenario={scenario} />;
  if (surface === 'countdown') return <CountdownOverlay key={scenario} scenario={scenario} />;
  if (surface === 'hud') return <RecordingHud scenario={scenario} />;
  if (surface === 'quick-controls') return <QuickControlPill key={scenario} scenario={scenario} />;
  if (surface === 'notifications') return <NoticeExamples />;
  if (surface === 'gamepad') return <GamepadExample />;
  const empty = ['empty', 'region-selection-empty'].includes(scenario),
    drawn = ['', 'ready', 'drawn', 'region-selection-drawn'].includes(scenario),
    locked = ['locked', 'region-selection-locked'].includes(scenario);
  return empty || drawn || locked ? (
    <RegionSelection scenario={locked ? 'locked' : empty ? 'empty' : 'drawn'} />
  ) : (
    <Notice
      title={text('Bereichsszenario nicht verfügbar', 'Region scenario unavailable')}
      tone="warning"
    />
  );
}

function NoticeExamples() {
  const text = useText();
  const [saved, setSaved] = useState(true);
  return (
    <Editable
      id="notifications.root"
      name="NoticeSamples"
      source="app/quick/ExoSnap/Quick/ExoNotice.qml"
      className="aux-notice-examples"
      container
    >
      <h2>{text('Hinweismuster', 'Notice samples')}</h2>
      <p>
        {text(
          'Den Benachrichtigungsverlauf zeigt Windows / Notifications.',
          'Open Windows / Notifications for the notification history.',
        )}
      </p>
      {saved && (
        <Notice
          title={text('Aufnahme gespeichert', 'Recording saved')}
          tone="success"
          onClose={() => setSaved(false)}
        >
          00:12.500
        </Notice>
      )}
      <Notice title={text('Update verfügbar', 'Update available')}>
        {text(
          'Eine neue Version ist bereit zur Installation.',
          'A new version is ready to install.',
        )}
      </Notice>
      <Notice title={text('Audiogerät nicht verfügbar', 'Audio device unavailable')} tone="warning">
        {text('Wähle ein anderes Mikrofon.', 'Choose another microphone.')}
      </Notice>
      <Button onClick={() => setSaved(true)}>
        {text('Benachrichtigung wiederherstellen', 'Restore notification')}
      </Button>
    </Editable>
  );
}

function GamepadExample() {
  const text = useText();
  const [pressed, setPressed] = useState('');
  return (
    <Editable
      id="gamepad.root"
      name="GamepadOverlayControls"
      source="app/quick/ExoSnap/Quick/GamepadOverlayControls.qml"
      className="aux-capture-stage aux-gamepad-example"
      container
    >
      <div
        className="aux-gamepad"
        onKeyDown={(event) => setPressed(event.key.toUpperCase())}
        onKeyUp={() => setPressed('')}
        tabIndex={0}
        aria-label={text('Synthetischer Controller', 'Synthetic gamepad input preview')}
      >
        <svg viewBox="0 0 420 240" aria-hidden="true">
          <path
            d="M98 38Q67 31 52 73L18 182Q13 222 44 225Q67 228 111 165H309Q354 230 379 224Q406 216 400 182L368 74Q356 35 322 38Z"
            fill="var(--exo-surface-raised)"
            stroke="var(--exo-line-strong)"
            strokeWidth="3"
          />
          <path d="M76 86h21V65h20v21h21v20h-21v21H97v-21H76Z" fill="var(--exo-text-dim)" />
          <circle cx="161" cy="151" r="24" fill="var(--exo-background)" />
          <circle cx="256" cy="151" r="24" fill="var(--exo-background)" />
        </svg>
        {(
          [
            ['Y', 316, 66],
            ['X', 288, 94],
            ['B', 344, 94],
            ['A', 316, 122],
          ] as const
        ).map(([key, x, y]) => (
          <button
            key={key}
            type="button"
            className="aux-pad-key"
            data-pressed={pressed === key || undefined}
            style={{ left: `${(x / 420) * 100}%`, top: `${(y / 240) * 100}%` }}
            onPointerDown={() => setPressed(key)}
            onPointerUp={() => setPressed('')}
            onPointerLeave={() => setPressed('')}
            aria-label={`Gamepad ${key}`}
          >
            {key}
          </button>
        ))}
      </div>
      <p className="exo-muted">
        <Icon name="gamepad" size={16} />
        {text(
          'Synthetischer Controller · A/B/X/Y drücken oder anklicken',
          'Synthetic controller · press or click A/B/X/Y',
        )}
      </p>
    </Editable>
  );
}
