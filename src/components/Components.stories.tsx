import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  AudioMeter,
  Badge,
  Button,
  Card,
  Checkbox,
  ConfirmDialog,
  Dialog,
  Disclosure,
  IconButton,
  InfoButton,
  KeyValueTable,
  LevelMeterScale,
  Menu,
  Notice,
  NumberField,
  PipelineFlow,
  Progress,
  RidgeScene,
  ScrollView,
  SearchField,
  SegmentedControl,
  Select,
  SettingRow,
  Slider,
  Sparkline,
  StatusPill,
  StatusTile,
  Switch,
  Tabs,
  TestCard,
  TextField,
  Tooltip,
  Waveform,
  type ButtonProps,
  type VisualState,
} from './index';
import { CatalogPage, SourceNote } from '../foundations/Catalogs';
import '../foundations/catalogs.css';

interface ButtonPlaygroundProps {
  tone?: ButtonProps['tone'];
  size?: ButtonProps['size'];
  state?: VisualState;
  disabled?: boolean;
  label?: string;
}
function ButtonPlayground({
  tone = 'primary',
  size = 'normal',
  state = 'default',
  disabled = false,
  label = 'Record',
}: ButtonPlaygroundProps) {
  const [clicks, setClicks] = useState(0);
  return (
    <CatalogPage
      title="Buttons and actions"
      eyebrow="Components"
      description="One reusable button supports native action hierarchy, sizes and inspectable visual states. Change its args in Controls, then use the preview."
    >
      <Card title="Live button" action={<Badge>{clicks} activations</Badge>}>
        <div className="component-playground">
          <Button
            tone={tone}
            size={size}
            state={state}
            disabled={disabled}
            icon="record"
            onClick={() => setClicks(clicks + 1)}
          >
            {label}
          </Button>
        </div>
      </Card>
      <div className="catalog-source-table">
        <table className="component-state-matrix">
          <thead>
            <tr>
              <th>State</th>
              <th>Neutral</th>
              <th>Primary</th>
              <th>Destructive</th>
              <th>Quiet</th>
            </tr>
          </thead>
          <tbody>
            {(['default', 'hover', 'pressed', 'focused', 'loading', 'disabled'] as const).map(
              (forced) => (
                <tr key={forced}>
                  <td>{forced}</td>
                  {(['neutral', 'primary', 'destructive'] as const).map((variant) => (
                    <td key={variant}>
                      <Button
                        tone={variant}
                        state={forced === 'disabled' ? undefined : forced}
                        disabled={forced === 'disabled'}
                        onClick={() => setClicks(clicks + 1)}
                      >
                        Action
                      </Button>
                    </td>
                  ))}
                  <td>
                    <Button
                      quiet
                      state={forced === 'disabled' ? undefined : forced}
                      disabled={forced === 'disabled'}
                    >
                      Action
                    </Button>
                  </td>
                </tr>
              ),
            )}
          </tbody>
        </table>
      </div>
      <div className="catalog-inline-sample">
        <IconButton icon="shutter" label="Take screenshot" />
        <IconButton icon="pause" label="Pause recording" pill />
        <Tooltip text="Add a source">
          <IconButton icon="plus" label="Add source" />
        </Tooltip>
        <Button size="compact">Compact · 30</Button>
        <Button>Standard · 36</Button>
        <Button size="large">Large · 44</Button>
      </div>
      <SourceNote
        files={[
          'ExoButton.qml',
          'ExoLinkButton.qml',
          'EditActionButton.qml',
          'RecordActionButton.qml',
        ]}
      >
        Forced visual states are illustrative styles; native geometry and every source variant
        remain separately qualified.
      </SourceNote>
    </CatalogPage>
  );
}

function InputsPlayground() {
  const [name, setName] = useState('Recording preset');
  const [search, setSearch] = useState('');
  const [bitrate, setBitrate] = useState(160);
  const [format, setFormat] = useState('MKV');
  const [validate, setValidate] = useState(false);
  return (
    <CatalogPage
      title="Fields and selection menus"
      eyebrow="Components"
      description="Inputs use shared labels, error feedback and native dimensions. These are controlled values; typing, search, numeric bounds and option changes work in the preview."
    >
      <div className="component-specimens">
        <Card title="Text field">
          <div className="exo-stack">
            <TextField
              label="Preset name"
              value={name}
              onChange={setName}
              placeholder="Name this preset"
              error={validate && !name.trim() ? 'Enter a preset name.' : undefined}
            />
            <TextField label="Disabled field" value="Default" onChange={() => {}} disabled />
            <Button size="compact" onClick={() => setValidate(true)}>
              Validate name
            </Button>
          </div>
        </Card>
        <Card title="Search field">
          <SearchField value={search} onChange={setSearch} placeholder="Search recordings" />
          <div className="component-readout">
            {search ? `Query: ${search}` : 'Type to filter a recording collection'}
          </div>
        </Card>
        <Card title="Number field">
          <NumberField
            label="Audio bitrate"
            value={bitrate}
            min={32}
            max={512}
            step={16}
            suffix="kbps"
            onChange={setBitrate}
          />
          <p className="catalog-prose">
            Range 32–512 kbps, step 16. Use keyboard arrows or the native number input controls.
          </p>
        </Card>
        <Card title="Select">
          <Select
            label="Container"
            value={format}
            onChange={setFormat}
            options={['MKV', 'MP4', 'MOV']}
          />
          <p className="catalog-prose">
            Selected container: <strong>{format}</strong>
          </p>
          <Select
            label="Unavailable device"
            value="No device"
            onChange={() => {}}
            options={['No device']}
            disabled
          />
        </Card>
      </div>
      <SourceNote
        files={[
          'ExoTextField.qml',
          'ExoSearchField.qml',
          'ExoNumberField.qml',
          'ExoSelect.qml',
          'ExoFieldErrorMark.qml',
        ]}
      />
    </CatalogPage>
  );
}

function SelectionPlayground() {
  const [capture, setCapture] = useState(true);
  const [desktop, setDesktop] = useState(false);
  const [all, setAll] = useState(false);
  const [quality, setQuality] = useState(75);
  const [source, setSource] = useState('display');
  return (
    <CatalogPage
      title="Toggles, sliders and segmented controls"
      eyebrow="Components"
      description="Independent boolean and bounded-value controls share the same semantic tokens. Segmented choices support left/right arrows, Home and End."
    >
      <div className="component-specimens">
        <Card title="Switch">
          <div className="exo-stack">
            <Switch label="Capture cursor" checked={capture} onChange={setCapture} />
            <Switch label="Disabled switch" checked={false} onChange={() => {}} disabled />
            <span className="component-readout">Cursor capture: {capture ? 'on' : 'off'}</span>
          </div>
        </Card>
        <Card title="Checkbox">
          <div className="exo-stack">
            <Checkbox label="Create desktop shortcut" checked={desktop} onChange={setDesktop} />
            <Checkbox
              label="Mixed track selection"
              checked={all}
              indeterminate={!all}
              onChange={setAll}
            />
            <Checkbox label="Unavailable option" checked={false} onChange={() => {}} disabled />
          </div>
        </Card>
        <Card title="Slider">
          <Slider label="Quality" value={quality} onChange={setQuality} />
          <Slider label="Unavailable gain" value={35} onChange={() => {}} disabled />
        </Card>
        <Card title="Segmented control">
          <SegmentedControl
            label="Capture source type"
            value={source}
            onChange={setSource}
            options={[
              { value: 'display', label: 'Display', icon: 'display' },
              { value: 'window', label: 'Window', icon: 'app-window' },
              { value: 'region', label: 'Region', icon: 'region' },
            ]}
          />
          <p className="component-readout">Selected: {source}</p>
        </Card>
      </div>
      <SourceNote
        files={['ExoSwitch.qml', 'ExoCheckBox.qml', 'ExoSlider.qml', 'ExoSegmentedControl.qml']}
      />
    </CatalogPage>
  );
}

function FeedbackPlayground() {
  const [progress, setProgress] = useState(42);
  const [visible, setVisible] = useState(true);
  return (
    <CatalogPage
      title="Feedback and status"
      eyebrow="Components"
      description="Status roles communicate readiness, progress and failures. The displayed measurements are deterministic design fixtures."
    >
      <Card title="Badges and status pills">
        <div className="component-row-wrap">
          <Badge>Neutral</Badge>
          <Badge tone="accent">AV1</Badge>
          <StatusPill tone="success">Ready</StatusPill>
          <StatusPill tone="warning">Paused</StatusPill>
          <StatusPill tone="error">Recording</StatusPill>
        </div>
      </Card>
      <div className="component-specimens">
        <Card title="Progress">
          <div className="exo-stack">
            <Progress value={progress} label="Saving recording" />
            <Slider value={progress} onChange={setProgress} label="Simulated progress" />
            <Progress value={30} indeterminate label="Checking availability" />
          </div>
        </Card>
        <Card title="Inline notices">
          <div className="exo-stack">
            <Notice tone="warning" title="Low disk space">
              Choose another output folder or free some space.
            </Notice>
            <Notice tone="error" title="Encoder unavailable">
              This preview error can be dismissed without changing any device.
            </Notice>
            {visible ? (
              <Notice tone="success" title="Recording saved" onClose={() => setVisible(false)}>
                Fixture recording is ready to review.
              </Notice>
            ) : (
              <Button size="compact" onClick={() => setVisible(true)}>
                Show success notice
              </Button>
            )}
          </div>
        </Card>
      </div>
      <SourceNote
        files={[
          'ExoBadge.qml',
          'ExoStatusPill.qml',
          'ExoNotice.qml',
          'ExoProgressBar.qml',
          'OverlayNotificationToast.qml',
        ]}
      />
    </CatalogPage>
  );
}

function OverlaysPlayground() {
  const [dialog, setDialog] = useState<'preset' | 'delete' | null>(null);
  const [preset, setPreset] = useState('Streaming');
  const [message, setMessage] = useState('No action yet');
  return (
    <CatalogPage
      title="Menus, dialogs and help"
      eyebrow="Components"
      description="Open menus and dialogs, exercise focus and Escape behavior, and commit or cancel a local fixture action."
    >
      <div className="component-demo-stage">
        <div className="component-row-wrap">
          <Button onClick={() => setDialog('preset')}>Rename preset</Button>
          <Button tone="destructive" onClick={() => setDialog('delete')}>
            Delete fixture
          </Button>
          <Tooltip text="The recording destination is a design fixture.">
            <Button quiet>Hover or focus for help</Button>
          </Tooltip>
          <InfoButton text="Help content is anchored to this control." />
          <Menu
            label="Preset actions"
            items={[
              {
                label: 'Duplicate preset',
                icon: 'copy',
                onClick: () => setMessage('Preset duplicated'),
              },
              {
                label: 'Export preset',
                icon: 'send',
                onClick: () => setMessage('Export selected in the fixture'),
              },
              { label: 'Unavailable action', disabled: true, onClick: () => {} },
              { label: 'Delete preset', destructive: true, onClick: () => setDialog('delete') },
            ]}
          />
        </div>
        <p className="component-readout" role="status">
          {message}
        </p>
        <Dialog
          open={dialog === 'preset'}
          title="Rename preset"
          onClose={() => setDialog(null)}
          footer={
            <>
              <Button onClick={() => setDialog(null)}>Cancel</Button>
              <Button
                tone="primary"
                disabled={!preset.trim()}
                onClick={() => {
                  setMessage(`Preset renamed to ${preset}`);
                  setDialog(null);
                }}
              >
                Save name
              </Button>
            </>
          }
        >
          <TextField label="Preset name" value={preset} onChange={setPreset} />
        </Dialog>
        <ConfirmDialog
          open={dialog === 'delete'}
          title="Delete this fixture?"
          destructive
          onClose={() => setDialog(null)}
          onConfirm={() => {
            setMessage('Fixture deleted. No files were changed.');
            setDialog(null);
          }}
        >
          This preview changes local story state only.
        </ConfirmDialog>
      </div>
      <SourceNote
        files={[
          'ExoMenu.qml',
          'ExoMenuItem.qml',
          'ExoConfirmDialog.qml',
          'ExoOverlayCard.qml',
          'SettingsPresetNameDialog.qml',
          'ExoInfoButton.qml',
          'ExoTipChip.qml',
        ]}
      />
    </CatalogPage>
  );
}

function MediaPlayground() {
  const [level, setLevel] = useState(64);
  const [time, setTime] = useState(42.5);
  return (
    <CatalogPage
      title="Media and measurements"
      eyebrow="Components"
      description="Code-generated teaching fixtures make audio and preview composition inspectable. They do not record audio, capture a screen or import external media."
    >
      <div className="component-specimens">
        <Card title="Level meter">
          <div className="exo-stack">
            <AudioMeter value={level} label="System" />
            <LevelMeterScale />
            <Slider label="Synthetic level" value={level} onChange={setLevel} />
            <Waveform seed={7} />
            <span className="exo-muted">Waveform: deterministic synthetic samples</span>
          </div>
        </Card>
        <Card title="Sparkline and status tile">
          <Sparkline />
          <StatusTile title="Frame pacing" value="59.74 fps">
            <p className="catalog-prose">Sample readings; no connected hardware.</p>
          </StatusTile>
        </Card>
        <Card title="Record preview test card">
          <div className="component-media-frame">
            <TestCard />
          </div>
        </Card>
        <Card title="Synthetic Editor scene">
          <div className="component-media-frame">
            <RidgeScene time={time} />
          </div>
          <Slider
            label="Fixture time"
            min={0}
            max={120}
            step={0.5}
            value={time}
            onChange={setTime}
          />
        </Card>
      </div>
      <SourceNote
        files={[
          'ExoLevelMeter.qml',
          'ExoLevelMeterScale.qml',
          'ExoSparkline.qml',
          'ExoStatusTile.qml',
          'PreviewTestCard.qml',
          'EditPlayer.qml',
        ]}
      >
        The workbench's synthetic waveform and scene are illustrative replacements. Their raster
        output is not a native reference capture.
      </SourceNote>
    </CatalogPage>
  );
}

function PatternsPlayground() {
  const [tab, setTab] = useState('general');
  const [fps, setFps] = useState('60 fps');
  const [cursor, setCursor] = useState(true);
  const [step, setStep] = useState(2);
  return (
    <CatalogPage
      title="Cards and reusable patterns"
      eyebrow="Components"
      description="Shared components compose cards, setting rows, key-value data, disclosure groups, navigation and pipeline feedback."
    >
      <div className="component-specimens">
        <Card title="Recording settings" subtitle="The row layout aligns labels with controls.">
          <SettingRow
            label="Frame rate"
            hint="Constant frame rate is suitable for editing."
            info="Source-backed field geometry; fixture values are local."
          >
            <Select value={fps} onChange={setFps} options={['30 fps', '60 fps', '120 fps']} />
          </SettingRow>
          <SettingRow label="Capture cursor">
            <Switch label="Capture cursor" checked={cursor} onChange={setCursor} />
          </SettingRow>
          <Disclosure title="Additional details">
            <KeyValueTable
              rows={[
                { label: 'Container', value: 'MKV' },
                { label: 'Codec', value: 'AV1' },
                { label: 'Frame rate', value: fps },
              ]}
            />
          </Disclosure>
        </Card>
        <Card title="Navigation and disclosure">
          <Tabs
            value={tab}
            onChange={setTab}
            options={[
              { value: 'general', label: 'General' },
              { value: 'audio', label: 'Audio' },
              { value: 'advanced', label: 'Advanced' },
            ]}
          />
          <p className="component-readout">Active section: {tab}</p>
          <Disclosure title="Expanded group" initialOpen>
            <p className="catalog-prose">
              Native disclosure hierarchy composes reusable controls instead of duplicating complete
              pages.
            </p>
          </Disclosure>
        </Card>
        <Card title="Pipeline">
          <PipelineFlow steps={['Capture', 'Encode', 'Mux', 'Save']} current={step} />
          <Slider label="Current stage" min={0} max={3} value={step} onChange={setStep} />
        </Card>
        <Card title="Scrollable detail">
          <ScrollView className="catalog-scroll-example">
            <div style={{ height: 170 }}>
              {Array.from({ length: 14 }, (_, index) => (
                <div key={index} className="component-readout">
                  {String(index + 1).padStart(2, '0')} · Fixture diagnostic entry
                </div>
              ))}
            </div>
          </ScrollView>
        </Card>
      </div>
      <SourceNote
        files={[
          'ExoCard.qml',
          'ExoSettingRow.qml',
          'ExoDisclosure.qml',
          'ExoKeyValueTable.qml',
          'ExoNavTab.qml',
          'ExoPipelineFlow.qml',
          'ExoScrollView.qml',
        ]}
      />
    </CatalogPage>
  );
}

const meta = {
  title: 'Components/Controls',
  component: ButtonPlayground,
  parameters: { layout: 'fullscreen' },
  tags: ['autodocs'],
  argTypes: {
    tone: { control: 'select', options: ['neutral', 'primary', 'destructive'] },
    size: { control: 'select', options: ['compact', 'normal', 'large'] },
    state: { control: 'select', options: ['default', 'hover', 'pressed', 'focused', 'loading'] },
    disabled: { control: 'boolean' },
    label: { control: 'text' },
  },
} satisfies Meta<typeof ButtonPlayground>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Buttons: Story = {
  args: { tone: 'primary', size: 'normal', state: 'default', disabled: false, label: 'Record' },
};
export const Fields: Story = {
  render: () => <InputsPlayground />,
  parameters: { controls: { disable: true } },
};
export const Selection: Story = {
  render: () => <SelectionPlayground />,
  parameters: { controls: { disable: true } },
};
export const Feedback: Story = {
  render: () => <FeedbackPlayground />,
  parameters: { controls: { disable: true } },
};
export const Overlays: Story = {
  render: () => <OverlaysPlayground />,
  parameters: { controls: { disable: true } },
};
export const Media: Story = {
  render: () => <MediaPlayground />,
  parameters: { controls: { disable: true } },
};
export const Patterns: Story = {
  render: () => <PatternsPlayground />,
  parameters: { controls: { disable: true } },
};
