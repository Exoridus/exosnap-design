import { useContext } from 'react';
import { DesignContext } from '../inspector/context';
import { DEVELOPMENT_REFERENCE } from './developmentReference';

/** Current supplies a baseline document; only explicit Target/Lab metadata opts in. */
export function useDevelopmentTarget(): boolean {
  const design = useContext(DesignContext);
  return (
    design?.document.development?.version === DEVELOPMENT_REFERENCE.version &&
    design.document.development.sourceCommit === DEVELOPMENT_REFERENCE.sourceCommit
  );
}
