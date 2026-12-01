import { parseDocument } from '../inspector/format';
import { serializeDocument } from '../inspector/serialize';
import type { DesignDocument } from '../inspector/types';

const plain = (value: string) => value.replace(/[\r\n]/g, ' ').replace(/[|]/g, '\\|');

/** Companion to the exact JSON, rendered PNG and repository-native TSX in a Target bundle. */
export function targetHandoff(input: DesignDocument): string {
  const document = parseDocument(JSON.stringify(input));
  const target = document.target;
  const portable = JSON.parse(serializeDocument(document)) as DesignDocument;
  const state =
    target?.status === 'approved'
      ? `Maintainer-approved by ${plain(target.approvedBy!)}`
      : 'Proposed — maintainer acceptance pending';
  const sources = document.sources ?? {};
  const affected = [
    ...new Set([...Object.keys(document.overrides), ...document.added.map((node) => node.id)]),
  ].sort();
  const mappings = affected.map((id) => {
    const source = sources[id];
    const native = source?.source?.startsWith('app/')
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
    `**Current baseline:** [ExoSnap v0.11.0 · ${document.baseline}](https://github.com/Exoridus/exosnap/tree/${document.baseline}).`,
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
    '- Import design.json into Lab to edit. The reviewed Target remains an independent snapshot.',
    '- screenshot.png records the selected Target scene at export time, without workspace controls.',
    '- Place Design.tsx in src/targets/ of this repository and render its default export. It uses this project’s React components, tokens, fonts and public assets. Run the existing TypeScript/build checks.',
    '',
    '## Native mappings',
    '',
    '| Stable identity | Component | Accepted native source |',
    '| --- | --- | --- |',
    ...(mappings.length
      ? mappings
      : ['| — | No instance overrides | Inspect token changes below |']),
    '',
    '## Exact authored changes',
    '',
    '```json',
    JSON.stringify(
      { overrides: portable.overrides, tokens: portable.tokens, added: portable.added },
      null,
      2,
    ),
    '```',
    '',
    '## Acceptance criteria',
    '',
    ...criteria.map((criterion) => `- ${plain(criterion)}`),
    '',
    'The browser simulates product behavior. React export is a design reference, not generated QML or a native implementation. A local approval record does not update Current. Advance the accepted native baseline only after native implementation and maintainer acceptance.',
    '',
  ].join('\n');
}
