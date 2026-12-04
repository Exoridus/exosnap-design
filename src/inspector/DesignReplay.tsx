import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { ThemeProvider, type Accent } from '../tokens/theme';
import { DesignContext, type RegisteredElement } from './context';
import { BASELINE, parseDocument } from './format';
import type { DesignDocument, EditableMetadata } from './types';
import { EnvironmentContext } from '../workflows/environment';
import './inspector.css';

/** Rebuild exported designs with the project's real components and live handlers. */
export function DesignReplay({
  document: input,
  children,
}: {
  document: DesignDocument;
  children: ReactNode;
}) {
  const document = useMemo(() => parseDocument(JSON.stringify(input)), [input]);
  if (document.baseline !== BASELINE)
    throw new Error(
      'Migrate this legacy design in Lab before replaying it on the current component baseline.',
    );
  const [registry, setRegistry] = useState(new Map<string, RegisteredElement>());
  const [globals, setGlobals] = useState(document.globals);
  useEffect(() => setGlobals(document.globals), [document.globals]);
  const register = useCallback((metadata: EditableMetadata, element: HTMLElement) => {
    setRegistry((old) => new Map(old).set(metadata.id, { ...metadata, element }));
    return () =>
      setRegistry((old) => {
        if (old.get(metadata.id)?.element !== element) return old;
        const next = new Map(old);
        next.delete(metadata.id);
        return next;
      });
  }, []);
  const context = useMemo(
    () => ({
      document,
      registry,
      register,
      enabled: false,
      selected: null,
      select: () => {},
      change: () => {},
      patch: () => {},
    }),
    [document, registry, register],
  );
  const tokens = Object.fromEntries(
    Object.entries(document.tokens).map(([key, value]) => [
      `--exo-${key.replace(/^--exo-/, '')}`,
      value,
    ]),
  ) as CSSProperties;
  return (
    <ThemeProvider theme={globals.theme} accent={globals.accent as Accent} locale={globals.locale}>
      <EnvironmentContext.Provider
        value={{
          scene: document.scene ? { ...document.scene, revision: 0 } : undefined,
          setGlobals: (value) => setGlobals((old) => ({ ...old, ...value })),
          // A portable design owns its logical canvas. Product interactions may
          // change their state, but native window sizing must not rewrite it.
          setViewport: () => {},
          setReference: () => {},
        }}
      >
        <DesignContext.Provider value={context}>
          <div
            data-testid="design-replay"
            className="design-replay"
            style={{ ...tokens, width: document.globals.width, height: document.globals.height }}
          >
            {children}
          </div>
        </DesignContext.Provider>
      </EnvironmentContext.Provider>
    </ThemeProvider>
  );
}
