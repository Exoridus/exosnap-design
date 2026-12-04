import { createDocument, parseDocument } from '../inspector/format';
import type { DesignDocument } from '../inspector/types';
import { DEVELOPMENT_REFERENCE, developmentScenarios } from './developmentReference';

export interface BuiltinTarget {
  id: string;
  group: 'Setup' | 'Projects' | 'Diagnostics';
  document: DesignDocument;
}

const criteria = {
  Setup: [
    'Show current-user installation by default, preserve an existing installation scope, and explain when Windows administrator approval is required.',
    'Handle missing prerequisites, external ownership, declined permission and cancellation using the displayed native decision path.',
    'Keep recordings and settings unless the native flow explicitly permits the user to request their removal.',
  ],
  Projects: [
    'Preserve the previous saved project and current edit when saving fails, is cancelled, or detects a newer file on disk.',
    'Retain the recovery checkpoint after opening it; clear it only after an explicit successful save.',
    'Relink missing media without replacing clip identity, timing, linked selection or undo history.',
    'Keep linked video/audio operations, track states and completed numeric edits as coherent undo transactions.',
  ],
  Diagnostics: [
    'Keep the application unprivileged; start optional privileged collection only under the selected administrator policy.',
    'Distinguish declined permission, unavailable companion, collection failure, waiting for evidence and measured samples.',
    'Turning collection off stops it; navigating to Settings and back retains the current collection state.',
    'Offer native off/on retry without claiming that a retry repairs an unavailable collector.',
  ],
};
const intent = {
  Setup:
    'Review the complete installer and updater decisions against the pinned native source, including scope, prerequisites, permission and external ownership.',
  Projects:
    'Review project persistence, interrupted-edit recovery, relinking and linked multi-track editing through the existing Editor. File and media operations are deterministic browser fixtures.',
  Diagnostics:
    'Review optional diagnostics collection, administrator policy and evidence-aware readouts through the existing Diagnostics and Settings surfaces.',
};
const rootSources: Record<string, { id: string; path: string; name: string }> = {
  setup: { id: 'setup.root', path: 'apps/setup/quick/SetupMain.qml', name: 'Setup' },
  updater: { id: 'updater.root', path: 'apps/updater/quick/UpdaterMain.qml', name: 'Updater' },
  edit: { id: 'editor.workspace', path: 'app/quick/ExoSnap/Quick/EditPage.qml', name: 'Editor' },
  recovery: {
    id: 'recovery.root',
    path: 'app/quick/ExoSnap/Quick/RecoveryOverlay.qml',
    name: 'Recording recovery',
  },
  diagnostics: {
    id: 'diagnostics.root',
    path: 'app/quick/ExoSnap/Quick/DiagnosticsPage.qml',
    name: 'Diagnostics',
  },
};

/** Bundled proposals are read-only input; saving a copy uses the existing local Target store. */
export const builtinTargets: readonly BuiltinTarget[] = developmentScenarios.map((scene) => {
  const name = `v0.12 · ${scene.label}`;
  const source = rootSources[scene.surface];
  return {
    id: `builtin:${scene.surface}:${scene.scenario}`,
    group: scene.group,
    document: parseDocument(
      JSON.stringify({
        ...createDocument('windows-application--live', {
          width: scene.viewport[0],
          height: scene.viewport[1],
        }),
        name,
        composition: 'product',
        scene: { surface: scene.surface, scenario: scene.scenario },
        development: DEVELOPMENT_REFERENCE,
        sources: { [source.id]: { name: source.name, source: source.path } },
        target: {
          status: 'proposed',
          originName: name,
          intent:
            scene.surface === 'recovery'
              ? 'Review interrupted recording recovery, retained failed/cancelled candidates, safe retry and explicit deletion. Browser fixtures do not recover or resume real media.'
              : intent[scene.group],
          acceptanceCriteria: [
            ...(scene.surface === 'recovery'
              ? [
                  'Cancel requests worker cancellation; keep the candidate busy until that worker settles.',
                  'Retain the original recording and its status after failure or cancellation; remove it only after successful finalization or confirmed deletion.',
                  'Keep Decide later and other recording actions disabled while finalization is running.',
                  'Continue requests resumed recording without claiming that capture has already restarted.',
                ]
              : criteria[scene.group]),
            'Obtain maintainer visual and workflow acceptance before advancing Current.',
          ],
        },
      }),
    ),
  };
});

export const featuredTargets = [
  {
    id: 'builtin:setup:v012-install',
    title: 'Setup and updates',
    description: 'Install scope, prerequisites, permission and ownership.',
  },
  {
    id: 'builtin:edit:v012-project-ready',
    title: 'Projects and recovery',
    description: 'Save, reopen, recover and relink missing media.',
  },
  {
    id: 'builtin:diagnostics:v012-companion-off',
    title: 'Optional diagnostics',
    description: 'Administrator policy, collector lifecycle and evidence.',
  },
  {
    id: 'builtin:edit:v012-multitrack',
    title: 'Multi-track editor',
    description: 'Linked video and audio, track controls and undo.',
  },
  {
    id: 'builtin:recovery:v012-recording-recovery',
    title: 'Recording recovery',
    description: 'Finish, cancel, retry or resume interrupted recordings.',
  },
] as const;
