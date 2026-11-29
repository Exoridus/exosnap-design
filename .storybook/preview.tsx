import type { Preview } from '@storybook/react-vite';
import { useGlobals } from 'storybook/preview-api';
import { ThemeProvider } from '../src/tokens/theme';
import { Workbench, type WorkbenchGlobals } from '../src/workflows/Workbench';
import '../src/foundations/global.css';
const preview: Preview = {
  initialGlobals: {
    theme: 'dark',
    accent: 'aqua',
    locale: 'de',
    width: 1280,
    height: 800,
    scale: 'fit',
    edit: false,
    compare: 'off',
  },
  globalTypes: {
    theme: {
      description: 'Product appearance',
      toolbar: {
        icon: 'paintbrush',
        items: [
          { value: 'dark', title: 'Dark' },
          { value: 'light', title: 'Light' },
        ],
        dynamicTitle: true,
      },
    },
    accent: {
      description: 'Product accent',
      toolbar: { icon: 'circle', items: ['aqua', 'sky', 'violet', 'magenta'], dynamicTitle: true },
    },
    locale: {
      description: 'Language',
      toolbar: {
        icon: 'globe',
        items: [
          { value: 'de', title: 'Deutsch' },
          { value: 'en', title: 'English' },
        ],
        dynamicTitle: true,
      },
    },
    edit: {
      description: 'Visual authoring',
      toolbar: {
        icon: 'edit',
        items: [
          { value: false, title: 'Preview' },
          { value: true, title: 'Edit design' },
        ],
        dynamicTitle: true,
      },
    },
    compare: {
      description: 'Native reference comparison',
      toolbar: {
        icon: 'mirror',
        items: ['off', 'side-by-side', 'overlay', 'difference'],
        dynamicTitle: true,
      },
    },
  },
  decorators: [
    (Story, context) => {
      const [globals, updateGlobals] = useGlobals();
      return context.parameters.desktop ? (
        <Workbench
          key={context.id}
          globals={globals as Partial<WorkbenchGlobals>}
          onGlobalsChange={updateGlobals}
          storyId={context.id}
          windowSize={context.parameters.windowSize}
          initialScene={
            typeof context.args.surface === 'string' && typeof context.args.scenario === 'string'
              ? { surface: context.args.surface, scenario: context.args.scenario }
              : undefined
          }
        >
          <Story />
        </Workbench>
      ) : (
        <ThemeProvider theme={globals.theme} accent={globals.accent} locale={globals.locale}>
          <div style={{ padding: 28, minHeight: '100vh' }}>
            <Story />
          </div>
        </ThemeProvider>
      );
    },
  ],
  parameters: {
    layout: 'fullscreen',
    controls: { expanded: true },
    a11y: { test: 'todo' },
    options: {
      storySort: {
        order: [
          'Foundations',
          'Components',
          'Patterns',
          'Windows',
          'Workflows',
          'Design Lab',
          'Reference',
        ],
      },
    },
  },
};
export default preview;
