import type { Meta, StoryObj } from '@storybook/react-vite';
import { ReferenceCatalog, ScenarioCatalog } from './ReferenceCatalog';
import '../foundations/catalogs.css';

const meta = {
  title: 'Reference/Catalog',
  parameters: { layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const NativeCaptures: Story = {
  name: 'Native captures',
  render: () => <ReferenceCatalog />,
};
export const Scenarios: Story = { render: () => <ScenarioCatalog /> };
