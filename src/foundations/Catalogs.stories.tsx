import type { Meta, StoryObj } from '@storybook/react-vite';
import {
  BrandCatalog,
  ColorCatalog,
  GeometryCatalog,
  IconsCatalog,
  MotionCatalog,
  SourceCatalog,
  TypographyCatalog,
  WelcomeCatalog,
} from './Catalogs';

const meta = {
  title: 'Foundations/Native system',
  parameters: { layout: 'fullscreen' },
  tags: ['autodocs'],
} satisfies Meta;
export default meta;
type Story = StoryObj<typeof meta>;
export const Welcome: Story = { render: () => <WelcomeCatalog /> };
export const Colors: Story = { render: () => <ColorCatalog /> };
export const Typography: Story = { render: () => <TypographyCatalog /> };
export const SpacingAndShape: Story = {
  name: 'Spacing and shape',
  render: () => <GeometryCatalog />,
};
export const Motion: Story = { render: () => <MotionCatalog /> };
export const Icons: Story = { render: () => <IconsCatalog /> };
export const BrandAndAssets: Story = { name: 'Brand and assets', render: () => <BrandCatalog /> };
export const SourceMap: Story = { name: 'Component source map', render: () => <SourceCatalog /> };
