import supportData from '../../references/scenario-support.json';

export interface ScenarioIdentity {
  area: string;
  scenario: string;
}
export interface LocalPreset {
  id: string;
  label: string;
  surface: string;
  scenario: string;
  storyId: string;
  implementationFile: string;
  behavior: string;
  visualQualification: string;
}
export interface ScenarioSupport extends ScenarioIdentity {
  key: string;
  support: 'local-preset' | 'reference-only';
  presetId: string | null;
  baselinePresetId: string | null;
  explanation: string;
  visualQualification: string;
}
export const scenarioSupportCounts = supportData.counts;
export const localPresets = supportData.presets as LocalPreset[];
export const scenarioFamilies = supportData.families as ScenarioSupport[];
const presetById = new Map(localPresets.map((preset) => [preset.id, preset]));
const familyByKey = new Map(scenarioFamilies.map((family) => [family.key, family]));

/** Exact family lookup only. Unknown states never inherit live status from a substring. */
export function getScenarioSupport(item: ScenarioIdentity): ScenarioSupport {
  const key = `${item.area}/${item.scenario}`;
  const known = familyByKey.get(key);
  if (known) return known;
  return {
    key,
    ...item,
    support: 'reference-only',
    presetId: null,
    baselinePresetId:
      (supportData.defaultPresetByArea as Record<string, string>)[item.area] ?? null,
    explanation:
      'This state is not in the audited support ledger. Only a known area baseline may be opened; the requested state is not simulated.',
    visualQualification: 'not-qualified',
  };
}

/** A reference-only row can expose an explicitly labelled baseline, never its raw scenario. */
export function getScenarioTarget(item: ScenarioIdentity): LocalPreset | null {
  const support = getScenarioSupport(item);
  const id = support.support === 'local-preset' ? support.presetId : support.baselinePresetId;
  return id ? (presetById.get(id) ?? null) : null;
}

export function scenarioStoryUrl(item: ScenarioIdentity): string | null {
  const target = getScenarioTarget(item);
  if (!target) return null;
  return `./?path=/story/${target.storyId}&args=${encodeURIComponent(`surface:${target.surface};scenario:${target.scenario}`)}`;
}
