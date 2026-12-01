# ExoSnap native handoff

## Target and reproduction

```json
{
  "baseline": "cee33654a26bb10e3ad020e62f75e2c4756d337b",
  "composition": "product",
  "globals": {
    "accent": "violet",
    "height": 720,
    "locale": "en",
    "theme": "light",
    "width": 1000
  },
  "name": "Recorder target",
  "scene": {
    "scenario": "paused",
    "surface": "record"
  },
  "status": "approved",
  "storyId": "windows-application--live"
}
```

Logical dimensions are CSS pixels. Review status describes this Target only; approval does not establish native implementation, visual acceptance or a new Current baseline.

## Authored changes

```json
{
  "added": [
    {
      "component": "Text",
      "id": "target.note",
      "parentId": "recorder.actions",
      "parentSource": "app/quick/ExoSnap/Quick/RecordTransportDock.qml",
      "text": "Review first"
    }
  ],
  "instances": [
    {
      "changes": {
        "component": "Button",
        "style": {
          "padding": 18,
          "whiteSpace": "nowrap"
        },
        "styleTarget": "component",
        "text": "Capture target"
      },
      "component": "Button",
      "id": "recorder.record-button",
      "name": "RecordButton",
      "parentId": "recorder.actions",
      "parentSource": "app/quick/ExoSnap/Quick/RecordTransportDock.qml",
      "source": "app/quick/ExoSnap/Quick/RecordSplitButton.qml"
    },
    {
      "changes": {
        "hidden": true
      },
      "component": null,
      "id": "unmapped.layer",
      "name": "unmapped.layer",
      "parentId": null,
      "parentSource": null,
      "source": null
    }
  ],
  "tokens": {
    "accent": "#126b7a",
    "space-md": "14px"
  }
}
```

Source paths identify existing QML/C++ lookup points. The containing layout may own the changed property. A null source requires manual mapping. Array order is preserved for added components.

## Native source references

- [app/quick/ExoSnap/Quick/RecordSplitButton.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/RecordSplitButton.qml)
- [app/quick/ExoSnap/Quick/RecordTransportDock.qml](https://github.com/Exoridus/exosnap/blob/cee33654a26bb10e3ad020e62f75e2c4756d337b/app/quick/ExoSnap/Quick/RecordTransportDock.qml)

Only paths recorded in the source inventory receive links. Other supplied paths remain unverified; added components need a native implementation in their mapped parent.

## Companion exports and replay

Download these separately from Export and keep them beside this handoff:

- Portable design: [Recorder-target.json](Recorder-target.json) using Export JSON.
- React replay: [Recorder-target.tsx](Recorder-target.tsx) using Export TSX.
- Optional image: [Recorder-target-application.png](Recorder-target-application.png) using Export PNG.

This handoff does not create those files. Reopen the saved Target before taking its PNG; images capture the current rendered application, including subsequent live interactions.

The TSX replay uses [ExoSnap Design](https://github.com/Exoridus/exosnap-design) and its locked React dependencies, shared DesignReplay/composition components, global CSS, original fonts and assets. Place the TSX in src/targets/ and import its default component into a repository story or route. A custom composition additionally requires its original story children.

## Native implementation and verification

Implement against the stated native baseline using shared native components. Translate layout and presentation intent while preserving application-owned values, handlers, focus, commit/cancel boundaries and undo transactions.

Reproduce the listed scene, theme, accent, locale and logical dimensions with equivalent fixture content. Verify native behavior and equivalent captures, then update Current through an explicit baseline change.

This handoff does not convert arbitrary React or CSS into QML and does not include live media projects, recording clocks, transient menus or private runtime state. A custom composition still needs its original matching story.

