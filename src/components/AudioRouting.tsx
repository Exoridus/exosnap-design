import { useState } from 'react';
import {
  Badge,
  Button,
  Card,
  Checkbox,
  Dialog,
  Menu,
  Notice,
  NumberField,
  Select,
  SettingRow,
  TextField,
} from './index';
import { Editable } from '../inspector/Editable';
import { useText } from '../locales';
import {
  changeAudioRoute,
  changeAudioSource,
  createAudioRoutingState,
  createAudioSource,
  nextAudioId,
  type AudioSourceFixture,
  type AudioTrackFixture,
  type AudioRoutingState,
} from '../mocks/audioRouting';
import './audio-routing.css';

export { createAudioRoutingState } from '../mocks/audioRouting';
export type {
  AudioRoutingState,
  AudioSourceFixture,
  AudioTrackFixture,
} from '../mocks/audioRouting';

export interface AudioTrackCardProps {
  track: AudioTrackFixture;
  sources: readonly AudioSourceFixture[];
  position: number;
  readOnly?: boolean;
  onSources: () => void;
  onRoute: (routeId: string) => void;
  onAction: (action: 'rename' | 'monitor' | 'automatic' | 'disable' | 'remove') => void;
  onReorder: (direction: -1 | 1) => void;
}
export function AudioTrackCard({
  track,
  sources,
  position,
  readOnly,
  onSources,
  onRoute,
  onAction,
  onReorder,
}: AudioTrackCardProps) {
  const text = useText();
  return (
    <section
      className="audio-track-card"
      aria-label={`${text('Spur', 'Track')} ${position}: ${track.name}`}
      tabIndex={0}
      data-enabled={track.enabled}
      onKeyDown={(event) => {
        if (!readOnly && event.altKey && ['ArrowUp', 'ArrowDown'].includes(event.key)) {
          event.preventDefault();
          onReorder(event.key === 'ArrowUp' ? -1 : 1);
        }
      }}
    >
      <span className="audio-track-position">{String(position).padStart(2, '0')}</span>
      <div className="audio-track-content">
        <header>
          <strong>{track.name}</strong>
          {!track.enabled && <Badge>{text('Deaktiviert', 'Disabled')}</Badge>}
          <span className="exo-spacer" />
          <Menu
            label={`${text('Aktionen für', 'Actions for')} ${track.name}`}
            items={[
              {
                label: text('Umbenennen', 'Rename'),
                disabled: readOnly,
                onClick: () => onAction('rename'),
              },
              {
                label: text(
                  'Nur diese Spur für die Wiedergabe verwenden',
                  'Use only this track for ExoSnap playback',
                ),
                disabled: readOnly,
                onClick: () => onAction('monitor'),
              },
              {
                label: text(
                  'Alle aufgenommenen Spuren automatisch verwenden',
                  'Use all recorded tracks automatically',
                ),
                disabled: readOnly,
                onClick: () => onAction('automatic'),
              },
              {
                label: track.enabled
                  ? text('Spur deaktivieren', 'Disable track')
                  : text('Spur aktivieren', 'Enable track'),
                disabled: readOnly,
                onClick: () => onAction('disable'),
              },
              {
                label: text('Spur entfernen', 'Remove track'),
                icon: 'trash',
                disabled: readOnly,
                onClick: () => onAction('remove'),
              },
            ]}
          />
        </header>
        <div className="audio-route-chips">
          {track.routes.map((route) => {
            const source = sources.find((item) => item.id === route.sourceId);
            if (!source) return null;
            const label = `${source.name}${route.gain !== 0 ? ` · ${route.gain > 0 ? '+' : ''}${route.gain} dB` : ''}${source.missing ? ' !' : ''}`;
            return (
              <Button
                key={route.id}
                size="compact"
                icon={source.kind === 'microphone' ? 'mic' : 'speaker'}
                disabled={readOnly}
                aria-label={`${label} · ${text('Pegel und Zuweisung für', 'Gain and assignment for')} ${source.name} ${text('auf', 'on')} ${track.name}`}
                className={route.muted || source.muted ? 'audio-route-muted' : ''}
                onClick={() => onRoute(route.id)}
              >
                {label}
              </Button>
            );
          })}
          {!track.routes.length && (
            <span className="exo-muted">{text('Keine Quelle', 'No source')}</span>
          )}
          <Button
            size="compact"
            quiet
            icon="plus"
            disabled={readOnly}
            aria-label={`${text('Quelle', 'Source')} · ${text('Quellen auswählen für', 'Choose sources for')} ${track.name}`}
            onClick={onSources}
          >
            {text('Quelle', 'Source')}
          </Button>
        </div>
      </div>
    </section>
  );
}

export function AudioSourceDetailsPopup({
  source,
  open,
  onChange,
  onClose,
}: {
  source: AudioSourceFixture;
  open: boolean;
  onChange: (patch: Partial<AudioSourceFixture>) => void;
  onClose: () => void;
}) {
  const text = useText();
  return (
    <Dialog
      open={open}
      title={`${source.name} · ${text('Gerät und DSP', 'Device and DSP')}`}
      onClose={onClose}
    >
      <p className="audio-routing-help">
        {text(
          'Gerät- und DSP-Einstellungen gelten für diese Quelle auf jeder zugewiesenen Spur in der nächsten Aufnahme.',
          'Device and DSP settings apply to this source on every assigned track in the next recording.',
        )}
      </p>
      {source.missing && (
        <Notice title={text('Gerät nicht verfügbar', 'Device unavailable')} tone="warning">
          {text(
            'Wähle ein Ersatzgerät für dieses Beispiel.',
            'Choose a replacement device for this fixture.',
          )}
        </Notice>
      )}
      <SettingRow label={text('Gerät', 'Device')}>
        <Select
          label={text('Audiogerät', 'Audio device')}
          value={source.device}
          options={
            source.kind === 'microphone'
              ? ['Default microphone', 'USB microphone', 'Integrated microphone']
              : ['Default device', 'Speakers', 'Headphones']
          }
          onChange={(device) => onChange({ device, missing: false })}
        />
      </SettingRow>
      <SettingRow label={text('Kanalmodus', 'Channel mode')}>
        <Select
          label={`${text('Kanalmodus für', 'Channel mode for')} ${source.name}`}
          value={source.channelMode}
          options={['Auto', 'Preserve stereo', 'Mono mix', 'Left channel', 'Right channel']}
          onChange={(channelMode) => onChange({ channelMode })}
        />
      </SettingRow>
      <Checkbox
        label={text('Quelle auf allen Spuren stummschalten', 'Mute source on all tracks')}
        checked={source.muted}
        onChange={(muted) => onChange({ muted })}
      />
      <SettingRow label={text('Quellenverstärkung', 'Source gain')}>
        <NumberField
          label={text('Quellenverstärkung', 'Source gain')}
          value={source.gain}
          min={-60}
          max={24}
          suffix="dB"
          onChange={(gain) => onChange({ gain })}
        />
      </SettingRow>
      {(
        [
          [
            'highPass',
            'cutoff',
            text('Hochpassfilter', 'High-pass filter'),
            text('Hochpass-Grenzfrequenz', 'High-pass cutoff'),
            20,
            1000,
            'Hz',
          ],
          [
            'noiseGate',
            'threshold',
            text('Rauschgate', 'Noise gate'),
            text('Gate-Schwelle', 'Gate threshold'),
            -80,
            0,
            'dB',
          ],
          [
            'automaticGain',
            'target',
            text('Automatische Verstärkung', 'Automatic gain'),
            text('Zielpegel', 'Automatic gain target'),
            -40,
            0,
            'dB',
          ],
        ] as const
      ).map(([flag, key, label, parameter, min, max, suffix]) => (
        <div key={flag} className="audio-source-parameter">
          <Checkbox
            label={label}
            checked={source[flag]}
            onChange={(value) => onChange({ [flag]: value })}
          />
          {source[flag] && (
            <NumberField
              label={parameter}
              value={source[key]}
              min={min}
              max={max}
              suffix={suffix}
              onChange={(value) => onChange({ [key]: value })}
            />
          )}
        </div>
      ))}
      <Checkbox
        label={text('Rauschunterdrückung', 'Noise suppression')}
        checked={source.suppression}
        onChange={(suppression) => onChange({ suppression })}
      />
    </Dialog>
  );
}

type Panel = {
  type: 'sources' | 'route' | 'source' | 'rename';
  trackId: string;
  routeId?: string;
  sourceId?: string;
} | null;
export interface AudioRoutingPanelProps {
  state?: AudioRoutingState;
  onChange?: (state: AudioRoutingState) => void;
  readOnly?: boolean;
  active?: boolean;
  idPrefix?: string;
  initialSourceOpen?: boolean;
}
export function AudioRoutingPanel({
  state: controlled,
  onChange,
  readOnly = false,
  active = false,
  idPrefix = 'audio-routing',
  initialSourceOpen = false,
}: AudioRoutingPanelProps) {
  const text = useText();
  const [local, setLocal] = useState(createAudioRoutingState);
  const state = controlled ?? local;
  const set = (next: AudioRoutingState) => {
    if (readOnly) return;
    setLocal(next);
    onChange?.(next);
  };
  const [panel, setPanel] = useState<Panel>(() =>
    initialSourceOpen && state.sources[0]
      ? { type: 'source', trackId: state.tracks[0]?.id ?? '', sourceId: state.sources[0].id }
      : null,
  );
  const [name, setName] = useState('');
  const track = state.tracks.find((item) => item.id === panel?.trackId);
  const route = track?.routes.find((item) => item.id === panel?.routeId);
  const source = state.sources.find((item) => item.id === (panel?.sourceId ?? route?.sourceId));
  const setTrack = (id: string, patch: Partial<AudioTrackFixture>) =>
    set({
      ...state,
      tracks: state.tracks.map((item) => (item.id === id ? { ...item, ...patch } : item)),
    });
  const assign = (target: AudioTrackFixture, sourceId: string, enabled: boolean) =>
    setTrack(target.id, {
      routes: enabled
        ? [
            ...target.routes,
            {
              id: nextAudioId(
                'route',
                state.tracks.flatMap((item) => item.routes.map((entry) => entry.id)),
              ),
              sourceId,
              gain: 0,
              muted: false,
            },
          ]
        : target.routes.filter((item) => item.sourceId !== sourceId),
    });
  return (
    <>
      <Card
        title={text('Audio-Spuren', 'Audio tracks')}
        action={
          <Button
            icon="plus"
            size="compact"
            disabled={readOnly}
            onClick={() => {
              const id = nextAudioId(
                'audio',
                state.tracks.map((item) => item.id),
              );
              set({
                ...state,
                tracks: [
                  ...state.tracks,
                  { id, name: `Audio ${id.slice(6)}`, enabled: true, routes: [] },
                ],
              });
            }}
          >
            {text('Spur', 'Track')}
          </Button>
        }
      >
        {active && (
          <p className="audio-routing-help">
            {readOnly
              ? text('Aktiver Aufnahmeplan', 'Active recording plan')
              : text(
                  'Änderungen gelten für die nächste Aufnahme',
                  'Changes apply to the next recording',
                )}
          </p>
        )}
        {!state.tracks.length && (
          <p className="audio-routing-help">
            {text(
              'Füge eine Spur hinzu, um ihre Audioquellen auszuwählen.',
              'Add a track to choose its audio sources.',
            )}
          </p>
        )}
        {state.tracks.map((item, index) => (
          <Editable
            key={item.id}
            id={`${idPrefix}.${item.id}`}
            name="AudioTrackCard"
            source="app/quick/ExoSnap/Quick/AudioTrackCard.qml"
            container
          >
            <AudioTrackCard
              track={item}
              sources={state.sources}
              position={index + 1}
              readOnly={readOnly}
              onSources={() => setPanel({ type: 'sources', trackId: item.id })}
              onRoute={(routeId) => setPanel({ type: 'route', trackId: item.id, routeId })}
              onReorder={(direction) => {
                const target = index + direction;
                if (target < 0 || target >= state.tracks.length) return;
                const tracks = [...state.tracks];
                [tracks[index], tracks[target]] = [tracks[target], tracks[index]];
                set({ ...state, tracks });
              }}
              onAction={(action) => {
                if (action === 'rename') {
                  setName(item.name);
                  setPanel({ type: 'rename', trackId: item.id });
                } else if (action === 'monitor') set({ ...state, monitorTrackIds: [item.id] });
                else if (action === 'automatic') set({ ...state, monitorTrackIds: null });
                else if (action === 'disable') setTrack(item.id, { enabled: !item.enabled });
                else
                  set({
                    ...state,
                    tracks: state.tracks.filter((entry) => entry.id !== item.id),
                    monitorTrackIds: state.monitorTrackIds?.filter((id) => id !== item.id) ?? null,
                  });
              }}
            />
          </Editable>
        ))}
        {state.monitorTrackIds && (
          <p className="audio-routing-help">
            {text('ExoSnap-Wiedergabe', 'ExoSnap playback')}:{' '}
            {state.tracks
              .filter((item) => state.monitorTrackIds?.includes(item.id))
              .map((item) => item.name)
              .join(', ') || text('Keine Spur ausgewählt', 'No track selected')}
          </p>
        )}
      </Card>
      {panel?.type === 'sources' && track && (
        <Dialog
          open
          title={`${text('Quelle hinzufügen zu', 'Add source to')} ${track.name}`}
          onClose={() => setPanel(null)}
        >
          <div className="audio-source-create">
            {(['system', 'microphone', 'application'] as const).map((kind) => (
              <Button
                key={kind}
                size="compact"
                icon={kind === 'microphone' ? 'mic' : 'speaker'}
                onClick={() => {
                  const created = createAudioSource(
                    kind,
                    nextAudioId(
                      kind,
                      state.sources.map((item) => item.id),
                    ),
                  );
                  const routeId = nextAudioId(
                    'route',
                    state.tracks.flatMap((item) => item.routes.map((entry) => entry.id)),
                  );
                  set({
                    ...state,
                    sources: [...state.sources, created],
                    tracks: state.tracks.map((item) =>
                      item.id === track.id
                        ? {
                            ...item,
                            routes: [
                              ...item.routes,
                              { id: routeId, sourceId: created.id, gain: 0, muted: false },
                            ],
                          }
                        : item,
                    ),
                  });
                }}
              >
                {kind === 'system'
                  ? text('Systemquelle', 'System source')
                  : kind === 'microphone'
                    ? text('Mikrofon', 'Microphone')
                    : text('Anwendung', 'Application')}
              </Button>
            ))}
          </div>
          <h3>{text('Konfigurierte Quellen', 'Configured sources')}</h3>
          {state.sources.map((item) => (
            <div className="audio-source-choice" key={item.id}>
              <Checkbox
                label={`${text('Zuweisen:', 'Assign')} ${item.name} ${text('zu', 'to')} ${track.name}`}
                checked={track.routes.some((entry) => entry.sourceId === item.id)}
                onChange={(enabled) => assign(track, item.id, enabled)}
              />
              <Button
                size="compact"
                quiet
                onClick={() => setPanel({ type: 'source', trackId: track.id, sourceId: item.id })}
              >
                {text('Gerät und DSP', 'Device and DSP')}
              </Button>
            </div>
          ))}
        </Dialog>
      )}
      {panel?.type === 'route' && track && route && source && (
        <Dialog open title={`${source.name} · ${track.name}`} onClose={() => setPanel(null)}>
          <NumberField
            label={`${text('Verstärkung für', 'Gain for')} ${source.name} ${text('auf', 'on')} ${track.name}`}
            value={route.gain}
            min={-60}
            max={24}
            suffix="dB"
            onChange={(gain) => set(changeAudioRoute(state, track.id, route.id, { gain }))}
          />
          <Checkbox
            label={text('Diese Route stummschalten', 'Mute this route')}
            checked={route.muted}
            onChange={(muted) => set(changeAudioRoute(state, track.id, route.id, { muted }))}
          />
          {source.muted && (
            <Notice
              title={text('Quelle auf allen Spuren stumm', 'Source is muted on all tracks')}
              tone="warning"
            />
          )}
          <Button
            onClick={() => setPanel({ type: 'source', trackId: track.id, sourceId: source.id })}
          >
            {text('Gerät- und DSP-Einstellungen', 'Device and DSP settings')}
          </Button>
          <Button
            quiet
            onClick={() => {
              assign(track, source.id, false);
              setPanel(null);
            }}
          >
            {text('Aus dieser Spur entfernen', 'Remove from this track')}
          </Button>
        </Dialog>
      )}
      {panel?.type === 'source' && source && (
        <AudioSourceDetailsPopup
          open
          source={source}
          onClose={() => setPanel(null)}
          onChange={(patch) => set(changeAudioSource(state, source.id, patch))}
        />
      )}
      {panel?.type === 'rename' && track && (
        <Dialog
          open
          title={text('Spur umbenennen', 'Rename track')}
          onClose={() => setPanel(null)}
          footer={
            <Button
              tone="primary"
              disabled={!name.trim()}
              onClick={() => {
                setTrack(track.id, { name: name.trim().slice(0, 80) });
                setPanel(null);
              }}
            >
              {text('Speichern', 'Save')}
            </Button>
          }
        >
          <TextField label={text('Spurname', 'Track name')} value={name} onChange={setName} />
        </Dialog>
      )}
    </>
  );
}
