import type { DesignComposition, DesignDocument, DesignScene } from './types';
import { isSupportedProductScene, productSurfaces } from '../workflows/ScenarioComposition';

export const WORKSHOP_STORY = 'design-lab-compositions--workshop';
export const WORKSHOP_SCENE: DesignScene = { surface: 'workshop', scenario: 'default' };
type Identity = Pick<DesignDocument, 'storyId' | 'composition' | 'scene' | 'development'>;

/** Missing discriminators retain the original v1 Workshop and product behavior. */
export function compositionKind(document: Identity): DesignComposition {
  if (document.composition) return document.composition;
  if (document.storyId === WORKSHOP_STORY) return 'workshop';
  return productSurfaces.some((item) => item.id === document.scene?.surface) ? 'product' : 'custom';
}

export function compositionScene(document: Identity): DesignScene | undefined {
  return compositionKind(document) === 'workshop' ? WORKSHOP_SCENE : document.scene;
}

export function canRestoreDocument(document: Identity, storyId: string): boolean {
  const kind = compositionKind(document);
  if (kind === 'product' && !isSupportedProductScene(document.scene, document.development))
    return false;
  return (
    document.storyId === storyId || (storyId === 'windows-application--live' && kind !== 'custom')
  );
}

export function withComposition(
  document: DesignDocument,
  scene = document.scene,
  composition = document.composition,
): DesignDocument {
  const identity = { storyId: document.storyId, composition, scene };
  const resolvedScene = compositionScene(identity);
  return {
    ...document,
    composition: compositionKind(identity),
    ...(resolvedScene ? { scene: resolvedScene } : {}),
  };
}

/** The destination, not the currently displayed story, owns its viewport floor. */
export function compositionMinimum(
  composition: DesignComposition,
  scene: DesignScene,
  customWindow = false,
): [number, number] {
  if (composition === 'product')
    return productSurfaces.find((item) => item.id === scene.surface)?.group === 'Application'
      ? [860, 700]
      : [240, 120];
  return customWindow ? [240, 120] : [860, 700];
}
