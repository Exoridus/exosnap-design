import { AppShell, type Surface } from '../windows/AppShell';
import { Auxiliary, type AuxiliarySurface } from '../windows/Auxiliary';
import { useDesign } from '../inspector/context';
import type { DesignDocument } from '../inspector/types';
import { localPresets } from '../reference/scenarioSupport';
import { DEVELOPMENT_REFERENCE, developmentScenario } from '../targets/developmentReference';
import { DIAGNOSTICS_SCENARIOS } from '../windows/diagnostics/fixtures';
import { recordingHudScenarios } from '../windows/auxiliary/CaptureOverlays';

export interface ProductScene {
  surface: string;
  scenario: string;
}
export interface SurfaceDefinition {
  id: string;
  label: string;
  group: 'Application' | 'Installer' | 'Overlays';
  scenario: string;
  viewport: readonly [number, number];
}

/** One catalog for standalone navigation and portable target replay. */
export const productSurfaces: readonly SurfaceDefinition[] = [
  {
    id: 'record',
    label: 'Recorder',
    group: 'Application',
    scenario: 'ready',
    viewport: [1280, 800],
  },
  {
    id: 'edit',
    label: 'Editor',
    group: 'Application',
    scenario: 'edit-default',
    viewport: [1280, 800],
  },
  {
    id: 'settings',
    label: 'Settings',
    group: 'Application',
    scenario: 'settings-standard',
    viewport: [1280, 800],
  },
  {
    id: 'diagnostics',
    label: 'Diagnostics',
    group: 'Application',
    scenario: 'diagnostics-healthy',
    viewport: [1280, 800],
  },
  { id: 'logs', label: 'Logs', group: 'Application', scenario: 'default', viewport: [1280, 800] },
  { id: 'about', label: 'About', group: 'Application', scenario: 'default', viewport: [1280, 800] },
  { id: 'setup', label: 'Setup', group: 'Installer', scenario: 'ready', viewport: [480, 300] },
  {
    id: 'updater',
    label: 'Updater',
    group: 'Installer',
    scenario: 'download',
    viewport: [480, 176],
  },
  {
    id: 'region',
    label: 'Region selection',
    group: 'Overlays',
    scenario: 'region-selection-drawn',
    viewport: [1280, 800],
  },
  {
    id: 'hud',
    label: 'Recording HUD',
    group: 'Overlays',
    scenario: 'recording',
    viewport: [860, 400],
  },
  {
    id: 'countdown',
    label: 'Countdown',
    group: 'Overlays',
    scenario: 'countdown',
    viewport: [860, 500],
  },
  {
    id: 'notifications',
    label: 'Notification samples',
    group: 'Overlays',
    scenario: 'ready',
    viewport: [860, 600],
  },
  {
    id: 'gamepad',
    label: 'Controller',
    group: 'Overlays',
    scenario: 'ready',
    viewport: [860, 500],
  },
  {
    id: 'recovery',
    label: 'Recording recovery',
    group: 'Overlays',
    scenario: 'ready',
    viewport: [860, 500],
  },
  {
    id: 'crash-report',
    label: 'Crash report',
    group: 'Overlays',
    scenario: 'crash-report',
    viewport: [860, 700],
  },
  {
    id: 'recording-error',
    label: 'Recording error',
    group: 'Overlays',
    scenario: 'recording-error',
    viewport: [860, 700],
  },
  {
    id: 'whats-new',
    label: 'Release notes',
    group: 'Overlays',
    scenario: 'whats-new',
    viewport: [860, 700],
  },
  {
    id: 'quick-controls',
    label: 'Quick controls',
    group: 'Overlays',
    scenario: 'quick-controls',
    viewport: [860, 400],
  },
];

// createRecorder also accepts these exact state names with a record- prefix.
const recorderStates = [
  'ready',
  'preparing',
  'finalizing',
  'finalizing-stopping',
  'finalizing-saving',
  'no-source',
  'recording',
  'recording-after-countdown',
  'recording-audio-degraded',
  'paused',
  'completed',
  'recovery',
  'recovery-multi',
  'countdown',
  'countdown-3',
  'countdown-2',
  'countdown-1',
  'blocked',
  'failed',
  'unavailable',
  'encoder-unavailable',
  'audio-unavailable',
  'output-unwritable',
  'recording-error',
];

/** Existing initializer aliases, shell navigation and inherited Storybook args. */
const legacyScenarios: Record<string, readonly string[]> = {
  record: [
    'default',
    'benchmark-metrics',
    ...recorderStates,
    ...recorderStates.map((scenario) => `record-${scenario}`),
  ],
  edit: [
    'ready',
    'default',
    'editor-empty',
    'editor-missing-media',
    'editor-multitrack',
    'edit-inspector',
    'editor-selected-clip-inspector',
  ],
  settings: ['ready', 'default', 'standard', 'expert', 'Standard', 'Expert'],
  diagnostics: ['ready', 'default', 'degraded', ...DIAGNOSTICS_SCENARIOS],
  logs: ['ready', 'settings-standard'],
  about: [
    'ready',
    'settings-standard',
    'about-managed',
    'about-unofficial',
    'about-debug',
    'about-dirty-source',
  ],
  region: ['ready', 'empty', 'drawn', 'locked'],
  hud: [
    'recording',
    'paused',
    'warning',
    'hud-full',
    'hud-diagnostics-only',
    ...recordingHudScenarios,
  ],
  recovery: ['recovery', 'recovery-multi'],
  'crash-report': [
    'ready',
    'crash-report',
    'crash-report-recording',
    'crash-report-no-dump',
    'crash-report-no-folder',
    'crash-report-remember',
    'crash-report-expanded',
    'crash-report-long',
  ],
  'recording-error': ['ready', 'recording-error'],
  'whats-new': ['ready', 'whats-new', 'whats-new-post-update'],
  'quick-controls': ['ready'],
};
const sceneKey = ({ surface, scenario }: ProductScene) => JSON.stringify([surface, scenario]);
const currentScenes = new Set(
  [
    ...localPresets,
    ...productSurfaces.map(({ id: surface, scenario }) => ({ surface, scenario })),
    ...Object.entries(legacyScenarios).flatMap(([surface, scenarios]) =>
      scenarios.map((scenario) => ({ surface, scenario })),
    ),
    // createInstaller accepts the surface prefix for its existing, enumerated states.
    ...localPresets
      .filter(({ surface }) => surface === 'setup' || surface === 'updater')
      .map(({ surface, scenario }) => ({ surface, scenario: `${surface}-${scenario}` })),
  ].map(sceneKey),
);

/** Unknown product states must never silently replay an unrelated baseline fixture. */
export function isSupportedProductScene(
  scene: ProductScene | undefined,
  development?: DesignDocument['development'],
): boolean {
  if (!scene || !productSurfaces.some(({ id }) => id === scene.surface)) return false;
  const pinnedDevelopment =
    development?.version === DEVELOPMENT_REFERENCE.version &&
    development.sourceCommit === DEVELOPMENT_REFERENCE.sourceCommit;
  if (development !== undefined && !pinnedDevelopment) return false;
  return (
    currentScenes.has(sceneKey(scene)) ||
    (pinnedDevelopment && !!developmentScenario(scene.surface, scene.scenario))
  );
}

export function ScenarioComposition({ scene }: { scene: ProductScene }) {
  const development = useDesign()?.document.development;
  const surface = productSurfaces.find((item) => item.id === scene.surface);
  if (!surface) throw new Error(`Unsupported ExoSnap surface: ${scene.surface}`);
  if (!isSupportedProductScene(scene, development))
    throw new Error(`Unsupported ExoSnap scene: ${scene.surface}/${scene.scenario}`);
  return surface.group === 'Application' ? (
    <AppShell surface={surface.id as Surface} scenario={scene.scenario} />
  ) : (
    <Auxiliary surface={surface.id as AuxiliarySurface} scenario={scene.scenario} />
  );
}
