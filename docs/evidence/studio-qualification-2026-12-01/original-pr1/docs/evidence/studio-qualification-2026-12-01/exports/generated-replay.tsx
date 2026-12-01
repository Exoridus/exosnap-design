/**
 * Reconstructed capture
 * Place this file in src/targets/ and import its default component into a story or route.
 * Uses shared ExoSnap components, the deterministic scenario, and validated design overrides.
 * Native baseline: cee33654a26bb10e3ad020e62f75e2c4756d337b
 * Application interaction after the scenario starts is session state; it is not serialized.
 *
 */
import { DesignReplay } from '../inspector/DesignReplay';
import type { DesignDocument } from '../inspector/types';
import { ScenarioComposition } from '../workflows/ScenarioComposition';
import '../foundations/global.css';

export const design: DesignDocument = {
  "format": "exosnap.design-experiment",
  "version": 1,
  "componentVersion": "1",
  "name": "Reconstructed capture",
  "storyId": "windows-application--live",
  "baseline": "cee33654a26bb10e3ad020e62f75e2c4756d337b",
  "overrides": {
    "recorder.record-button": {
      "component": "Button",
      "styleTarget": "component",
      "text": "Capture from TSX",
      "style": {
        "padding": 18,
        "whiteSpace": "nowrap"
      }
    }
  },
  "tokens": {},
  "added": [],
  "globals": {
    "theme": "light",
    "accent": "aqua",
    "locale": "en",
    "width": 1280,
    "height": 800
  },
  "composition": "product",
  "scene": {
    "surface": "record",
    "scenario": "ready"
  },
  "sources": {
    "recorder.record-button": {
      "name": "Record",
      "source": "app/quick/ExoSnap/Quick/RecordSplitButton.qml",
      "component": "Button"
    }
  }
};

export default function SavedDesign() {
  return (
    <DesignReplay document={design}>
      <ScenarioComposition scene={design.scene!} />
    </DesignReplay>
  );
}
