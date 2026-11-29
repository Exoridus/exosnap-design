import { useRef, useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  AudioMeter,
  Badge,
  Button,
  Card,
  Checkbox,
  FieldErrorMark,
  IconButton,
  IssueCard,
  KeyValueTable,
  LastSessionCard,
  LevelMeterScale,
  LinkButton,
  NavTab,
  Notice,
  PipelineStepCard,
  ReferenceRow,
  ScrollBar,
  Select,
  SessionTimeline,
  SettingRow,
  SetupHeader,
  SetupProgress,
  Slider,
  Switch,
  Tabs,
  TextField,
} from '../components';
import { CatalogPage, SourceNote } from '../foundations/Catalogs';

function SettingsSection() {
  const [format, setFormat] = useState('MKV');
  const [fps, setFps] = useState('60 fps');
  const [expert, setExpert] = useState(false);
  return (
    <CatalogPage
      title="A settings section"
      eyebrow="Patterns"
      description="One card composes labels, hints, controls and a gated expert row. The source section contract stays traceable independently of its screen."
    >
      <Card
        title="Recording format"
        subtitle={`${format} · AV1 · Opus · ${fps}`}
        action={<Switch label="Expert mode" checked={expert} onChange={setExpert} />}
      >
        <SettingRow label="Container" hint="MKV is recommended; MP4 is broadly compatible.">
          <Select value={format} onChange={setFormat} options={['MKV', 'MP4']} />
        </SettingRow>
        <SettingRow
          label="Frame rate"
          hint="Constant frame rate supports a predictable editing timeline."
        >
          <Select value={fps} onChange={setFps} options={['30 fps', '60 fps', '120 fps']} />
        </SettingRow>
        {expert && (
          <SettingRow label="Timestamp policy" hint="Shown only in the expert fixture.">
            <Badge tone="accent">Constant frame rate</Badge>
          </SettingRow>
        )}
      </Card>
      <SourceNote
        files={[
          'ExoCard.qml',
          'ExoSettingRow.qml',
          'SettingsFormatSection.qml',
          'SettingsGroupToggle.qml',
        ]}
      />
    </CatalogPage>
  );
}

function AudioTrackLedger() {
  const [tracks, setTracks] = useState([
    { id: 'system', name: 'System', muted: false, level: 65 },
    { id: 'mic', name: 'Microphone', muted: false, level: 42 },
  ]);
  const [sequence, setSequence] = useState(3);
  return (
    <CatalogPage
      title="Audio track ledger"
      eyebrow="Patterns"
      description="A stable keyed list composes source selection, meters, mute and removal. Levels are local fixtures; no microphone permission or audio capture is requested."
    >
      <Card
        title="Audio tracks"
        action={
          <Button
            size="compact"
            icon="plus"
            onClick={() => {
              setTracks([
                ...tracks,
                { id: `track-${sequence}`, name: `Audio ${sequence}`, muted: false, level: 30 },
              ]);
              setSequence(sequence + 1);
            }}
          >
            Add track
          </Button>
        }
      >
        <div className="exo-stack">
          {tracks.map((track, index) => (
            <section
              key={track.id}
              style={{ padding: '12px 0', borderTop: '1px solid var(--exo-line)' }}
            >
              <div className="component-row-wrap">
                <code className="exo-muted">{String(index + 1).padStart(2, '0')}</code>
                <strong>{track.name}</strong>
                <span className="exo-spacer" />
                <Checkbox
                  label={`Mute ${track.name}`}
                  checked={track.muted}
                  onChange={(muted) =>
                    setTracks(
                      tracks.map((item) => (item.id === track.id ? { ...item, muted } : item)),
                    )
                  }
                />
                <IconButton
                  icon="trash"
                  label={`Remove ${track.name}`}
                  quiet
                  size="compact"
                  onClick={() => setTracks(tracks.filter((item) => item.id !== track.id))}
                />
              </div>
              <div style={{ marginTop: 16 }}>
                <AudioMeter value={track.muted ? 0 : track.level} />
                <LevelMeterScale />
              </div>
              <Slider
                label={`${track.name} level`}
                value={track.level}
                disabled={track.muted}
                onChange={(level) =>
                  setTracks(
                    tracks.map((item) => (item.id === track.id ? { ...item, level } : item)),
                  )
                }
              />
            </section>
          ))}
          {!tracks.length && (
            <Notice title="No tracks" tone="neutral">
              Add a fixture track to continue.
            </Notice>
          )}
        </div>
      </Card>
      <SourceNote
        files={[
          'AudioTrackCard.qml',
          'SettingsAudioTrackLedger.qml',
          'SettingsAudioSourcesSection.qml',
          'ExoLevelMeter.qml',
          'ExoLevelMeterScale.qml',
        ]}
      />
    </CatalogPage>
  );
}

function DiagnosticPipeline() {
  const [degraded, setDegraded] = useState(true);
  return (
    <CatalogPage
      title="Diagnostic pipeline and issue"
      eyebrow="Patterns"
      description="A concise reading for each pipeline stage connects measurements to a corrective action. This is a deterministic healthy/degraded fixture."
    >
      <div className="catalog-toolbar">
        <Switch label="Degraded encoder" checked={degraded} onChange={setDegraded} />
      </div>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit,minmax(140px,1fr))',
          gap: 12,
          marginBottom: 20,
        }}
      >
        {[
          { title: 'Source capture', value: '59.7 / 60 fps', detail: 'CPU' },
          { title: 'Mix queue', value: '0', detail: 'No backlog' },
          { title: 'Compositor', value: '0.6 ms', detail: 'GPU' },
          { title: 'Encoder', value: degraded ? '21.2 ms' : '2.9 ms', detail: 'GPU · NVENC' },
          { title: 'Muxer', value: '—', detail: 'CPU' },
          { title: 'Storage', value: '0.3 ms', detail: 'Disk' },
        ].map((item) => (
          <PipelineStepCard
            key={item.title}
            {...item}
            tone={degraded && item.title === 'Encoder' ? 'warning' : 'success'}
          />
        ))}
      </div>
      {degraded ? (
        <IssueCard
          title="Encoder exceeds the frame budget"
          description="The simulated encoder needs more time than the 16.7 ms frame interval. Apply the local fixture fix to return to healthy readings."
          action="Apply fixture fix"
          onAction={() => setDegraded(false)}
        />
      ) : (
        <Notice tone="success" title="Pipeline healthy">
          The local fixture now fits within its frame budget.
        </Notice>
      )}
      <SourceNote
        files={[
          'ExoPipelineFlow.qml',
          'ExoPipelineStepCard.qml',
          'ExoIssueCard.qml',
          'DiagnosticsPage.qml',
        ]}
      />
    </CatalogPage>
  );
}

function SessionSummary() {
  return (
    <CatalogPage
      title="Session summary and timeline"
      eyebrow="Patterns"
      description="A concise recording outcome and keyed event timeline preserve the distinction between session evidence and current live state."
    >
      <div className="catalog-two-columns">
        <LastSessionCard filename="Design review.mkv" duration="00:12:34" size="440.6 MB" />
        <Card title="Session events" subtitle="Synthetic events, in order">
          <SessionTimeline
            events={[
              {
                id: 'source',
                time: '12:00:00',
                label: 'Source ready',
                detail: 'Display 1 · 1920 × 1080',
                tone: 'success',
              },
              { id: 'start', time: '12:00:03', label: 'Recording started', tone: 'accent' },
              {
                id: 'pause',
                time: '12:04:20',
                label: 'Paused',
                detail: 'Audio tracks retained.',
                tone: 'warning',
              },
              { id: 'resume', time: '12:04:31', label: 'Resumed', tone: 'accent' },
              {
                id: 'save',
                time: '12:12:48',
                label: 'Recording saved',
                detail: 'No dropped audio packets in this fixture.',
                tone: 'success',
              },
            ]}
          />
        </Card>
      </div>
      <SourceNote
        files={['ExoLastSessionCard.qml', 'ExoSessionTimeline.qml', 'ExoKeyValueTable.qml']}
      />
    </CatalogPage>
  );
}

function ReferenceDisclosure() {
  const [runs, setRuns] = useState(0);
  return (
    <CatalogPage
      title="Expandable reference checks"
      eyebrow="Patterns"
      description="The reference section composes a verdict, compact summary, rerun action and expandable evidence. Running the action updates only this story fixture."
    >
      <ReferenceRow
        title="Self-test details"
        summary={`Capture, encoder, muxer, output and audio · ${runs} local reruns`}
        onRun={() => setRuns(runs + 1)}
      >
        <KeyValueTable
          rows={[
            { label: 'Capture', value: 'PASS · display capture can initialize' },
            { label: 'Encoder', value: 'PASS · hardware encoder available in fixture' },
            { label: 'Muxer', value: 'PASS · output is writable' },
            { label: 'Audio', value: 'PASS · stereo input available in fixture' },
          ]}
        />
      </ReferenceRow>
      <SourceNote
        files={['ExoReferenceRow.qml', 'DiagnosticsSelfTestRow.qml', 'ExoDisclosure.qml']}
      />
    </CatalogPage>
  );
}

function SetupProgressFlow() {
  const [progress, setProgress] = useState(26);
  const [cancelled, setCancelled] = useState(false);
  const [closed, setClosed] = useState(false);
  return (
    <CatalogPage
      title="Auxiliary window progress"
      eyebrow="Patterns"
      description="The shared 40 px header and progress region compose a compact app-owned window. The native Updater reference keeps its original fixture version strings."
    >
      <div
        style={{
          width: 480,
          maxWidth: '100%',
          minHeight: 176,
          background: 'var(--exo-surface)',
          border: '1px solid var(--exo-line-strong)',
          borderRadius: 8,
          overflow: 'hidden',
        }}
      >
        {closed ? (
          <div className="exo-stack" style={{ padding: 24 }}>
            <span>Window closed in this fixture.</span>
            <Button onClick={() => setClosed(false)}>Reopen window</Button>
          </div>
        ) : (
          <>
            <SetupHeader
              mode="Updater"
              version="0.9.0-rc4 → 0.9.0-rc5"
              onClose={() => setClosed(true)}
            />
            <SetupProgress
              title={
                cancelled
                  ? 'Update cancelled'
                  : progress >= 100
                    ? 'Update complete'
                    : 'Downloading update'
              }
              detail={`${Math.round(progress)} of 100 MB`}
              value={progress}
              onCancel={() => setCancelled(true)}
            />
          </>
        )}
      </div>
      <div className="catalog-toolbar" style={{ marginTop: 24 }}>
        <Button
          disabled={cancelled || closed || progress >= 100}
          onClick={() => setProgress(Math.min(100, progress + 20))}
        >
          Advance fixture
        </Button>
        <Button
          quiet
          onClick={() => {
            setCancelled(false);
            setClosed(false);
            setProgress(0);
          }}
        >
          Reset
        </Button>
      </div>
      <SourceNote files={['ExoSetupHeader.qml', 'ExoSetupProgress.qml', 'ExoProgressBar.qml']}>
        Window compositions also trace apps/setup/quick and apps/updater/quick; no OS permission
        dialog is reproduced.
      </SourceNote>
    </CatalogPage>
  );
}

function NavigationAndOverflow() {
  const [tab, setTab] = useState('Record');
  const [value, setValue] = useState(0);
  const [name, setName] = useState('');
  const target = useRef<HTMLDivElement>(null);
  const scrollTo = (next: number) => {
    const element = target.current;
    if (element) element.scrollTop = (next / 100) * (element.scrollHeight - element.clientHeight);
    setValue(next);
  };
  return (
    <CatalogPage
      title="Navigation, help and overflow"
      eyebrow="Patterns"
      description="A native-style navigation row, quiet action, keyboard-discoverable error and an explicitly linked scroll control reuse the component layer."
    >
      <Card title="Page navigation">
        <nav className="exo-tabs" aria-label="Pattern navigation">
          {['Record', 'Edit', 'Settings', 'Diagnostics'].map((label) => (
            <NavTab key={label} selected={tab === label} onClick={() => setTab(label)}>
              {label}
            </NavTab>
          ))}
        </nav>
        <p className="component-readout">Selected page: {tab}</p>
        <LinkButton icon="external-link" onClick={() => setTab('About')}>
          Show About fixture
        </LinkButton>
      </Card>
      <Card title="Constrained navigation">
        <p className="catalog-prose">
          A deliberately constrained 180 px navigation strip exercises focus reveal independently of
          the shell's compact brand. Arrow keys move focus; Space or Enter opens the destination.
        </p>
        <div
          data-testid="constrained-navigation"
          style={{ display: 'flex', width: 180, maxWidth: '100%' }}
        >
          <Tabs
            value={tab}
            onChange={setTab}
            options={['Record', 'Edit', 'Settings', 'Diagnostics', 'About'].map((label) => ({
              value: label,
              label,
            }))}
          />
        </div>
      </Card>
      <div className="catalog-two-columns">
        <Card title="Field feedback">
          <div className="component-row-wrap">
            <div style={{ flex: 1 }}>
              <TextField
                label="Preset name"
                value={name}
                onChange={setName}
                placeholder="Enter a name"
              />
            </div>
            {!name.trim() && <FieldErrorMark message="Enter a name before saving." />}
          </div>
          <p className="catalog-prose">
            The error mark is independently focusable. The input still uses the workbench's
            immediate controlled-value model.
          </p>
        </Card>
        <Card title="Explicit scroll target">
          <div style={{ display: 'flex', gap: 12 }}>
            <div
              id="pattern-scroll-target"
              ref={target}
              tabIndex={0}
              className="exo-scroll"
              style={{ height: 180, flex: 1, scrollbarWidth: 'none' }}
              onScroll={(event) => {
                const element = event.currentTarget;
                setValue(
                  (element.scrollTop / Math.max(1, element.scrollHeight - element.clientHeight)) *
                    100,
                );
              }}
            >
              {Array.from({ length: 24 }, (_, index) => (
                <div key={index} className="component-readout">
                  {String(index + 1).padStart(2, '0')} · Source-derived row fixture
                </div>
              ))}
            </div>
            <ScrollBar controls="pattern-scroll-target" value={value} onChange={scrollTo} />
          </div>
        </Card>
      </div>
      <SourceNote
        files={['ExoNavTab.qml', 'ExoLinkButton.qml', 'ExoFieldErrorMark.qml', 'ExoScrollBar.qml']}
      />
    </CatalogPage>
  );
}

const meta = {
  title: 'Patterns/Native compositions',
  parameters: { layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Settings: Story = { render: () => <SettingsSection /> };
export const AudioTracks: Story = { name: 'Audio tracks', render: () => <AudioTrackLedger /> };
export const Diagnostics: Story = { render: () => <DiagnosticPipeline /> };
export const LastSession: Story = { name: 'Last session', render: () => <SessionSummary /> };
export const ReferenceChecks: Story = {
  name: 'Reference checks',
  render: () => <ReferenceDisclosure />,
};
export const AuxiliaryProgress: Story = {
  name: 'Auxiliary progress',
  render: () => <SetupProgressFlow />,
};
export const Navigation: Story = {
  name: 'Navigation and overflow',
  render: () => <NavigationAndOverflow />,
};
