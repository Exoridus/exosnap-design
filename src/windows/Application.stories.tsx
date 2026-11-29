import type { Meta, StoryObj } from '@storybook/react-vite';
import { expect, userEvent, within } from 'storybook/test';
import { AppShell } from './AppShell';
const meta = {
  title: 'Windows/Application',
  component: AppShell,
  parameters: {
    desktop: true,
    docs: {
      description: {
        component:
          'Independent, interactive ExoSnap 0.11 reconstruction. Native source: app/quick/ExoSnap/Quick/AppShell.qml. Navigate all main surfaces; preview mode operates the simulation, edit mode changes an exportable design experiment.',
      },
    },
  },
  args: { surface: 'record', scenario: 'ready' },
  argTypes: {
    surface: {
      control: 'select',
      options: ['record', 'edit', 'settings', 'diagnostics', 'logs', 'about'],
    },
    scenario: { control: 'text' },
  },
} satisfies Meta<typeof AppShell>;
export default meta;
type Story = StoryObj<typeof meta>;
export const Live: Story = {};
export const RecordingWorkflow: Story = {
  play: async ({ canvasElement }) => {
    const canvas = within(canvasElement);
    const record = canvas.getAllByRole('button', { name: 'Aufnehmen' }).at(-1);
    if (record) await userEvent.click(record);
    await expect(canvas.getByRole('button', { name: 'Pausieren' })).toBeVisible();
    await userEvent.click(canvas.getByRole('button', { name: 'Pausieren' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Fortsetzen' }));
    await userEvent.click(canvas.getByRole('button', { name: 'Beenden' }));
    await expect(canvas.getByText('Aufnahme abgeschlossen', { exact: true })).toBeVisible();
  },
};
export const EditorWorkspace: Story = { args: { surface: 'edit', scenario: 'edit-default' } };
export const SettingsWorkspace: Story = {
  args: { surface: 'settings', scenario: 'settings-standard' },
};
export const DiagnosticsWorkspace: Story = {
  args: { surface: 'diagnostics', scenario: 'diagnostics-expanded' },
};
