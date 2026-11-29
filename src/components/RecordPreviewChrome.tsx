import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Icon } from './index';
import { NativePopup } from './NativePopup';
import { useText } from '../locales';
import { tokens, useTheme } from '../tokens/theme';
import './record-preview-chrome.css';

export interface RecordPreviewChromeProps {
  formatText: string;
  sourceText: string;
  sourceGlyph: string;
  sourceEnabled: boolean;
  overlayEnabled?: boolean;
  webcamEnabled?: boolean;
  controllerEnabled?: boolean;
  controllerAvailable?: boolean;
  controllerEditable?: boolean;
  metricsVisible?: boolean;
  dropsText?: string;
  driftText?: string;
  sizeText?: string;
  initialOverlayMenuOpen?: boolean;
  onSourceRequested: () => void;
  onWebcamRequested: () => void;
  onControllerRequested: (anchor: HTMLButtonElement | null) => void;
}

/** RecordPreviewChrome.qml. Callers own source/overlay actions and recorded-session metrics. */
export function RecordPreviewChrome({
  formatText,
  sourceText,
  sourceGlyph,
  sourceEnabled,
  overlayEnabled = true,
  webcamEnabled = false,
  controllerEnabled = false,
  controllerAvailable = false,
  controllerEditable = overlayEnabled,
  metricsVisible = false,
  dropsText = '',
  driftText = '',
  sizeText = '',
  initialOverlayMenuOpen = false,
  onSourceRequested,
  onWebcamRequested,
  onControllerRequested,
}: RecordPreviewChromeProps) {
  const text = useText();
  const { accent } = useTheme();
  const addButton = useRef<HTMLButtonElement>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  useEffect(() => setMenuOpen(initialOverlayMenuOpen), [initialOverlayMenuOpen]);
  const controllerAllowed = controllerAvailable && controllerEditable;
  const overlayAllowed = overlayEnabled || controllerAllowed;
  const fixedDark = {
    '--record-overlay-ink': tokens.fixedDark.overlayInk,
    '--record-overlay-surface': tokens.fixedDark.overlaySurface,
    '--record-overlay-raised': tokens.fixedDark.overlaySurfaceRaised,
    '--record-overlay-line': tokens.fixedDark.overlayLine,
    '--record-overlay-accent': tokens.fixedDark.overlayAccent[accent],
  } as CSSProperties;
  return (
    <div
      className="exo-record-preview-chrome"
      style={fixedDark}
      data-native-source="app/quick/ExoSnap/Quick/RecordPreviewChrome.qml"
    >
      <div className="exo-record-preview-controls">
        <div
          className="exo-record-format"
          aria-label={text(`Aufnahmeformat: ${formatText}`, `Recording format: ${formatText}`)}
          title={formatText}
        >
          {formatText}
        </div>
        <span className="exo-record-preview-spacer" />
        <button
          type="button"
          className="exo-record-preview-source"
          disabled={!sourceEnabled}
          title={sourceText}
          aria-label={sourceText}
          aria-description={
            sourceEnabled
              ? text('Quellenauswahl öffnen', 'Open Source Picker')
              : text('Quelle ist während der Aufnahme gesperrt', 'Source is locked while recording')
          }
          onClick={onSourceRequested}
        >
          <Icon name={sourceGlyph} size={16} />
          <span>{sourceText}</span>
        </button>
        <button
          type="button"
          ref={addButton}
          className="exo-record-preview-add"
          aria-label={text('Overlay hinzufügen', 'Add overlay')}
          title={text('Overlay hinzufügen', 'Add overlay')}
          aria-haspopup="menu"
          aria-expanded={menuOpen}
          disabled={!overlayAllowed}
          onClick={() => setMenuOpen((open) => !open)}
          onKeyDown={(event) => {
            if (['ArrowDown', 'ArrowUp'].includes(event.key)) {
              event.preventDefault();
              setMenuOpen(true);
            }
          }}
        >
          <Icon name="plus" size={18} />
        </button>
      </div>
      <NativePopup
        open={menuOpen}
        label={text('Overlays', 'Overlays')}
        anchor={addButton.current}
        returnFocus={addButton.current}
        onClose={() => setMenuOpen(false)}
      >
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          disabled={!overlayEnabled}
          onClick={() => {
            if (!overlayEnabled) return;
            setMenuOpen(false);
            addButton.current?.focus();
            onWebcamRequested();
          }}
        >
          <Icon name="webcam" size={18} />
          <span>
            {webcamEnabled
              ? text('Webcam-Einstellungen', 'Webcam settings')
              : text('Webcam hinzufügen', 'Add webcam')}
          </span>
        </button>
        <button
          type="button"
          role="menuitem"
          tabIndex={-1}
          disabled={!controllerAllowed}
          onClick={() => {
            if (!controllerAllowed) return;
            setMenuOpen(false);
            addButton.current?.focus();
            onControllerRequested(addButton.current);
          }}
        >
          <Icon name="gamepad" size={18} />
          <span>
            {controllerEnabled
              ? text('Controller-Einstellungen', 'Controller settings')
              : text('Controller hinzufügen', 'Add controller')}
          </span>
        </button>
      </NativePopup>
      {metricsVisible && (
        <div
          className="exo-record-live-statistics"
          role="status"
          aria-label={text('Live-Aufnahmestatistik', 'Live recording statistics')}
        >
          <span>{dropsText} Drops</span>
          <span>A/V {driftText}</span>
          <span>{sizeText}</span>
        </div>
      )}
    </div>
  );
}
