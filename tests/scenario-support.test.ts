import { describe, expect, it } from 'vitest';
import references from '../references/scenarios.json';
import supportData from '../references/scenario-support.json';
import { createEditorState } from '../src/mocks/editor';
import { createRecorder } from '../src/mocks/recorder';
import { createLedgerSession } from '../src/mocks/ledger';
import {
  getScenarioSupport,
  getScenarioTarget,
  scenarioStoryUrl,
} from '../src/reference/scenarioSupport';

function argsFor(item: { area: string; scenario: string }) {
  const href = scenarioStoryUrl(item);
  expect(href).not.toBeNull();
  return new URL(href!, 'https://design.example/storybook/').searchParams;
}

describe('truthful native-scenario routing', () => {
  it('keeps standalone ledger examples distinct from the explicit native after-stop initialization', () => {
    const current = supportData.presets.find((preset) => preset.id === 'diagnostics-ledger')!;
    const stopped = supportData.presets.find(
      (preset) => preset.id === 'diagnostics-ledger-stopped',
    )!;
    expect(createLedgerSession(current.scenario).phase).toBe('current');
    expect(createLedgerSession(stopped.scenario).phase).toBe('stopped');
    expect(current.storyId).not.toBe(stopped.storyId);
    const native = { area: 'Diagnostics', scenario: 'live-after-stop-expanded' };
    expect(getScenarioSupport(native).support).toBe('local-preset');
    expect(getScenarioTarget(native)?.scenario).toBe('diagnostics-live-after-stop-expanded');
    expect(createLedgerSession(getScenarioTarget(native)!.scenario).phase).toBe('stopped');
  });
  it('keeps an unsupported native state reference-only and opens a named baseline', () => {
    const item = { area: 'Record', scenario: 'preparing' };
    expect(getScenarioSupport(item).support).toBe('reference-only');
    expect(getScenarioSupport(item).presetId).toBeNull();
    expect(argsFor(item).get('args')).toBe('surface:record;scenario:ready');
    expect(createRecorder(getScenarioTarget(item)!.scenario).status).toBe('ready');
  });

  it('never infers a preset from a state-name substring', () => {
    const item = { area: 'Record', scenario: 'recording-not-in-the-audit' };
    expect(getScenarioSupport(item).support).toBe('reference-only');
    expect(argsFor(item).get('args')).not.toContain(item.scenario);
    expect(getScenarioTarget(item)?.scenario).toBe('ready');
    expect(scenarioStoryUrl({ area: 'Unknown native app', scenario: 'recording' })).toBeNull();
  });

  it('maps the native export-done alias to an actual completed editor state', () => {
    const item = { area: 'Editor', scenario: 'edit-export-done' };
    expect(getScenarioSupport(item).support).toBe('local-preset');
    const target = getScenarioTarget(item)!;
    expect(target.scenario).toBe('edit-export-done');
    expect(argsFor(item).get('path')).toBe('/story/windows-editor--export-complete');
    const state = createEditorState(target.scenario);
    expect(state.rightPanel).toBe('export');
    expect(state.exportJob).toEqual({ status: 'complete', progress: 100 });
  });

  it('retains actual degraded recording behavior through a supported route', () => {
    const target = getScenarioTarget({ area: 'Record', scenario: 'recording-audio-degraded' })!;
    const state = createRecorder(target.scenario);
    expect(state.status).toBe('recording');
    expect(state.failure).toBe('audio');
  });

  it('does not infer unsupported editor families from available editing features', () => {
    const item = { area: 'Editor', scenario: 'edit-spacer-selected' };
    expect(getScenarioSupport(item).support).toBe('reference-only');
    const target = getScenarioTarget(item)!;
    expect(target.scenario).toBe('edit-default');
    expect(createEditorState(target.scenario).crossfade).toBe(false);
  });

  it('routes the two explicit junction presets to their distinct initialized states', () => {
    for (const scenario of ['edit-crossfade-popup', 'edit-transition-selected']) {
      const item = { area: 'Editor', scenario };
      expect(getScenarioSupport(item).support).toBe('local-preset');
      const target = getScenarioTarget(item)!;
      expect(target.scenario).toBe(scenario);
      expect(argsFor(item).get('path')).toBe(
        scenario === 'edit-crossfade-popup'
          ? '/story/windows-editor--crossfade-popup'
          : '/story/windows-editor--transition-selected',
      );
      const state = createEditorState(target.scenario);
      expect(state.document.junctions).toHaveLength(2);
      expect(state.selectedJunction).not.toBeNull();
      expect(state.junctionPopup).toBe(
        scenario === 'edit-crossfade-popup' ? state.selectedJunction : null,
      );
      expect(state.rightPanel).toBe(scenario === 'edit-transition-selected' ? 'details' : 'none');
    }
  });

  it('routes relink review and the newly implemented explicit source audio-choice fixture', () => {
    const item = { area: 'Editor', scenario: 'edit-source-relink-review' };
    expect(getScenarioSupport(item).support).toBe('local-preset');
    const target = getScenarioTarget(item)!;
    expect(target.scenario).toBe('edit-source-relink-review');
    expect(argsFor(item).get('path')).toBe('/story/windows-editor--source-relink-review');
    const state = createEditorState(target.scenario);
    expect(state.leftPanel).toBe('media');
    expect(state.sourceReplacement).toMatchObject({
      candidate: 'changed',
      adoptChangedBytes: false,
      selectedStreams: ['game', 'microphone'],
    });
    expect(state.document.clips).toHaveLength(2);
    expect(state.document.clips.every((clip) => clip.duration === 2)).toBe(true);
    const sibling = { area: 'Editor', scenario: 'edit-source-audio-choice' };
    expect(getScenarioSupport(sibling).support).toBe('local-preset');
    expect(getScenarioTarget(sibling)?.scenario).toBe('edit-source-audio-choice');
    expect(createEditorState(getScenarioTarget(sibling)!.scenario).sourceChoice).toMatchObject({
      selectedStreams: [],
      overlapConfirmed: false,
    });
  });

  it('keeps empty and drawn region routes distinct without inventing a captured locked family', () => {
    for (const [scenario, story] of [
      ['region-selection-empty', 'windows-auxiliary--region-selection-empty'],
      ['region-selection-drawn', 'windows-auxiliary--region-selection'],
    ]) {
      const item = { area: 'Overlay', scenario };
      expect(getScenarioSupport(item).support).toBe('local-preset');
      expect(getScenarioTarget(item)?.scenario).toBe(scenario);
      expect(argsFor(item).get('path')).toBe(`/story/${story}`);
    }
    expect(supportData.presets.find((preset) => preset.id === 'region-locked')).toMatchObject({
      scenario: 'region-selection-locked',
      storyId: 'windows-auxiliary--region-selection-locked',
      visualQualification: 'not-qualified',
    });
    expect(
      supportData.families.some((family) => family.scenario === 'region-selection-locked'),
    ).toBe(false);
  });

  it('routes the two native notification hub families to the qualified shell presets', () => {
    for (const [scenario, localScenario, story] of [
      ['record_notification-hub', 'notification-hub', 'windows-notifications--empty'],
      ['record_notification-hub-many', 'notification-hub-many', 'windows-notifications--many'],
    ]) {
      const item = { area: 'Record workflow', scenario };
      expect(getScenarioSupport(item).support).toBe('local-preset');
      expect(getScenarioTarget(item)?.scenario).toBe(localScenario);
      expect(getScenarioTarget(item)?.surface).toBe('record');
      expect(argsFor(item).get('path')).toBe(`/story/${story}`);
      expect(argsFor(item).get('args')).toBe(`surface:record;scenario:${localScenario}`);
      expect(getScenarioSupport(item).visualQualification).toBe('not-qualified');
    }
    expect(
      getScenarioSupport({ area: 'Record workflow', scenario: 'record_notification-hub-history' })
        .support,
    ).toBe('reference-only');
    expect(supportData.presets.find((preset) => preset.id === 'notifications')?.storyId).toBe(
      'windows-auxiliary--notifications',
    );
  });

  it('normalizes capitalized Expert and routes Logs and auxiliary windows to their actual stories', () => {
    expect(getScenarioTarget({ area: 'Settings', scenario: 'Expert' })?.scenario).toBe(
      'settings-expert',
    );
    expect(argsFor({ area: 'Logs', scenario: 'default' }).get('args')).toBe(
      'surface:logs;scenario:default',
    );
    expect(argsFor({ area: 'Setup', scenario: 'progress' }).get('path')).toBe(
      '/story/windows-auxiliary--setup-installing',
    );
    expect(argsFor({ area: 'Updater', scenario: 'download' }).get('path')).toBe(
      '/story/windows-auxiliary--updater',
    );
    expect(argsFor({ area: 'Overlay', scenario: 'hud-countdown' }).get('args')).toBe(
      'surface:countdown;scenario:hud-countdown',
    );
  });

  it('routes native empty and long Logs families to their own explicit initializers', () => {
    for (const [scenario, story] of [
      ['empty', 'windows-settings-and-diagnostics--logs-empty'],
      ['long-message', 'windows-settings-and-diagnostics--logs-long-message'],
    ]) {
      const family = { area: 'Logs', scenario };
      expect(getScenarioSupport(family).support).toBe('local-preset');
      expect(getScenarioSupport(family).visualQualification).toBe('not-qualified');
      expect(getScenarioTarget(family)).toMatchObject({ surface: 'logs', scenario });
      expect(argsFor(family).get('path')).toBe(`/story/${story}`);
      expect(argsFor(family).get('args')).toBe(`surface:logs;scenario:${scenario}`);
    }
  });

  it('maps every reference family once while preserving all composition identities and unqualified status', () => {
    const expectedFamilies = new Set(
      references.compositions.map((item) => `${item.area}/${item.scenario}`),
    );
    expect(new Set(supportData.families.map((item) => item.key))).toEqual(expectedFamilies);
    expect(expectedFamilies.size).toBe(219);
    expect(new Set(supportData.families.flatMap((item) => item.compositionKeys))).toEqual(
      new Set(references.compositions.map((item) => item.key)),
    );
    const live = supportData.families.filter((item) => item.support === 'local-preset');
    expect(live).toHaveLength(supportData.counts.familiesWithLocalPreset);
    expect(supportData.families.filter((item) => item.support === 'reference-only')).toHaveLength(
      supportData.counts.referenceOnlyFamilies,
    );
    for (const family of supportData.families) {
      expect(family.visualQualification).toBe('not-qualified');
      expect(getScenarioTarget(family)).not.toBeNull();
      if (family.support === 'reference-only') expect(family.presetId).toBeNull();
    }
  });
});
