import '../src/addons/manager';
import { addons } from 'storybook/manager-api';
import { create } from 'storybook/theming';
addons.setConfig({
  theme: create({
    base: 'dark',
    brandTitle: 'ExoSnap Design',
    brandUrl: '?path=/story/foundations-native-system--welcome',
    colorPrimary: '#9bd9d2',
    colorSecondary: '#9bd9d2',
    appBg: '#0e0e10',
    appContentBg: '#151517',
    appPreviewBg: '#0e0e10',
    appBorderColor: '#29292e',
    barBg: '#151517',
    barTextColor: '#9c9c9a',
    textColor: '#f1f1ef',
    inputBg: '#1c1c1f',
    inputTextColor: '#f1f1ef',
    fontBase: '"Hanken Grotesk", system-ui, sans-serif',
  }),
  sidebar: { showRoots: true },
  layout: { panelPosition: 'bottom', showPanel: false, navSize: 260, initialActive: 'canvas' },
});
