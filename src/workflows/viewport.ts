import type { DesignGlobals } from '../tokens/theme';

export interface WorkbenchGlobals extends DesignGlobals {
  width: number;
  height: number;
  scale: string;
  edit: boolean;
  compare: 'off' | 'side-by-side' | 'overlay' | 'difference';
}

/** Storybook URL globals are strings. Never let `edit:false` enable authoring. */
export function normalizeWorkbenchGlobals(
  input: Record<string, unknown>,
  minimum: [number, number] = [320, 176],
): Partial<WorkbenchGlobals> {
  const result: Partial<WorkbenchGlobals> = {};
  if (input.theme === 'dark' || input.theme === 'light') result.theme = input.theme;
  if (['aqua', 'sky', 'violet', 'magenta'].includes(String(input.accent)))
    result.accent = input.accent as WorkbenchGlobals['accent'];
  if (input.locale === 'de' || input.locale === 'en') result.locale = input.locale;
  for (const key of ['width', 'height'] as const) {
    const value = Number(input[key]);
    if (Number.isFinite(value) && value > 0)
      result[key] = Math.max(
        key === 'width' ? minimum[0] : minimum[1],
        Math.min(key === 'width' ? 2560 : 1800, Math.round(value)),
      );
  }
  if (['fit', '50', '75', '100', '125'].includes(String(input.scale)))
    result.scale = String(input.scale);
  if (typeof input.edit === 'boolean' || input.edit === 'true' || input.edit === 'false')
    result.edit = input.edit === true || input.edit === 'true';
  if (['off', 'side-by-side', 'overlay', 'difference'].includes(String(input.compare)))
    result.compare = input.compare as WorkbenchGlobals['compare'];
  return result;
}

export function fitScale(
  width: number,
  height: number,
  availableWidth: number,
  availableHeight: number,
) {
  return Math.max(0.1, Math.min(1, availableWidth / width, availableHeight / height));
}
