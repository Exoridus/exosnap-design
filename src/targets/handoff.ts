import sourceManifest from '../../references/source-manifest.json';
import { withComposition } from '../inspector/composition';
import { parseDocument } from '../inspector/format';
import { serializeDocument } from '../inspector/serialize';
import type { DesignDocument } from '../inspector/types';

const nativePaths = new Set(sourceManifest.sourceFiles.map((file) => file.path));
const plain = (value: string) => value.replace(/[\r\n]/g, ' ').replace(/[|]/g, '\\|');

/** Companion to the exact JSON, rendered PNG and repository-native TSX in a Target bundle. */
export function targetHandoff(input: DesignDocument): string {
  const document = withComposition(parseDocument(JSON.stringify(input)));
  const target = document.target;
  const portable = JSON.parse(serializeDocument(document)) as DesignDocument;
  const state =
    target?.status === 'approved'
      ? `Maintainer-approved by ${plain(target.approvedBy!)}`
      : 'Proposed — maintainer acceptance pending';
  const sources = portable.sources ?? {};
  const instances = Object.keys(portable.overrides)
    .sort()
    .map((id) => {
      const source = sources[id];
      return {
        id,
        name: source?.name ?? id,
        source: source?.source ?? null,
        parentId: source?.parentId ?? null,
        parentSource: source?.parentId ? (sources[source.parentId]?.source ?? null) : null,
        component: portable.overrides[id].component ?? source?.component ?? null,
        changes: portable.overrides[id],
      };
    });
  const added = portable.added.map((item) => ({
    ...item,
    parentSource: sources[item.parentId]?.source ?? null,
  }));
  const affected = [
    ...new Set([
      ...Object.keys(portable.overrides),
      ...portable.added.map((node) => node.id),
      ...instances.flatMap((item) => (item.parentId ? [item.parentId] : [])),
      ...portable.added.map((node) => node.parentId),
    ]),
  ].sort();
  const mappings = affected.map((id) => {
    const source = sources[id];
    const native =
      source?.source && nativePaths.has(source.source)
        ? `[${plain(source.source)}](https://github.com/Exoridus/exosnap/blob/${document.baseline}/${source.source.split('/').map(encodeURIComponent).join('/')})`
        : 'Unknown native mapping';
    return `| ${plain(id)} | ${plain(source?.name ?? id)} | ${native} |`;
  });
  const criteria = target?.acceptanceCriteria.length
    ? target.acceptanceCriteria
    : [
        'Reproduce the listed text, component properties, token and layout overrides in the mapped native surfaces.',
        'Verify the specified state, appearance and logical window dimensions; preserve working native interactions.',
        'Obtain maintainer visual acceptance before updating Current.',
      ];
  return [
    `# ${plain(document.name)}`,
    '',
    `**Review state:** ${state}.`,
    `**Origin:** ${plain(target?.originName ?? document.name)}.`,
    `**Source baseline:** [${document.baseline}](https://github.com/Exoridus/exosnap/tree/${document.baseline}).`,
    ...(document.originBaseline ? [`**Migrated origin:** ${document.originBaseline}.`] : []),
    '',
    '## Intended change',
    '',
    target?.intent ||
      'Apply the authored differences listed below. No additional interaction changes have been specified.',
    '',
    '## Reproduce',
    '',
    `- Surface: ${document.scene?.surface ?? document.storyId}; state: ${document.scene?.scenario ?? 'original composition'}.`,
    `- Appearance: ${document.globals.theme}; accent: ${document.globals.accent}; locale: ${document.globals.locale}.`,
    `- Logical viewport: ${document.globals.width} × ${document.globals.height} px.`,
    '- Import [design.json](design.json) into Lab to edit. The reviewed Target remains an independent snapshot.',
    '- [screenshot.png](screenshot.png) records the selected Target scene at export time, without workspace controls.',
    '- Place [Design.tsx](Design.tsx) in src/targets/ of [ExoSnap Design](https://github.com/Exoridus/exosnap-design) and render its default export. It uses this project’s React components, tokens, fonts and public assets. Run the existing TypeScript/build checks.',
    '',
    '```json',
    JSON.stringify(
      {
        name: document.name,
        status: target?.status ?? 'proposed',
        baseline: document.baseline,
        ...(document.originBaseline ? { originBaseline: document.originBaseline } : {}),
        storyId: document.storyId,
        composition: document.composition,
        scene: document.scene ?? null,
        globals: portable.globals,
      },
      null,
      2,
    ),
    '```',
    '',
    '## Native mappings',
    '',
    '| Stable identity | Component | Accepted native source |',
    '| --- | --- | --- |',
    ...(mappings.length
      ? mappings
      : ['| — | No instance overrides | Inspect token changes below |']),
    '',
    'Only paths recorded in the native source inventory receive links. Other supplied paths remain unverified; added components need a native implementation in their mapped parent.',
    '',
    '## Exact authored changes',
    '',
    '```json',
    JSON.stringify(
      { overrides: portable.overrides, tokens: portable.tokens, instances, added },
      null,
      2,
    ),
    '```',
    '',
    'Source and parentSource identify QML/C++ lookup points; the containing layout may own a changed property. A null source requires manual mapping. Added-component order and authored CSS/token precedence are preserved.',
    '',
    '## Acceptance criteria',
    '',
    ...criteria.map((criterion) => `- ${plain(criterion)}`),
    '',
    'The browser simulates product behavior. React export is a design reference, not generated QML or a native implementation. A local approval record does not update Current. Advance the accepted native baseline only after native implementation and maintainer acceptance.',
    '',
  ].join('\n');
}
