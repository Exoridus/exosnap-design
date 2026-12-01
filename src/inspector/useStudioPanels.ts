import { useCallback, useEffect, useState } from 'react';

type Panel = 'layers' | 'inspector';

/** Panel visibility belongs to the workspace, never to an authored document. */
export function useStudioPanels(selected: string | null, enabled: boolean) {
  const [compact, setCompact] = useState(() => window.innerWidth < 1180);
  const [desktop, setDesktop] = useState({ layers: true, inspector: true });
  const [compactPanel, setCompactPanel] = useState<Panel | null>(null);
  useEffect(() => {
    const resize = () => setCompact(window.innerWidth < 1180);
    window.addEventListener('resize', resize);
    return () => window.removeEventListener('resize', resize);
  }, []);
  useEffect(() => {
    if (compact && enabled && selected) setCompactPanel('inspector');
  }, [compact, enabled, selected]);
  const toggle = useCallback(
    (panel: Panel, visible?: boolean) => {
      if (compact) {
        setCompactPanel((current) =>
          (visible ?? current !== panel) ? panel : current === panel ? null : current,
        );
      } else {
        setDesktop((current) => ({ ...current, [panel]: visible ?? !current[panel] }));
      }
    },
    [compact],
  );
  return {
    layers: enabled && (compact ? compactPanel === 'layers' : desktop.layers),
    inspector: enabled && (compact ? compactPanel === 'inspector' : desktop.inspector),
    toggle,
  };
}
