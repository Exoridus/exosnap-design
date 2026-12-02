/**
 * Recorder Start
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
  "name": "Recorder Start",
  "storyId": "windows-application--live",
  "baseline": "cee33654a26bb10e3ad020e62f75e2c4756d337b",
  "overrides": {
    "recorder.record-button": {
      "text": "Aufnahme starten",
      "component": "Button",
      "styleTarget": "component",
      "style": {
        "padding": "12px 20px"
      }
    }
  },
  "tokens": {},
  "added": [],
  "globals": {
    "theme": "dark",
    "accent": "aqua",
    "locale": "de",
    "width": 1280,
    "height": 800
  },
  "composition": "product",
  "scene": {
    "surface": "record",
    "scenario": "ready"
  },
  "sources": {
    "app.brand": {
      "name": "ExoBrandWordmark",
      "parentId": "app.chrome"
    },
    "app.source-confidence": {
      "name": "SourceConfidence",
      "source": "app/quick/ExoSnap/Quick/SourceConfidence.qml",
      "parentId": "app.chrome"
    },
    "app.notifications.bell": {
      "name": "NotificationBell",
      "source": "app/quick/ExoSnap/Quick/NotificationBell.qml",
      "parentId": "app.chrome"
    },
    "app.chrome": {
      "name": "WindowChrome",
      "source": "app/quick/ExoSnap/Quick/AppShell.qml",
      "parentId": "app.shell"
    },
    "recorder.preview": {
      "name": "RecordPreviewStage",
      "source": "app/quick/ExoSnap/Quick/RecordPage.qml",
      "parentId": "recorder.root"
    },
    "recorder.sources": {
      "name": "RecordSourceToggles",
      "parentId": "recorder.transport"
    },
    "recorder.timer": {
      "name": "RecordingTime",
      "parentId": "recorder.transport"
    },
    "recorder.record-button": {
      "name": "RecordButton",
      "source": "app/quick/ExoSnap/Quick/RecordSplitButton.qml",
      "parentId": "recorder.actions",
      "component": "Button"
    },
    "recorder.actions": {
      "name": "RecordActions",
      "parentId": "recorder.transport"
    },
    "recorder.transport": {
      "name": "RecordTransportDock",
      "source": "app/quick/ExoSnap/Quick/RecordTransportDock.qml",
      "parentId": "recorder.root"
    },
    "recorder.root": {
      "name": "RecordPage",
      "source": "app/quick/ExoSnap/Quick/RecordPage.qml",
      "parentId": "app.shell"
    },
    "app.shell": {
      "name": "AppShell",
      "source": "app/quick/ExoSnap/Quick/AppShell.qml"
    }
  },
  "target": {
    "status": "proposed"
  }
};

export default function SavedDesign() {
  return (
    <DesignReplay document={design}>
      <ScenarioComposition scene={design.scene!} />
    </DesignReplay>
  );
}
