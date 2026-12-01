import { withComposition } from './composition';
import { parseDocument } from './format';
import type { DesignDocument } from './types';
import sourceManifest from '../../references/source-manifest.json';

const nativePaths = new Set(sourceManifest.sourceFiles.map((file) => file.path));

function jsonBlock(value: unknown): string {
  const json = JSON.stringify(
    value,
    (key: string, entry: unknown) => {
      if (entry === null || typeof entry !== 'object' || Array.isArray(entry)) return entry;
      const entries = Object.entries(entry);
      // CSS shorthand precedence and duplicate token aliases depend on authored order.
      if (
        key === 'style' ||
        (key === 'tokens' &&
          new Set(entries.map(([name]) => name.replace(/^--exo-/, ''))).size !== entries.length)
      )
        return entry;
      return Object.fromEntries(
        entries.sort(([left], [right]) => (left < right ? -1 : left > right ? 1 : 0)),
      );
    },
    2,
  );
  return `\`\`\`json\n${json}\n\`\`\``;
}

/** A source-scoped specification from a saved design; never a native-code conversion. */
export function nativeHandoff(input: DesignDocument): string {
  const document = withComposition(parseDocument(JSON.stringify(input)));
  const sources = document.sources ?? {};
  const target = {
    name: document.name,
    status: document.target?.status ?? 'proposed',
    baseline: document.baseline,
    ...(document.originBaseline ? { originBaseline: document.originBaseline } : {}),
    storyId: document.storyId,
    composition: document.composition,
    scene: document.scene ?? null,
    globals: document.globals,
  };
  const changes = {
    tokens: document.tokens,
    instances: Object.keys(document.overrides)
      .sort()
      .map((id) => {
        const source = sources[id];
        return {
          id,
          name: source?.name ?? id,
          source: source?.source ?? null,
          parentId: source?.parentId ?? null,
          parentSource: source?.parentId ? (sources[source.parentId]?.source ?? null) : null,
          component: document.overrides[id].component ?? source?.component ?? null,
          changes: document.overrides[id],
        };
      }),
    added: document.added.map((item) => ({
      ...item,
      parentSource: sources[item.parentId]?.source ?? null,
    })),
  };
  const nativeSources = [
    ...new Set([
      ...changes.instances.flatMap((item) => [item.source, item.parentSource]),
      ...changes.added.map((item) => item.parentSource),
    ]),
  ]
    .filter((source): source is string => source !== null && nativePaths.has(source))
    .sort();
  const filename = document.name.replace(/[^a-z0-9-]/gi, '-');
  return [
    '# ExoSnap native handoff',
    '## Target and reproduction',
    jsonBlock(target),
    'Logical dimensions are CSS pixels. Review status describes this Target only; approval does not establish native implementation, visual acceptance or a new Current baseline.',
    '## Authored changes',
    jsonBlock(changes),
    'Source paths identify existing QML/C++ lookup points. The containing layout may own the changed property. A null source requires manual mapping. Array order is preserved for added components.',
    '## Native source references',
    nativeSources.length
      ? nativeSources
          .map(
            (source) =>
              `- [${source}](${sourceManifest.repositoryUrl}/blob/${document.baseline}/${source})`,
          )
          .join('\n')
      : 'No recorded native source path is available; map the selected instances and additions manually.',
    'Only paths recorded in the source inventory receive links. Other supplied paths remain unverified; added components need a native implementation in their mapped parent.',
    '## Companion exports and replay',
    `Download these separately from Export and keep them beside this handoff:\n\n- Portable design: [${filename}.json](${filename}.json) using Export JSON.\n- React replay: [${filename}.tsx](${filename}.tsx) using Export TSX.\n- Optional image: [${filename}-application.png](${filename}-application.png) using Export PNG.`,
    'This handoff does not create those files. Reopen the saved Target before taking its PNG; images capture the current rendered application, including subsequent live interactions.',
    'The TSX replay uses [ExoSnap Design](https://github.com/Exoridus/exosnap-design) and its locked React dependencies, shared DesignReplay/composition components, global CSS, original fonts and assets. Place the TSX in src/targets/ and import its default component into a repository story or route. A custom composition additionally requires its original story children.',
    '## Native implementation and verification',
    'Implement against the stated native baseline using shared native components. Translate layout and presentation intent while preserving application-owned values, handlers, focus, commit/cancel boundaries and undo transactions.',
    'Reproduce the listed scene, theme, accent, locale and logical dimensions with equivalent fixture content. Verify native behavior and equivalent captures, then update Current through an explicit baseline change.',
    'This handoff does not convert arbitrary React or CSS into QML and does not include live media projects, recording clocks, transient menus or private runtime state. A custom composition still needs its original matching story.',
    '',
  ].join('\n\n');
}
