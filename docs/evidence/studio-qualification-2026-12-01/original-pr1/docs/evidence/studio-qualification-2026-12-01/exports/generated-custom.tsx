/**
 * Untitled experiment
 * Place this file in src/targets/ and import its default component into a story or route.
 * Uses shared ExoSnap components, the deterministic scenario, and validated design overrides.
 * Native baseline: cee33654a26bb10e3ad020e62f75e2c4756d337b
 * Application interaction after the scenario starts is session state; it is not serialized.
 * This custom story needs its original composition passed as children.
 */
import { DesignReplay } from '../inspector/DesignReplay';
import type { DesignDocument } from '../inspector/types';
import type { ReactNode } from 'react';
import '../foundations/global.css';

export const design: DesignDocument = {
  "format": "exosnap.design-experiment",
  "version": 1,
  "componentVersion": "1",
  "name": "Untitled experiment",
  "storyId": "custom-story",
  "baseline": "cee33654a26bb10e3ad020e62f75e2c4756d337b",
  "overrides": {},
  "tokens": {},
  "added": [],
  "globals": {
    "theme": "dark",
    "accent": "aqua",
    "locale": "de",
    "width": 1120,
    "height": 760
  },
  "composition": "custom"
};

export default function SavedDesign({ children }: { children: ReactNode }) {
  return (
    <DesignReplay document={design}>
      {children}
    </DesignReplay>
  );
}
