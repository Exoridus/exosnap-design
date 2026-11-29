import { createContext, useContext, type CSSProperties, type ReactNode } from 'react';
import tokens from './native-tokens.json';

export type Theme = 'dark' | 'light';
export type Accent = 'aqua' | 'sky' | 'violet' | 'magenta';
export type Locale = 'de' | 'en';
export interface DesignGlobals {
  theme: Theme;
  accent: Accent;
  locale: Locale;
}
export const defaultGlobals: DesignGlobals = { theme: 'dark', accent: 'aqua', locale: 'de' };
const ThemeContext = createContext<DesignGlobals>(defaultGlobals);
export function useTheme() {
  return useContext(ThemeContext);
}
export function themeProperties(theme: Theme, accent: Accent): CSSProperties {
  const palette = { ...tokens.appearance[theme], ...tokens.derivedAppearance[theme] };
  const colors: Record<string, string> = {};
  for (const [name, value] of Object.entries(palette))
    colors[`--exo-${name.replace(/[A-Z]/g, (c) => `-${c.toLowerCase()}`)}`] = value as string;
  colors['--exo-accent'] = tokens.accents[accent][theme];
  colors['--exo-accent-ink'] = tokens.accents[accent][theme === 'dark' ? 'darkInk' : 'lightInk'];
  return colors as CSSProperties;
}
export function ThemeProvider({
  children,
  theme = 'dark',
  accent = 'aqua',
  locale = 'de',
  style,
  className = '',
}: Partial<DesignGlobals> & { children: ReactNode; style?: CSSProperties; className?: string }) {
  return (
    <ThemeContext.Provider value={{ theme, accent, locale }}>
      <div
        className={`exo-theme ${className}`}
        data-theme={theme}
        data-accent={accent}
        lang={locale}
        style={{ ...themeProperties(theme, accent), ...style }}
      >
        {children}
      </div>
    </ThemeContext.Provider>
  );
}
export { tokens };
