import type { DesignComposition, DesignScene } from '../inspector/types';
import { localPresets } from '../reference/scenarioSupport';
import { useDevelopmentTarget } from '../targets/development';
import { developmentScenarios } from '../targets/developmentReference';
import { productSurfaces } from './ScenarioComposition';
import type { WorkbenchGlobals } from './viewport';

/** The same navigation serves Current and explicit development documents. */
export function ProductNavigation({
  composition,
  scene,
  onChange,
}: {
  composition: DesignComposition;
  scene: DesignScene;
  onChange: (scene: DesignScene, globals?: Partial<WorkbenchGlobals>, authored?: boolean) => void;
}) {
  const development = useDevelopmentTarget();
  const presets = [...(development ? developmentScenarios : []), ...localPresets].filter(
    (item) => item.surface === scene.surface,
  );
  const unique = presets.filter(
    (item, index, all) => all.findIndex((other) => other.scenario === item.scenario) === index,
  );
  return (
    <div className="workbench-config" role="group" aria-label="Product reference">
      <select
        aria-label="Product surface"
        value={scene.surface}
        onChange={(event) => {
          const definition = productSurfaces.find((item) => item.id === event.target.value);
          if (!definition) return;
          const target = developmentScenarios.find((item) => item.surface === definition.id);
          const viewport = development && target ? target.viewport : definition.viewport;
          onChange(
            {
              surface: definition.id,
              scenario: development && target ? target.scenario : definition.scenario,
            },
            { width: viewport[0], height: viewport[1], scale: 'fit' },
            development,
          );
        }}
      >
        {composition === 'workshop' && <option value="workshop">Composition workshop</option>}
        {['Application', 'Installer', 'Overlays'].map((group) => (
          <optgroup key={group} label={group}>
            {productSurfaces
              .filter((item) => item.group === group)
              .map((item) => (
                <option key={item.id} value={item.id}>
                  {item.label}
                </option>
              ))}
          </optgroup>
        ))}
      </select>
      <select
        aria-label="Product scenario"
        value={scene.scenario}
        onChange={(event) => {
          const target = developmentScenarios.find(
            (item) => item.surface === scene.surface && item.scenario === event.target.value,
          );
          onChange(
            { surface: scene.surface, scenario: event.target.value },
            development && target
              ? { width: target.viewport[0], height: target.viewport[1] }
              : undefined,
            development,
          );
        }}
      >
        {!unique.some((item) => item.scenario === scene.scenario) && (
          <option value={scene.scenario}>{scene.scenario}</option>
        )}
        {unique.map((item) => (
          <option key={item.scenario} value={item.scenario}>
            {item.scenario.startsWith('v012-') ? `v0.12 · ${item.label}` : item.label}
          </option>
        ))}
      </select>
    </div>
  );
}
