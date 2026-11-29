import { createContext, useContext } from 'react';
import type { DesignGlobals } from '../tokens/theme';
export const EnvironmentContext = createContext<{
  setGlobals: (v: Partial<DesignGlobals>) => void;
  setViewport: (w: number, h: number) => void;
  setReference: (surface: string, scenario: string) => void;
}>({ setGlobals: () => {}, setViewport: () => {}, setReference: () => {} });
export const useEnvironment = () => useContext(EnvironmentContext);
