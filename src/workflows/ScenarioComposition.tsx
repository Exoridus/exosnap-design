import { AppShell, type Surface } from '../windows/AppShell';
import { Auxiliary, type AuxiliarySurface } from '../windows/Auxiliary';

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

export function ScenarioComposition({ scene }: { scene: ProductScene }) {
  const surface = productSurfaces.find((item) => item.id === scene.surface);
  if (!surface) throw new Error(`Unsupported ExoSnap surface: ${scene.surface}`);
  return surface.group === 'Application' ? (
    <AppShell surface={surface.id as Surface} scenario={scene.scenario} />
  ) : (
    <Auxiliary surface={surface.id as AuxiliarySurface} scenario={scene.scenario} />
  );
}
