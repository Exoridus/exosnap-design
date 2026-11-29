import { useLayoutEffect, useState, type RefObject } from 'react';

export interface BrandWidthBudget {
  available: number;
  brand: number;
  navigation: number;
  other: number;
  gaps: number;
}

/** AppShell.qml compares the complete brand/navigation/chrome demand with the band. */
export function requiresCompactBrand(widths: BrandWidthBudget) {
  return widths.brand + widths.navigation + widths.other + widths.gaps > widths.available;
}

const pixels = (value: string) => Number.parseFloat(value) || 0;
function borderWidth(element: HTMLElement) {
  const style = getComputedStyle(element);
  const width = Number.parseFloat(style.width);
  if (!Number.isFinite(width)) return element.offsetWidth;
  return (
    width +
    (style.boxSizing === 'border-box'
      ? 0
      : pixels(style.paddingLeft) +
        pixels(style.paddingRight) +
        pixels(style.borderLeftWidth) +
        pixels(style.borderRightWidth))
  );
}
function margins(element: HTMLElement) {
  const style = getComputedStyle(element);
  return pixels(style.marginLeft) + pixels(style.marginRight);
}

export function useCompactBrand(brandRef: RefObject<HTMLSpanElement | null>, active = true) {
  const [compact, setCompact] = useState(false);
  useLayoutEffect(() => {
    const brand = brandRef.current;
    const frame = brand?.closest<HTMLElement>('.app-brand');
    const header = frame?.closest<HTMLElement>('.app-titlebar');
    const nav = header?.querySelector<HTMLElement>('.exo-tabs');
    if (!active || !brand || !frame || !header || !nav) return;
    const measure = () => {
      const headerStyle = getComputedStyle(header);
      const available =
        header.clientWidth - pixels(headerStyle.paddingLeft) - pixels(headerStyle.paddingRight);
      if (available <= 0) return;
      const frameStyle = getComputedStyle(frame);
      const navStyle = getComputedStyle(nav);
      const buttons = Array.from(nav.querySelectorAll<HTMLButtonElement>('button'));
      const children = Array.from(header.children).filter(
        (item): item is HTMLElement =>
          item instanceof HTMLElement && getComputedStyle(item).display !== 'none',
      );
      // The complete Brand remains laid out inside a clipped viewport. Its intrinsic
      // width and the expanded end space stay invariant when compact mode is active.
      const fullBrand =
        borderWidth(brand) +
        pixels(frameStyle.paddingLeft) +
        pixels(frameStyle.getPropertyValue('--app-brand-end-space')) +
        margins(frame);
      const navigation =
        buttons.reduce((sum, button) => sum + borderWidth(button) + margins(button), 0) +
        pixels(navStyle.columnGap) * Math.max(0, buttons.length - 1) +
        pixels(navStyle.paddingLeft) +
        pixels(navStyle.paddingRight) +
        margins(nav);
      const other = children
        .filter((item) => item !== frame && item !== nav && !item.classList.contains('exo-spacer'))
        .reduce((sum, item) => sum + borderWidth(item) + margins(item), 0);
      const next = requiresCompactBrand({
        available,
        brand: fullBrand,
        navigation,
        other,
        gaps: pixels(headerStyle.columnGap) * Math.max(0, children.length - 1),
      });
      setCompact((previous) => (previous === next ? previous : next));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    observer.observe(brand);
    Array.from(header.children).forEach((item) => observer.observe(item));
    nav.querySelectorAll('button').forEach((button) => observer.observe(button));
    return () => observer.disconnect();
  }, [active, brandRef]);
  return compact;
}
