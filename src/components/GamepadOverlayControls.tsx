import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import { Button, Slider, Switch } from './index';
import { Editable } from '../inspector/Editable';
import { useText } from '../locales';
import { ThemeProvider, useTheme } from '../tokens/theme';
import {
  gamepadDeviceValue,
  gamepadLayoutChoices,
  gamepadStatus,
  gamepadTarget,
  gamepadViewChoices,
  type GamepadChoice,
  type GamepadOverlayRequest,
  type GamepadOverlayState,
  type GamepadSelectAction,
} from '../mocks/gamepadOverlay';
import './gamepad-overlay-controls.css';

const nativeSource = 'app/quick/ExoSnap/Quick/GamepadOverlayControls.qml';
export interface GamepadOverlaySettingsPanelProps {
  state: GamepadOverlayState;
  onRequest: (request: GamepadOverlayRequest) => void;
  idPrefix?: string;
}

/** The current native options form, with adapter-owned choices and opaque edit identity. */
export function GamepadOverlaySettingsPanel({
  state,
  onRequest,
  idPrefix = 'gamepad.controls',
}: GamepadOverlaySettingsPanelProps) {
  const text = useText();
  const target = gamepadTarget(state);
  const labels = {
    'select-device': text('Eingabegerät', 'Input device'),
    'select-view': text('Ansicht', 'View'),
    'select-layout': text('Layout', 'Layout'),
  };
  const rows: { action: GamepadSelectAction; value: string; choices: readonly GamepadChoice[] }[] =
    [
      { action: 'select-device', value: gamepadDeviceValue(state), choices: state.devices },
      { action: 'select-view', value: state.settings.view, choices: gamepadViewChoices(state) },
      { action: 'select-layout', value: state.settings.layout, choices: gamepadLayoutChoices },
    ];
  const status = gamepadStatus(state);
  const localizedStatus: Record<string, string> = {
    'Controller connected': text('Controller verbunden', 'Controller connected'),
    'Controller connected (session-only identity)': text(
      'Controller verbunden (Identität nur für diese Sitzung)',
      'Controller connected (session-only identity)',
    ),
    'Controller disconnected': text('Controller getrennt', 'Controller disconnected'),
    'Waiting for controller (automatic)': text(
      'Warten auf Controller (automatisch)',
      'Waiting for controller (automatic)',
    ),
    'Preparing controller input': text(
      'Controller-Eingabe wird vorbereitet',
      'Preparing controller input',
    ),
    '3D view requires a connected controller with a 3D model': text(
      'Die 3D-Ansicht benötigt einen verbundenen Controller mit einem 3D-Modell',
      '3D view requires a connected controller with a 3D model',
    ),
    '3D view unavailable. Retry or select 2D.': text(
      '3D-Ansicht nicht verfügbar. Erneut versuchen oder 2D wählen.',
      '3D view unavailable. Retry or select 2D.',
    ),
    'Preparing 3D view': text('3D-Ansicht wird vorbereitet', 'Preparing 3D view'),
    'Waiting for a compatible 3D output.': text(
      'Warten auf eine kompatible 3D-Ausgabe.',
      'Waiting for a compatible 3D output.',
    ),
  };
  const choiceLabel = (choice: GamepadChoice) =>
    choice.label === 'Automatic'
      ? text('Automatisch', 'Automatic')
      : choice.label === 'Automatic layout'
        ? text('Automatisches Layout', 'Automatic layout')
        : choice.label === 'Selected controller (disconnected)'
          ? text('Ausgewählter Controller (getrennt)', 'Selected controller (disconnected)')
          : choice.label;
  return (
    <Editable
      id={idPrefix}
      name="GamepadOverlayControls"
      source={nativeSource}
      container
      layout="flex"
      className="exo-gamepad-settings"
    >
      <Editable
        id={`${idPrefix}.enabled`}
        name="Gamepad overlay"
        source={nativeSource}
        className="exo-gamepad-settings-heading"
      >
        <Switch
          label={text('Gamepad-Overlay', 'Gamepad overlay')}
          checked={state.enabled}
          disabled={!state.editable}
          onChange={(value) => onRequest({ type: 'enabled', target, value })}
        />
      </Editable>
      <div className="exo-gamepad-settings-fields">
        {rows.map((row) => (
          <Editable
            key={row.action}
            id={`${idPrefix}.${row.action.slice(7)}`}
            name={labels[row.action]}
            source="app/quick/ExoSnap/Quick/VisualSettingsForm.qml"
          >
            <label className="exo-field exo-select">
              <span>{labels[row.action]}</span>
              <span className="exo-select-wrap">
                <select
                  aria-label={labels[row.action]}
                  value={row.value}
                  disabled={!state.editable}
                  onChange={(event) => {
                    const choice = row.choices.find(
                      (item) => item.value === event.currentTarget.value,
                    );
                    if (choice && choice.selectable !== false)
                      onRequest({
                        type: 'select',
                        target,
                        action: row.action,
                        value: choice.value,
                      });
                  }}
                >
                  {row.choices.map((choice) => (
                    <option
                      key={choice.value}
                      value={choice.value}
                      disabled={choice.selectable === false}
                      title={choice.reason}
                    >
                      {choiceLabel(choice)}
                    </option>
                  ))}
                </select>
                <span className="exo-chevron" aria-hidden="true" />
              </span>
            </label>
          </Editable>
        ))}
        <Editable
          id={`${idPrefix}.retry`}
          name="Retry"
          source="app/extensions/BuiltinVisualSettings.cpp"
        >
          <Button
            disabled={!state.editable || state.runtime === '0' || !state.itemId}
            onClick={() => onRequest({ type: 'retry', target })}
          >
            {text('Erneut versuchen', 'Retry')}
          </Button>
        </Editable>
      </div>
      <Editable
        id={`${idPrefix}.opacity`}
        name="Gamepad opacity"
        source={nativeSource}
        className="exo-gamepad-opacity"
      >
        <span>{text('Deckkraft', 'Opacity')}</span>
        <Slider
          label={text('Gamepad-Deckkraft', 'Gamepad opacity')}
          value={state.opacity}
          min={0}
          max={1}
          step={0.01}
          disabled={!state.editable}
          onChange={(value) => onRequest({ type: 'opacity', target, value })}
        />
      </Editable>
      <Editable
        id={`${idPrefix}.status`}
        name="Gamepad status"
        source="app/quick/ExoSnap/Quick/GamepadOverlay.cpp"
        className="exo-gamepad-status"
      >
        <p role="status" aria-label={text('Gamepad-Status', 'Gamepad status')}>
          {localizedStatus[status] ??
            (state.input === 'unavailable'
              ? text(`Controller-Eingabe nicht verfügbar: ${state.inputError}`, status)
              : status)}
        </p>
        <small>{text('Synthetische Controllerdaten', 'Synthetic controller fixture')}</small>
      </Editable>
    </Editable>
  );
}

export interface GamepadOverlayControlsProps extends GamepadOverlaySettingsPanelProps {
  /** RecordPage uses its existing preview action with showButton=false. */
  showButton?: boolean;
  open?: boolean;
  defaultOpen?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** The invoking preview control, also used for focus return. */
  anchor?: HTMLElement | null;
  className?: string;
}

export function GamepadOverlayControls({
  showButton = true,
  open: controlledOpen,
  defaultOpen = false,
  onOpenChange,
  anchor: externalAnchor,
  className = '',
  ...panel
}: GamepadOverlayControlsProps) {
  const text = useText();
  const theme = useTheme();
  const popupId = useId();
  const [localOpen, setLocalOpen] = useState(defaultOpen);
  const [host, setHost] = useState<HTMLDivElement | null>(null);
  const open = controlledOpen ?? localOpen;
  const anchor = externalAnchor ?? host;
  const viewport = anchor?.closest<HTMLElement>('[data-testid="desktop-viewport"]');
  const popup = useRef<HTMLDivElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const [position, setPosition] = useState<CSSProperties>();
  const positioned = position !== undefined;
  const setOpen = (value: boolean) => {
    if (controlledOpen === undefined) setLocalOpen(value);
    onOpenChange?.(value);
  };
  const latest = useRef({ setOpen });
  latest.current = { setOpen };
  useLayoutEffect(() => {
    if (!open) {
      setPosition(undefined);
      return;
    }
    const place = () => {
      const element = popup.current;
      if (!element) return;
      const desktop = viewport?.getBoundingClientRect();
      const scale =
        viewport?.offsetWidth && desktop?.width ? desktop.width / viewport.offsetWidth : 1;
      const originX = desktop?.left ?? 0;
      const originY = desktop?.top ?? 0;
      const reference = anchor?.getBoundingClientRect();
      const leftBound = Math.max(4, -originX / scale + 4);
      const topBound = Math.max(4, -originY / scale + 4);
      const rightBound =
        Math.min(
          viewport?.offsetWidth || window.innerWidth,
          (window.innerWidth - originX) / scale,
        ) - 4;
      const bottomBound =
        Math.min(
          viewport?.offsetHeight || window.innerHeight,
          (window.innerHeight - originY) / scale,
        ) - 4;
      const width = Math.min(340, Math.max(1, rightBound - leftBound));
      const height = Math.min(element.offsetHeight || 360, Math.max(1, bottomBound - topBound));
      const left = (reference ? (reference.right - originX) / scale : leftBound + width) - width;
      const top =
        (reference ? (reference.top - originY) / scale : topBound + height + 8) - height - 8;
      const next: CSSProperties = {
        position: viewport ? 'absolute' : 'fixed',
        left: Math.max(leftBound, Math.min(left, rightBound - width)),
        top: Math.max(topBound, Math.min(top, bottomBound - height)),
        width,
        maxHeight: Math.max(1, bottomBound - topBound),
      };
      setPosition((previous) =>
        JSON.stringify(previous) === JSON.stringify(next) ? previous : next,
      );
    };
    place();
    window.addEventListener('resize', place);
    window.addEventListener('scroll', place, true);
    const observer = typeof ResizeObserver === 'undefined' ? undefined : new ResizeObserver(place);
    if (anchor) observer?.observe(anchor);
    if (popup.current) observer?.observe(popup.current);
    return () => {
      window.removeEventListener('resize', place);
      window.removeEventListener('scroll', place, true);
      observer?.disconnect();
    };
  }, [open, anchor, viewport]);
  useLayoutEffect(() => {
    if (!open || !positioned) return;
    returnFocus.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    (
      popup.current?.querySelector<HTMLElement>('button:not(:disabled), select:not(:disabled)') ??
      popup.current
    )?.focus();
  }, [open, positioned]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => {
      const target = event.target;
      if (!(target instanceof Node) || popup.current?.contains(target) || anchor?.contains(target))
        return;
      latest.current.setOpen(false);
    };
    document.addEventListener('pointerdown', outside, true);
    return () => document.removeEventListener('pointerdown', outside, true);
  }, [open, anchor]);
  const content = (
    <div
      ref={popup}
      id={popupId}
      className="exo-gamepad-options-popup"
      role="dialog"
      aria-label={text('Gamepad-Overlay', 'Gamepad overlay')}
      tabIndex={-1}
      style={{ ...position, visibility: positioned ? 'visible' : 'hidden' }}
      onPointerDown={(event) => event.stopPropagation()}
      onClick={(event) => event.stopPropagation()}
      onKeyDown={(event) => {
        // Form controls own arrows and Tab. The native popup closes on Escape
        // or outside press, unlike a scene menu that uses arrow-key navigation.
        event.stopPropagation();
        if (event.key === 'Escape') {
          event.preventDefault();
          setOpen(false);
          (
            externalAnchor ??
            host?.querySelector<HTMLButtonElement>('button') ??
            returnFocus.current
          )?.focus();
        }
      }}
    >
      <GamepadOverlaySettingsPanel {...panel} />
    </div>
  );
  return (
    <div
      ref={setHost}
      className={`exo-gamepad-controls ${className}`}
      style={showButton ? undefined : { display: 'contents' }}
    >
      {showButton && (
        <Button
          selected={panel.state.enabled}
          aria-haspopup="dialog"
          aria-expanded={open}
          aria-controls={open ? popupId : undefined}
          onClick={() => setOpen(true)}
        >
          {text('Gamepad', 'Gamepad')}
        </Button>
      )}
      {open &&
        createPortal(
          viewport ? (
            content
          ) : (
            <ThemeProvider {...theme} className="exo-gamepad-popup-portal">
              {content}
            </ThemeProvider>
          ),
          viewport ?? document.body,
        )}
    </div>
  );
}
