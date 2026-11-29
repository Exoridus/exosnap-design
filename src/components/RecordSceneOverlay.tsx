import { useRef, type CSSProperties, type PointerEvent, type ReactNode } from 'react';
import { Icon } from './index';
import { useText } from '../locales';
import './record-scene-overlay.css';

export interface SceneRect {
  x: number;
  y: number;
  width: number;
  height: number;
}
export type SceneCorner = 0 | 1 | 2 | 3;
const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value));

/** RecordWebcamOverlay.qml measures against the fixed source stage, never the moving frame. */
export function moveSceneRect(
  rect: SceneRect,
  dx: number,
  dy: number,
  corner?: SceneCorner,
): SceneRect {
  if (corner === undefined)
    return {
      ...rect,
      x: clamp(rect.x + dx, 0, 1 - rect.width),
      y: clamp(rect.y + dy, 0, 1 - rect.height),
    };
  const sx = corner === 1 || corner === 2 ? 1 : -1,
    sy = corner >= 2 ? 1 : -1;
  const roomX = sx > 0 ? 1 - rect.x - rect.width : rect.x;
  const roomY = sy > 0 ? 1 - rect.y - rect.height : rect.y;
  const delta = Math.max(
    0.05 - Math.min(rect.width, rect.height),
    Math.min(roomX, roomY, Math.max(sx * dx, sy * dy)),
  );
  return {
    x: sx > 0 ? rect.x : rect.x - delta,
    y: sy > 0 ? rect.y : rect.y - delta,
    width: rect.width + delta,
    height: rect.height + delta,
  };
}

export interface RecordSceneOverlayProps {
  label: string;
  rect: SceneRect;
  editable: boolean;
  selected: boolean;
  outputVisible?: boolean;
  error?: boolean;
  children: ReactNode;
  style?: CSSProperties;
  onSelect: () => void;
  onRectChange: (rect: SceneRect) => void;
  onRemove: () => void;
  onContextMenu: (point: { x: number; y: number }, anchor: HTMLElement) => void;
}

/** Shared native placement chrome for webcam and controller scene items. */
export function RecordSceneOverlay({
  label,
  rect,
  editable,
  selected,
  outputVisible = true,
  error = false,
  children,
  style,
  onSelect,
  onRectChange,
  onRemove,
  onContextMenu,
}: RecordSceneOverlayProps) {
  const text = useText();
  const root = useRef<HTMLDivElement>(null);
  const gesture = useRef<{
    pointerId: number;
    x: number;
    y: number;
    stageWidth: number;
    stageHeight: number;
    rect: SceneRect;
    corner?: SceneCorner;
  } | null>(null);
  const begin = (event: PointerEvent<HTMLElement>, corner?: SceneCorner) => {
    if (!editable || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    root.current?.focus();
    onSelect();
    const stage = root.current?.parentElement?.getBoundingClientRect();
    if (!stage?.width || !stage.height) return;
    gesture.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      stageWidth: stage.width,
      stageHeight: stage.height,
      rect,
      corner,
    };
    event.currentTarget.setPointerCapture(event.pointerId);
  };
  const move = (event: PointerEvent<HTMLElement>) => {
    const current = gesture.current;
    if (!editable || !current || current.pointerId !== event.pointerId) return;
    onRectChange(
      moveSceneRect(
        current.rect,
        (event.clientX - current.x) / current.stageWidth,
        (event.clientY - current.y) / current.stageHeight,
        current.corner,
      ),
    );
  };
  const end = (event: PointerEvent<HTMLElement>) => {
    if (gesture.current?.pointerId !== event.pointerId) return;
    gesture.current = null;
    if (event.currentTarget.hasPointerCapture(event.pointerId))
      event.currentTarget.releasePointerCapture(event.pointerId);
  };
  return (
    <div
      ref={root}
      className="record-scene-overlay"
      data-native-source="app/quick/ExoSnap/Quick/RecordWebcamOverlay.qml"
      data-selected={selected || undefined}
      data-editable={editable || undefined}
      data-error={error || undefined}
      role="group"
      aria-label={label}
      aria-description={text(
        'Ziehen zum Verschieben. Pfeiltasten verschieben, Umschalt und Pfeiltasten ändern die Größe. Rechtsklick öffnet Optionen.',
        'Drag to move. Arrow keys move, Shift and arrow keys resize. Right-click opens options.',
      )}
      tabIndex={editable ? 0 : -1}
      style={{
        ...style,
        left: `${rect.x * 100}%`,
        top: `${rect.y * 100}%`,
        width: `${rect.width * 100}%`,
        height: `${rect.height * 100}%`,
      }}
      onFocus={() => {
        if (editable) onSelect();
      }}
      onPointerDown={(event) => begin(event)}
      onPointerMove={move}
      onPointerUp={end}
      onPointerCancel={end}
      onLostPointerCapture={() => {
        gesture.current = null;
      }}
      onContextMenu={(event) => {
        event.preventDefault();
        if (!editable) return;
        onSelect();
        onContextMenu({ x: event.clientX, y: event.clientY }, event.currentTarget);
      }}
      onKeyDown={(event) => {
        if (!editable) return;
        if (event.key === 'Delete' && selected) {
          event.preventDefault();
          onRemove();
          return;
        }
        if (event.key === 'ContextMenu' || (event.key === 'F10' && event.shiftKey)) {
          event.preventDefault();
          const bounds = event.currentTarget.getBoundingClientRect();
          onContextMenu(
            { x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 },
            event.currentTarget,
          );
          return;
        }
        if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(event.key)) return;
        event.preventDefault();
        event.stopPropagation();
        const step = event.ctrlKey ? 0.01 : 0.02;
        const dx = event.key === 'ArrowLeft' ? -step : event.key === 'ArrowRight' ? step : 0;
        const dy = event.key === 'ArrowUp' ? -step : event.key === 'ArrowDown' ? step : 0;
        onRectChange(
          event.shiftKey
            ? {
                ...rect,
                width: clamp(rect.width + dx, 0.05, 1 - rect.x),
                height: clamp(rect.height + dy, 0.05, 1 - rect.y),
              }
            : moveSceneRect(rect, dx, dy),
        );
      }}
    >
      <div className="record-scene-content">{children}</div>
      {selected &&
        editable &&
        ([0, 1, 2, 3] as const).map((corner) => (
          <span
            key={corner}
            data-corner={corner}
            className="record-scene-grip"
            aria-hidden="true"
            onPointerDown={(event) => begin(event, corner)}
          />
        ))}
      {!outputVisible && editable && (
        <span
          className="record-scene-hidden"
          title={text('Nicht in der Aufnahme', 'Hidden from recording')}
        >
          <Icon name="eye-closed" size={16} />
        </span>
      )}
    </div>
  );
}
