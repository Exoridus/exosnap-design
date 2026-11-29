import { useEffect, useRef, useState } from 'react';
import { Brand, Icon, type BrandState } from '../components';
import { NativePopup } from '../components/NativePopup';
import { useText } from '../locales';
import './shell-tray.css';

export type TrayTransportAction = 'start' | 'pause' | 'resume' | 'stop';
export interface TrayTransportItem {
  text: string;
  icon: string;
  enabled: boolean;
  action: TrayTransportAction;
}
export interface ShellTrayProps {
  active?: boolean;
  iconState?: BrandState;
  tooltip: string;
  blockedReason?: string;
  recordItem: TrayTransportItem;
  pauseResumeItem: TrayTransportItem;
  stopItem: TrayTransportItem;
  unreadCount: number;
  onTransport: (action: TrayTransportAction) => void;
  onShowWindow: () => void;
  onOpenOutputFolder: () => void;
  onNotifications: () => void;
  onQuit: () => void;
}
/** Browser presentation of ShellTray.qml; legality arrives from the owner's existing transport policy. */
export function ShellTray({
  active = true,
  iconState = 'idle',
  tooltip,
  blockedReason,
  recordItem,
  pauseResumeItem,
  stopItem,
  unreadCount,
  onTransport,
  onShowWindow,
  onOpenOutputFolder,
  onNotifications,
  onQuit,
}: ShellTrayProps) {
  const text = useText();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!active) setOpen(false);
  }, [active]);
  const icon = useRef<HTMLButtonElement>(null);
  const latest = useRef({ recordItem, pauseResumeItem, stopItem, onTransport });
  latest.current = { recordItem, pauseResumeItem, stopItem, onTransport };
  const close = () => setOpen(false);
  const trigger = (row: 'recordItem' | 'pauseResumeItem' | 'stopItem') => {
    const item = latest.current[row];
    close();
    if (item.enabled) latest.current.onTransport(item.action);
  };
  if (!active) return null;
  return (
    <div className="exo-shell-tray" data-native-source="app/quick/ExoSnap/Quick/ShellTray.qml">
      <button
        type="button"
        ref={icon}
        className="exo-shell-tray-icon"
        title={tooltip}
        aria-label={tooltip}
        aria-haspopup="menu"
        aria-expanded={open}
        onClick={onShowWindow}
        onContextMenu={(event) => {
          event.preventDefault();
          setOpen(true);
        }}
        onKeyDown={(event) => {
          if (event.key === 'ContextMenu' || (event.shiftKey && event.key === 'F10')) {
            event.preventDefault();
            setOpen(true);
          }
        }}
      >
        <Brand wordmark={false} state={iconState} size={16} />
      </button>
      <NativePopup
        open={open}
        label={text('ExoSnap-Infobereich', 'ExoSnap tray')}
        anchor={icon.current}
        returnFocus={icon.current}
        onClose={close}
      >
        {blockedReason && (
          <>
            <button type="button" role="menuitem" tabIndex={-1} disabled>
              <Icon name="warning" size={16} />
              {blockedReason}
            </button>
            <div role="separator" />
          </>
        )}
        {(
          [
            ['recordItem', recordItem],
            ['pauseResumeItem', pauseResumeItem],
            ['stopItem', stopItem],
          ] as const
        ).map(([key, item]) => (
          <button
            type="button"
            role="menuitem"
            tabIndex={-1}
            key={key}
            disabled={!item.enabled}
            onClick={() => trigger(key)}
          >
            <Icon name={item.icon} size={16} />
            {item.text}
          </button>
        ))}
        <div role="separator" />
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          onClick={() => {
            close();
            onShowWindow();
          }}
        >
          <Icon name="app-window" size={16} />
          {text('Fenster anzeigen', 'Show window')}
        </button>
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          onClick={() => {
            close();
            onOpenOutputFolder();
          }}
        >
          <Icon name="folder" size={16} />
          {text('Ausgabeordner öffnen', 'Open output folder')}
        </button>
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          onClick={() => {
            close();
            onNotifications();
          }}
        >
          <svg
            viewBox="0 0 32 32"
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.9"
            strokeLinecap="round"
            strokeLinejoin="round"
            aria-hidden="true"
          >
            <path d="M9.4 20V14.2Q16 6 22.6 14.2V20Z" />
            <circle cx="16" cy="22.6" r="1.7" fill="currentColor" stroke="none" />
          </svg>
          {text('Benachrichtigungen', 'Notifications')}
          {unreadCount > 0 ? ` (${unreadCount})` : ''}
        </button>
        <div role="separator" />
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          onClick={() => {
            close();
            onQuit();
          }}
        >
          <Icon name="close" size={16} />
          {text('ExoSnap beenden', 'Quit ExoSnap')}
        </button>
      </NativePopup>
    </div>
  );
}
