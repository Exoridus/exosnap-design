import { BASELINE, parseDocument } from './format';
import type { DesignDocument } from './types';
import { canRestoreDocument, compositionKind, withComposition } from './composition';
import { serializeDocument } from './serialize';

export function tsxSuggestions(input: DesignDocument): string {
  const document = withComposition(parseDocument(JSON.stringify(input)));
  if (document.baseline !== BASELINE)
    throw new Error('Migrate the legacy baseline in Lab before exporting TSX.');
  const workshop = compositionKind(document) === 'workshop';
  const product = compositionKind(document) === 'product';
  if (product && !canRestoreDocument(document, document.storyId))
    throw new Error(
      'Unsupported product scene. Choose a registered ExoSnap surface before exporting TSX.',
    );
  const knownComposition = workshop || product;
  const compositionImport = workshop
    ? "import { CompositionWorkshop } from '../experiments/CompositionWorkshop';"
    : product
      ? "import { ScenarioComposition } from '../workflows/ScenarioComposition';"
      : "import type { ReactNode } from 'react';";
  const composition = workshop
    ? '<CompositionWorkshop />'
    : product
      ? '<ScenarioComposition scene={design.scene!} />'
      : '{children}';
  return `/**
 * ${document.name.replace(/\*\//g, '').replace(/[\r\n]/g, ' ')}
 * Place this file in src/targets/ and import its default component into a story or route.
 * Uses shared ExoSnap components, the deterministic scenario, and validated design overrides.
 * Dependencies: this repository's React runtime, shared components, CSS, fonts and public assets.
 * Keep the repository's asset base URL and build setup when rendering this module.
 * Native baseline: ${document.baseline}
 ${document.development ? `* Development reference: ExoSnap v${document.development.version} @ ${document.development.sourceCommit}\n * Current remains the accepted baseline; this module replays an explicit development Target.` : '* Released component reference.'}
 * Application interaction after the scenario starts is session state; it is not serialized.
 * Native recording, devices and media processing remain deterministic browser simulations.
 ${knownComposition ? '*' : '* This custom story needs its original composition passed as children.'}
 */
import { DesignReplay } from '../inspector/DesignReplay';
import type { DesignDocument } from '../inspector/types';
${compositionImport}
import '../foundations/global.css';

export const design: DesignDocument = ${serializeDocument(document)};

export default function SavedDesign(${knownComposition ? '' : '{ children }: { children: ReactNode }'}) {
  return (
    <DesignReplay document={design}>
      ${composition}
    </DesignReplay>
  );
}
`;
}
