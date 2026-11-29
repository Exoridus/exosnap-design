import type { Meta, StoryObj } from '@storybook/react-vite';
import { useState } from 'react';
import { Badge, Brand, Button, Card, Icon, Progress, SettingRow, Switch } from '../components';
import { Editable } from '../inspector/Editable';
import { AppShell } from '../windows/AppShell';
import { useText } from '../locales';

/** A distinct story namespace gives experiments their own draft and named saves. */
const meta = {
  title: 'Design Lab/Compositions',
  component: AppShell,
  parameters: {
    desktop: true,
    docs: {
      description: {
        component:
          'A separate authoring workspace for future design experiments. The initial application uses the qualified source baseline. Choose Edit design, select a semantic layer, adjust layout or tokens, and save a named experiment. Drafts here do not overwrite Windows stories. No speculative changes are applied to the native product.',
      },
    },
  },
  args: { surface: 'record', scenario: 'ready' },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;
export const RecorderStudy: Story = {};
export const EditorStudy: Story = { args: { surface: 'edit', scenario: 'edit-default' } };
export const SettingsStudy: Story = {
  args: { surface: 'settings', scenario: 'settings-standard' },
};

function CompositionWorkshop() {
  const text = useText();
  const [enabled, setEnabled] = useState(true);
  const [progress, setProgress] = useState(32);
  return (
    <Editable
      id="lab.root"
      name="Composition workshop"
      source="src/experiments/DesignLab.stories.tsx"
      layout="flex"
      container
      style={{ height: '100%', padding: 32, display: 'flex', flexDirection: 'column', gap: 24 }}
    >
      <Editable
        id="lab.header"
        name="Workshop header"
        layout="flex"
        container
        style={{ display: 'flex', gap: 14, alignItems: 'center' }}
      >
        <Brand />
        <Badge>{text('Designexperiment', 'Design experiment')}</Badge>
      </Editable>
      <Editable
        id="lab.title"
        name="Editable heading"
        as="header"
        style={{ fontSize: 28, fontWeight: 500 }}
      >
        {text('Dein nächster Entwurf beginnt hier.', 'Your next design starts here.')}
      </Editable>
      <Editable
        id="lab.cards"
        name="Flexible card composition"
        layout="flex"
        container
        style={{ display: 'flex', alignItems: 'stretch', gap: 16, flexWrap: 'wrap' }}
      >
        <Editable
          id="lab.record-card"
          name="Recording concept"
          source="app/quick/ExoSnap/Quick/SettingsCard.qml"
          container
          layout="flex"
          style={{ display: 'flex', flexDirection: 'column', flex: '1 1 300px', gap: 16 }}
        >
          <Card title={text('Aufnahme', 'Recording')}>
            <SettingRow label={text('Systemaudio', 'System audio')}>
              <Switch
                label={text('Systemaudio', 'System audio')}
                checked={enabled}
                onChange={setEnabled}
              />
            </SettingRow>
            <Editable
              id="lab.record-copy"
              name="Supporting copy"
              style={{ paddingTop: 16, color: 'var(--exo-text-muted)', lineHeight: 1.6 }}
            >
              {text(
                'Wähle diese Textebene, um deinen Entwurf zu beschreiben.',
                'Select this text layer to describe your design.',
              )}
            </Editable>
          </Card>
        </Editable>
        <Editable
          id="lab.export-card"
          name="Export concept"
          container
          layout="flex"
          style={{ display: 'flex', flexDirection: 'column', flex: '1 1 300px', gap: 16 }}
        >
          <Card title={text('Export', 'Export')}>
            <Progress value={progress} label={text('Vorschaufortschritt', 'Preview progress')} />
            <Button
              size="compact"
              style={{ marginTop: 18 }}
              onClick={() => setProgress((v) => (v + 17) % 101)}
            >
              {text('Fortschritt simulieren', 'Simulate progress')}
            </Button>
          </Card>
        </Editable>
      </Editable>
      <Editable
        id="lab.footer"
        name="Composition notes"
        layout="flex"
        container
        style={{
          display: 'flex',
          alignItems: 'center',
          gap: 10,
          marginTop: 'auto',
          color: 'var(--exo-text-muted)',
        }}
      >
        <Icon name="info" size={18} />
        <Editable id="lab.note" name="Editable note">
          {text(
            'Flexbox-Komposition · vorhandene Komponenten · exportierbare Änderungen',
            'Flexbox composition · shared components · portable changes',
          )}
        </Editable>
      </Editable>
    </Editable>
  );
}
export const Workshop: Story = { render: () => <CompositionWorkshop /> };
