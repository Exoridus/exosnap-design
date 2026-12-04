import reference from '../../references/development-v012.json' with { type: 'json' };

export const DEVELOPMENT_REFERENCE = {
  version: '0.12' as const,
  sourceCommit: reference.sourceCommit,
};

export interface DevelopmentScenario {
  surface: 'setup' | 'updater' | 'edit' | 'diagnostics' | 'recovery';
  scenario: string;
  label: string;
  group: 'Setup' | 'Projects' | 'Diagnostics';
  viewport: readonly [number, number];
}

const setup = (scenario: string, label: string, height = 300): DevelopmentScenario => ({
  surface: 'setup',
  scenario: `v012-${scenario}`,
  label,
  group: 'Setup',
  viewport: [480, height],
});
const editor = (scenario: string, label: string): DevelopmentScenario => ({
  surface: 'edit',
  scenario: `v012-${scenario}`,
  label,
  group: 'Projects',
  viewport: [1280, 800],
});
const diagnostics = (scenario: string, label: string): DevelopmentScenario => ({
  surface: 'diagnostics',
  scenario: `v012-companion-${scenario}`,
  label,
  group: 'Diagnostics',
  viewport: [1280, 800],
});

/** These scenes are available only with an explicit, pinned development reference. */
export const developmentScenarios: readonly DevelopmentScenario[] = [
  setup('install', 'Install for current user'),
  setup('install-machine', 'Install for all users'),
  setup('install-prerequisite', 'Missing runtime prerequisite', 360),
  setup('update', 'Update an existing installation'),
  setup('manage', 'Repair or remove installation'),
  setup('uninstall-elevated', 'Remove with administrator rights'),
  setup('denied', 'Windows permission declined', 176),
  setup('scope-conflict', 'Installation scope conflict', 176),
  setup('external-owner', 'Managed by another installer', 176),
  {
    surface: 'updater',
    scenario: 'v012-uac-declined',
    label: 'Update permission declined',
    group: 'Setup',
    viewport: [480, 176],
  },
  {
    surface: 'updater',
    scenario: 'v012-package-manager',
    label: 'Update through package manager',
    group: 'Setup',
    viewport: [480, 176],
  },
  editor('project-ready', 'Save and reopen a project'),
  editor('project-missing', 'Relink missing project media'),
  editor('project-recovery', 'Recover an interrupted edit'),
  editor('project-conflict', 'Project changed on disk'),
  editor('project-save-failed', 'Project save failed'),
  editor('multitrack', 'Edit linked video and audio tracks'),
  ...[
    ['v012-recording-recovery', 'Recover an interrupted recording'],
    ['v012-recovery-failed', 'Recording recovery failed'],
    ['v012-recovery-cancelled', 'Recording recovery cancelled'],
  ].map(([scenario, label]): DevelopmentScenario => ({
    surface: 'recovery',
    scenario,
    label,
    group: 'Projects',
    viewport: [860, 600],
  })),
  diagnostics('off', 'Optional collection is off'),
  diagnostics('declined', 'Administrator request declined'),
  diagnostics('running', 'Collector running with samples'),
  diagnostics('missing', 'Companion unavailable'),
  diagnostics('failed', 'Collection failed'),
  diagnostics('waiting', 'Collector waiting for samples'),
];

export const developmentSources = reference.sourceFiles;

export function developmentScenario(surface: string, scenario: string) {
  return developmentScenarios.find(
    (item) => item.surface === surface && item.scenario === scenario,
  );
}
