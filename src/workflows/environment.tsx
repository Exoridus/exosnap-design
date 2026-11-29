import { createContext, useContext } from 'react';
import type { DesignGlobals } from '../tokens/theme';
import type { DesignScene } from '../inspector/types';
export const EnvironmentContext = createContext<{
  scene?: DesignScene & { revision: number };
  setGlobals: (v: Partial<DesignGlobals>) => void;
  setViewport: (w: number, h: number) => void;
  setReference: (surface: string, scenario: string) => void;
}>({ setGlobals: () => {}, setViewport: () => {}, setReference: () => {} });
export const useEnvironment = () => useContext(EnvironmentContext);
