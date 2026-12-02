import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { canRestoreDocument, WORKSHOP_STORY } from '../src/inspector/composition';
import { DesignReplay } from '../src/inspector/DesignReplay';
import { createDocument, parseDocument } from '../src/inspector/format';
import { tsxSuggestions } from '../src/inspector/tsx';
import type { DesignDocument, DesignScene } from '../src/inspector/types';
import { localPresets } from '../src/reference/scenarioSupport';
import { DEVELOPMENT_REFERENCE, developmentScenarios } from '../src/targets/developmentReference';
import { productSurfaces, ScenarioComposition } from '../src/workflows/ScenarioComposition';

function productDocument(
  scene: DesignScene,
  development?: DesignDocument['development'],
): DesignDocument {
  return {
    ...createDocument('windows-application--live', { locale: 'en' }),
    composition: 'product',
    scene,
    ...(development ? { development } : {}),
  };
}

describe('portable product scene boundaries', () => {
  it('refuses an unknown Recorder state instead of exporting or rendering a Ready fallback', () => {
    const scene = { surface: 'record', scenario: 'totally-unregistered-recording' };
    const document = parseDocument(JSON.stringify(productDocument(scene)));

    expect(document.scene).toEqual(scene);
    expect(canRestoreDocument(document, document.storyId)).toBe(false);
    expect(() => tsxSuggestions(document)).toThrow('Unsupported product scene');
    expect(() => renderToStaticMarkup(createElement(ScenarioComposition, { scene }))).toThrow(
      /Unsupported ExoSnap scene/,
    );
  });

  it('matches exact surface and scenario pairs without accepting similar unregistered names', () => {
    for (const [surface, scenario] of [
      ['record', 'edit-default'],
      ['record', 'record-preparing-unknown'],
      ['settings', 'profile-audio-unregistered'],
      ['updater', 'updater-unregistered'],
      ['unknown-surface', 'ready'],
    ]) {
      const document = productDocument({ surface, scenario });
      expect(canRestoreDocument(document, document.storyId), `${surface}/${scenario}`).toBe(false);
    }
  });

  it('keeps every registered local preset and default surface available for portable replay', () => {
    for (const scene of [
      ...localPresets,
      ...productSurfaces.map(({ id: surface, scenario }) => ({ surface, scenario })),
    ]) {
      const document = productDocument({ surface: scene.surface, scenario: scene.scenario });
      expect(
        canRestoreDocument(document, document.storyId),
        `${scene.surface}/${scene.scenario}`,
      ).toBe(true);
      expect(() => tsxSuggestions(document)).not.toThrow();
    }
  });

  it('retains explicit initializer aliases and scenarios emitted by existing shell navigation', () => {
    for (const [surface, scenario] of [
      ['record', 'finalizing'],
      ['record', 'record-countdown-2'],
      ['record', 'benchmark-metrics'],
      ['edit', 'default'],
      ['edit', 'editor-empty'],
      ['edit', 'editor-missing-media'],
      ['edit', 'editor-multitrack'],
      ['edit', 'edit-inspector'],
      ['edit', 'editor-selected-clip-inspector'],
      ['settings', 'ready'],
      ['diagnostics', 'ready'],
      ['diagnostics', 'diagnostics-expanded'],
      ['diagnostics', 'degraded'],
      ['logs', 'ready'],
      ['logs', 'settings-standard'],
      ['about', 'settings-standard'],
      ['about', 'about-debug'],
      ['setup', 'setup-install'],
      ['updater', 'updater-red-details'],
      ['region', 'drawn'],
      ['region', 'locked'],
      ['hud', 'recording'],
      ['hud', 'hud-full'],
      ['recovery', 'recovery-multi'],
      ['crash-report', 'crash-report-expanded'],
      ['recording-error', 'recording-error'],
      ['whats-new', 'whats-new-post-update'],
      ['quick-controls', 'ready'],
    ]) {
      const document = productDocument({ surface, scenario });
      expect(canRestoreDocument(document, document.storyId), `${surface}/${scenario}`).toBe(true);
      expect(tsxSuggestions(document)).toContain(`"scenario": "${scenario}"`);
    }
  });

  it('requires matching pinned development evidence for each registered development scene', () => {
    for (const { surface, scenario } of developmentScenarios) {
      const scene = { surface, scenario };
      const document = productDocument(scene, DEVELOPMENT_REFERENCE);
      expect(canRestoreDocument(document, document.storyId), `${surface}/${scenario}`).toBe(true);
      expect(canRestoreDocument(productDocument(scene), document.storyId)).toBe(false);
      expect(
        canRestoreDocument(
          productDocument(scene, { ...DEVELOPMENT_REFERENCE, sourceCommit: '0'.repeat(40) }),
          document.storyId,
        ),
      ).toBe(false);
      expect(() => tsxSuggestions(document)).not.toThrow();
    }
    expect(
      canRestoreDocument(
        productDocument(
          { surface: 'record', scenario: 'v012-project-ready' },
          DEVELOPMENT_REFERENCE,
        ),
        'windows-application--live',
      ),
    ).toBe(false);
  });

  it('requires the same development opt-in at the actual shared renderer', () => {
    const scene = { surface: 'setup', scenario: 'v012-denied' };
    expect(() => renderToStaticMarkup(createElement(ScenarioComposition, { scene }))).toThrow(
      /Unsupported ExoSnap scene/,
    );
    const document = productDocument(scene, DEVELOPMENT_REFERENCE);
    expect(() =>
      renderToStaticMarkup(
        createElement(DesignReplay, {
          document,
          children: createElement(ScenarioComposition, { scene }),
        }),
      ),
    ).not.toThrow();
  });

  it('preserves custom-story and legacy Workshop restoration independently of product scenes', () => {
    const custom: DesignDocument = {
      ...createDocument('custom-composition'),
      composition: 'custom',
      scene: { surface: 'custom-surface', scenario: 'custom-state' },
    };
    expect(canRestoreDocument(custom, custom.storyId)).toBe(true);
    expect(canRestoreDocument(custom, 'windows-application--live')).toBe(false);
    expect(tsxSuggestions(custom)).toContain('{children}');
    const workshop = {
      ...createDocument(WORKSHOP_STORY),
      composition: undefined,
      scene: { surface: 'record', scenario: 'unknown-legacy-scene' },
    };
    expect(canRestoreDocument(workshop, 'windows-application--live')).toBe(true);
    expect(tsxSuggestions(workshop)).toContain('<CompositionWorkshop />');
  });
});
