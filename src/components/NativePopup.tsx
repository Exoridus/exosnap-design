import {
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { ThemeProvider, useTheme } from '../tokens/theme';
import './native-recorder-controls.css';

/** ExoMenu's bounded, keyboard-operable web popup shared by the native recorder controls. */
export function NativePopup({
  open,
  label,
  anchor,
  point,
  placement = 'below-end',
  returnFocus,
  family: explicitFamily,
  onClose,
  children,
}: {
  open: boolean;
  label: string;
  anchor?: HTMLElement | null;
  point?: { x: number; y: number };
  placement?: 'above-end' | 'below-end' | 'side';
  returnFocus?: HTMLElement | null;
  family?: string;
  onClose: () => void;
  children: ReactNode;
}) {
  const generatedFamily = useId();
  const family = explicitFamily ?? generatedFamily;
  const theme = useTheme();
  // Keep application menus inside the logical application canvas, like ExoMenu's
  // Popup.Item. They then scale with the window and appear in whole-app PNGs.
  const viewport = anchor?.closest<HTMLElement>('[data-testid="desktop-viewport"]');
  const menu = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<CSSProperties>();
  const positioned = position !== undefined;
  const close = (focus = true) => {
    onClose();
    if (focus) returnFocus?.focus();
  };
  useLayoutEffect(() => {
    if (!open) {
      setPosition(undefined);
      return;
    }
    const place = () => {
      const element = menu.current;
      if (!element) return;
      const reference = anchor?.getBoundingClientRect();
      const desktop = viewport?.getBoundingClientRect();
      const scale =
        viewport?.offsetWidth && desktop?.width ? desktop.width / viewport.offsetWidth : 1;
      const originX = desktop?.left ?? 0;
      const originY = desktop?.top ?? 0;
      const bounds = {
        left: Math.max(4, -originX / scale + 4),
        top: Math.max(4, -originY / scale + 4),
        right:
          Math.min(
            viewport?.offsetWidth || window.innerWidth,
            (window.innerWidth - originX) / scale,
          ) - 4,
        bottom:
          Math.min(
            viewport?.offsetHeight || window.innerHeight,
            (window.innerHeight - originY) / scale,
          ) - 4,
      };
      const width = Math.min(element.offsetWidth || 200, Math.max(1, bounds.right - bounds.left));
      const height = Math.min(element.offsetHeight || 120, Math.max(1, bounds.bottom - bounds.top));
      const ref = reference
        ? {
            left: (reference.left - originX) / scale,
            right: (reference.right - originX) / scale,
            top: (reference.top - originY) / scale,
            bottom: (reference.bottom - originY) / scale,
          }
        : undefined;
      let left = point
        ? (point.x - originX) / scale
        : placement === 'side'
          ? (ref?.right ?? bounds.left) + 4
          : (ref?.right ?? bounds.left + width) - width;
      let top = point
        ? (point.y - originY) / scale
        : placement === 'above-end'
          ? (ref?.top ?? bounds.top + height) - height - 4
          : placement === 'side'
            ? (ref?.top ?? bounds.top)
            : (ref?.bottom ?? bounds.top) + 4;
      if (placement === 'side' && left + width > bounds.right && ref) left = ref.left - width - 4;
      left = Math.max(bounds.left, Math.min(left, bounds.right - width));
      top = Math.max(bounds.top, Math.min(top, bounds.bottom - height));
      const next: CSSProperties = {
        position: viewport ? 'absolute' : 'fixed',
        left,
        top,
        minWidth: Math.min(180, width),
        maxWidth: Math.max(1, bounds.right - bounds.left),
        maxHeight: Math.max(1, bounds.bottom - bounds.top),
      };
      setPosition((old) => (JSON.stringify(old) === JSON.stringify(next) ? old : next));
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place);
    if (anchor) observer?.observe(anchor);
    if (menu.current) observer?.observe(menu.current);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      observer?.disconnect();
    };
  }, [open, anchor, viewport, point?.x, point?.y, placement, children]);
  useLayoutEffect(() => {
    if (open && positioned)
      (
        menu.current?.querySelector<HTMLElement>('[role^="menuitem"]:not(:disabled)') ??
        menu.current
      )?.focus();
  }, [open, positioned]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target as HTMLElement | null;
      // Studio chrome is outside the simulated application window. Exporting or
      // inspecting its open menu must not dismiss that application state first.
      if (target && viewport && !viewport.contains(target)) return;
      if (
        !target ||
        anchor?.contains(target) ||
        target.closest('[data-native-menu-family]')?.getAttribute('data-native-menu-family') ===
          family
      )
        return;
      close(false);
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [open, anchor, viewport, family, onClose]);
  if (!open) return null;
  const content = (
    <div
      ref={menu}
      role="menu"
      aria-label={label}
      tabIndex={-1}
      className="exo-native-menu"
      data-native-menu-family={family}
      style={{ ...position, visibility: position ? 'visible' : 'hidden' }}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onContextMenu={(event) => {
        event.preventDefault();
        event.stopPropagation();
      }}
      onKeyDown={(event) => {
        if (event.key === 'Escape' || event.key === 'Tab') {
          if (event.key === 'Escape') event.preventDefault();
          event.stopPropagation();
          close();
          return;
        }
        if (['ArrowDown', 'ArrowUp', 'Home', 'End'].includes(event.key)) {
          event.preventDefault();
          event.stopPropagation();
          const items = Array.from(
            event.currentTarget.querySelectorAll<HTMLElement>('[role^="menuitem"]:not(:disabled)'),
          );
          const index = items.indexOf(document.activeElement as HTMLElement);
          const next =
            event.key === 'Home'
              ? 0
              : event.key === 'End'
                ? items.length - 1
                : (index + (event.key === 'ArrowUp' ? -1 : 1) + items.length) % items.length;
          items[next]?.focus();
        }
        if (event.key === 'Enter' || event.key === ' ') event.stopPropagation();
      }}
    >
      {children}
    </div>
  );
  return createPortal(
    viewport ? (
      <div className="exo-native-menu-portal" style={{ position: 'absolute' }}>
        {content}
      </div>
    ) : (
      <ThemeProvider {...theme} className="exo-native-menu-portal">
        {content}
      </ThemeProvider>
    ),
    viewport ?? document.body,
  );
}
