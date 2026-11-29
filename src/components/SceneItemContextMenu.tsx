import { useEffect, useId, useRef, useState } from 'react';
import { Icon } from './index';
import { NativePopup } from './NativePopup';
import { useText } from '../locales';

export interface SceneItemIdentity {
  sourceId: string;
  itemId: string;
  runtime: string;
  editRevision: string;
}
export interface SceneItemMenuTarget extends SceneItemIdentity {
  editable: boolean;
  canBringToFront: boolean;
  canSendToBack: boolean;
  outputVisible: boolean;
}
export interface SceneItemMenuEntry {
  sourceId: string;
  itemId: string;
  runtime: string;
  action: string;
  label: string;
  value: string;
  valueLabel?: string;
  enabled: boolean;
  choices: { value: string; label: string; selectable?: boolean }[];
}
export type SceneItemCommand = 'front' | 'back' | 'hide' | 'show' | 'remove';
export function sameSceneItemTarget(
  captured: SceneItemIdentity,
  current?: SceneItemIdentity | null,
) {
  return (
    !!current &&
    captured.sourceId === current.sourceId &&
    captured.itemId === current.itemId &&
    captured.runtime === current.runtime &&
    captured.editRevision === current.editRevision
  );
}
export interface SceneItemContextMenuProps {
  open: boolean;
  /** Identity and capabilities captured by the owner when the menu opens. */
  target: SceneItemMenuTarget;
  /** Current identity; null means the item has been removed. */
  currentTarget: SceneItemIdentity | null;
  entries: readonly SceneItemMenuEntry[];
  point?: { x: number; y: number };
  anchor?: HTMLElement | null;
  onCommand: (target: SceneItemIdentity, command: SceneItemCommand) => boolean | void;
  onChoice: (entry: SceneItemMenuEntry, value: string) => boolean | void;
  onClose: () => void;
  onRejected?: () => void;
}
/** Source-owned choices precede host stacking/visibility/removal; every action carries captured identity. */
export function SceneItemContextMenu({
  open,
  target,
  currentTarget,
  entries,
  point,
  anchor,
  onCommand,
  onChoice,
  onClose,
  onRejected,
}: SceneItemContextMenuProps) {
  const text = useText();
  const family = useId();
  const [expanded, setExpanded] = useState<number | null>(null);
  useEffect(() => {
    if (!open) setExpanded(null);
  }, [open]);
  const rowRefs = useRef(new Map<number, HTMLButtonElement>());
  const latest = useRef({ currentTarget, onCommand, onChoice, onRejected });
  latest.current = { currentTarget, onCommand, onChoice, onRejected };
  const close = () => {
    setExpanded(null);
    onClose();
  };
  const stale = !sameSceneItemTarget(target, currentTarget);
  const command = (value: SceneItemCommand) => {
    if (!target.editable || !sameSceneItemTarget(target, latest.current.currentTarget))
      latest.current.onRejected?.();
    else if (
      latest.current.onCommand(
        {
          sourceId: target.sourceId,
          itemId: target.itemId,
          runtime: target.runtime,
          editRevision: target.editRevision,
        },
        value,
      ) === false
    )
      latest.current.onRejected?.();
    close();
  };
  const entry = expanded === null ? undefined : entries[expanded];
  return (
    <>
      <NativePopup
        open={open}
        label={text('Szenenelement', 'Scene item')}
        point={point}
        anchor={anchor}
        returnFocus={anchor}
        family={family}
        onClose={close}
      >
        {entries.map((item, index) => (
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            aria-label={[item.label, item.valueLabel].filter(Boolean).join(' ')}
            aria-haspopup="menu"
            aria-expanded={expanded === index}
            key={`${item.action}:${index}`}
            disabled={!item.enabled || stale}
            ref={(element) => {
              if (element) rowRefs.current.set(index, element);
              else rowRefs.current.delete(index);
            }}
            onClick={() => setExpanded(index)}
            onKeyDown={(event) => {
              if (event.key === 'ArrowRight') {
                event.preventDefault();
                event.stopPropagation();
                setExpanded(index);
              }
            }}
          >
            <span>{item.label}</span>
            <span className="exo-native-menu-value">{item.valueLabel ?? ''}</span>
            <Icon name="arrow-right" size={12} />
          </button>
        ))}
        {!!entries.length && <div role="separator" />}
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          disabled={!target.editable || !target.canBringToFront || stale}
          onClick={() => command('front')}
        >
          {text('In den Vordergrund', 'Bring to front')}
        </button>
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          disabled={!target.editable || !target.canSendToBack || stale}
          onClick={() => command('back')}
        >
          {text('In den Hintergrund', 'Send to back')}
        </button>
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          disabled={!target.editable || stale}
          onClick={() => command(target.outputVisible ? 'hide' : 'show')}
        >
          {target.outputVisible
            ? text('Ausblenden', 'Hide from recording')
            : text('Einblenden', 'Show in recording')}
        </button>
        <div role="separator" />
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          disabled={!target.editable || stale}
          onClick={() => command('remove')}
        >
          {text('Entfernen', 'Remove')}
        </button>
      </NativePopup>
      {entry && (
        <NativePopup
          open={open}
          label={entry.label}
          anchor={rowRefs.current.get(expanded!)}
          placement="side"
          returnFocus={rowRefs.current.get(expanded!)}
          family={family}
          onClose={() => setExpanded(null)}
        >
          {entry.choices.map((choice) => (
            <button
              type="button"
              role="menuitemradio"
              aria-checked={choice.value === entry.value}
              tabIndex={-1}
              key={choice.value}
              disabled={choice.selectable === false || !entry.enabled || stale}
              onKeyDown={(event) => {
                if (event.key === 'ArrowLeft') {
                  event.preventDefault();
                  event.stopPropagation();
                  setExpanded(null);
                  rowRefs.current.get(expanded!)?.focus();
                }
              }}
              onClick={() => {
                const current = latest.current.currentTarget;
                if (
                  !current ||
                  !sameSceneItemTarget(target, current) ||
                  entry.sourceId !== current.sourceId ||
                  entry.itemId !== current.itemId ||
                  entry.runtime !== current.runtime
                )
                  latest.current.onRejected?.();
                else if (latest.current.onChoice({ ...entry }, choice.value) === false)
                  latest.current.onRejected?.();
                close();
              }}
            >
              <span>{choice.label}</span>
              {choice.value === entry.value && <Icon name="check" size={12} />}
            </button>
          ))}
        </NativePopup>
      )}
    </>
  );
}
