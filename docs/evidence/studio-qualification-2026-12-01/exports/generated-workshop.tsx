/**
 * Untitled experiment
 * Place this file in src/targets/ and import its default component into a story or route.
 * Uses shared ExoSnap components, the deterministic scenario, and validated design overrides.
 * Native baseline: cee33654a26bb10e3ad020e62f75e2c4756d337b
 * Application interaction after the scenario starts is session state; it is not serialized.
 *
 */
import { DesignReplay } from '../inspector/DesignReplay';
import type { DesignDocument } from '../inspector/types';
import { CompositionWorkshop } from '../experiments/CompositionWorkshop';
import '../foundations/global.css';

export const design: DesignDocument = {
  "format": "exosnap.design-experiment",
  "version": 1,
  "componentVersion": "1",
  "name": "Untitled experiment",
  "storyId": "windows-application--live",
  "baseline": "cee33654a26bb10e3ad020e62f75e2c4756d337b",
  "overrides": {
    "lab.title": {
      "text": "Reconstructed Workshop"
    }
  },
  "tokens": {},
  "added": [],
  "globals": {
    "theme": "dark",
    "accent": "aqua",
    "locale": "en",
    "width": 1280,
    "height": 800
  },
  "composition": "workshop",
  "scene": {
    "surface": "workshop",
    "scenario": "default"
  },
  "sources": {}
};

export default function SavedDesign() {
  return (
    <DesignReplay document={design}>
      <CompositionWorkshop />
    </DesignReplay>
  );
}
