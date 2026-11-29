export interface CaptureSource {
  id: string;
  kind: 'display' | 'window';
  title: string;
  application: string;
  available: boolean;
}
export interface SourceHideRule {
  id: string;
  kind: 'application' | 'title';
  pattern: string;
  application?: string;
  match: 'contains' | 'exact';
  matchCase: boolean;
}
export interface SourcePickerPreferences {
  hiddenIds: string[];
  rules: SourceHideRule[];
}
export const createSourcePickerPreferences = (): SourcePickerPreferences => ({
  hiddenIds: [],
  rules: [],
});

export const sourcePickerScenarios = [
  'source-picker-screens',
  'source-picker-windows',
  'source-picker-region',
  'source-picker-single-display',
  'source-picker-displays-only',
  'source-picker-few-windows',
  'source-picker-windows-few-windows',
  'source-picker-many-windows',
  'source-picker-windows-many-windows',
  'source-picker-search-many-windows',
  'source-picker-filters-many-windows',
  'source-picker-no-targets',
  'source-picker-windows-no-targets',
] as const;
export function sourcePickerFixture(scenario: string): {
  tab: 'display' | 'window' | 'region';
  sources: CaptureSource[];
  query: string;
  filters: boolean;
} {
  const tab = [
    'source-picker-windows',
    'source-picker-windows-few-windows',
    'source-picker-windows-many-windows',
    'source-picker-search-many-windows',
    'source-picker-filters-many-windows',
    'source-picker-windows-no-targets',
  ].includes(scenario)
    ? 'window'
    : scenario === 'source-picker-region'
      ? 'region'
      : 'display';
  if (['source-picker-no-targets', 'source-picker-windows-no-targets'].includes(scenario))
    return { tab, sources: [], query: '', filters: false };
  const displays: CaptureSource[] = [
    { id: 'display-1', kind: 'display', title: 'Display 1', application: '', available: true },
  ];
  if (
    ![
      'source-picker-single-display',
      'source-picker-few-windows',
      'source-picker-windows-few-windows',
    ].includes(scenario)
  )
    displays.push({
      id: 'display-2',
      kind: 'display',
      title: 'Display 2',
      application: '',
      available: true,
    });
  const titles = ['source-picker-few-windows', 'source-picker-windows-few-windows'].includes(
    scenario,
  )
    ? [
        ['Claude Design', 'Brave'],
        ['Task Manager', 'Windows'],
      ]
    : [
        ['exosnap - QuickApplication.cpp', 'Visual Studio Code'],
        ['Sprint review, full walkthrough with the diagnostics overlay enabled', 'Google Chrome'],
        ['#engineering', 'Slack'],
        ['Inbox (14)', 'Outlook'],
        ['Untitled', 'Notepad'],
        ['Task Manager', 'Windows'],
        ['exosnap', 'File Explorer'],
        ['Steam', 'Steam'],
        ['Discord', 'Discord'],
        ['OBS 30.1.2 - Profile: Untitled - Scenes: Untitled', 'OBS'],
        ['Spotify Premium', 'Spotify'],
        ['Windows PowerShell', 'PowerShell'],
        ['design-review-result.md', 'Obsidian'],
        ['Blender', 'Blender'],
        ['ExoSnap design system', 'Figma'],
      ];
  const windows: CaptureSource[] = [
    'source-picker-single-display',
    'source-picker-displays-only',
  ].includes(scenario)
    ? []
    : titles.map(([title, application]) => ({
        id: `window-${application}-${title}`.toLowerCase().replaceAll(/[^a-z0-9]/g, '-'),
        kind: 'window',
        title,
        application,
        available: true,
      }));
  return {
    tab,
    sources: [...displays, ...windows],
    query: scenario === 'source-picker-search-many-windows' ? 'Task' : '',
    filters: scenario === 'source-picker-filters-many-windows',
  };
}
export function isSourceHidden(source: CaptureSource, preferences: SourcePickerPreferences) {
  if (source.kind !== 'window') return false;
  if (preferences.hiddenIds.includes(source.id)) return true;
  return preferences.rules.some((rule) => {
    if (rule.application && rule.application !== source.application) return false;
    let candidate = rule.kind === 'application' ? source.application : source.title;
    let pattern = rule.pattern;
    if (!rule.matchCase) {
      candidate = candidate.toLocaleLowerCase();
      pattern = pattern.toLocaleLowerCase();
    }
    return rule.match === 'exact' ? candidate === pattern : candidate.includes(pattern);
  });
}
