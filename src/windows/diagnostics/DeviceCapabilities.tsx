import { useState, type ReactNode } from 'react';
import { Button, Icon } from '../../components';
import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';

const SOURCE = 'app/quick/ExoSnap/Quick/';
export interface DeviceFixture {
  id: string;
  title: string;
  kind: string;
  backend: string;
  active: boolean;
  probed: boolean;
  codecs: Record<'H.264' | 'HEVC' | 'AV1', boolean>;
}
const adapters: DeviceFixture[] = [
  {
    id: 'nvidia',
    title: 'NVIDIA GeForce RTX 5070 Ti',
    kind: 'DISCRETE',
    backend: 'NVENC · 16.0 GB VRAM',
    active: true,
    probed: true,
    codecs: { 'H.264': true, HEVC: true, AV1: true },
  },
  {
    id: 'intel',
    title: 'Intel UHD Graphics 770',
    kind: 'INTEGRATED',
    backend: 'No wired backend',
    active: false,
    probed: false,
    codecs: { 'H.264': false, HEVC: false, AV1: false },
  },
];

export function DeviceCodecChip({ label, available }: { label: string; available: boolean }) {
  const text = useText();
  return (
    <span
      className="diag-device-codec"
      data-available={available}
      aria-label={`${label} ${available ? text('unterstützt', 'supported') : text('nicht unterstützt', 'not supported')}`}
    >
      <Icon name={available ? 'check' : 'close'} size={11} />
      {label}
    </span>
  );
}

export function DeviceAdapterCard({
  adapter,
  inspected,
  onSelect,
}: {
  adapter: DeviceFixture;
  inspected: boolean;
  onSelect: () => void;
}) {
  const text = useText();
  return (
    <button
      className="diag-device-adapter"
      type="button"
      aria-label={adapter.title}
      aria-description={
        adapter.active ? text('Aktives Encoder-Gerät', 'Active encoder device') : adapter.backend
      }
      aria-pressed={inspected}
      data-active={adapter.active}
      onClick={onSelect}
    >
      <span className="diag-device-glyph">
        <Icon name="chip" size={18} />
      </span>
      <span className="diag-device-name">
        <strong>
          {adapter.title}
          <small>{adapter.kind}</small>
        </strong>
        <span>{adapter.backend}</span>
      </span>
      {adapter.active && <span className="diag-active-badge">{text('AKTIV', 'ACTIVE')}</span>}
    </button>
  );
}

export function DeviceCapabilityRow({
  label,
  value,
  cells,
}: {
  label: string;
  value?: ReactNode;
  cells?: { available: boolean; value: string }[];
}) {
  return (
    <tr>
      <th scope="row">{label}</th>
      {value !== undefined ? (
        <td colSpan={3}>{value}</td>
      ) : (
        cells?.map((cell, index) => (
          <td key={index} data-available={cell.available}>
            <Icon name={cell.available ? 'check' : 'close'} size={12} />
            <span>{cell.value}</span>
          </td>
        ))
      )}
    </tr>
  );
}

export function DeviceCapabilityMatrix({ adapter }: { adapter: DeviceFixture }) {
  const text = useText();
  const cells = (values: (boolean | number)[]) =>
    values.map((value) => ({
      available: !!value,
      value:
        typeof value === 'number'
          ? `${text('Max.', 'Max')} ${value}`
          : value
            ? text('Verfügbar', 'Available')
            : text('Nicht verfügbar', 'Unavailable'),
    }));
  return (
    <Editable
      id="diagnostics.device.matrix"
      name="DeviceCapabilityMatrix"
      source={`${SOURCE}DeviceCapabilityMatrix.qml`}
      container
    >
      <section
        className="diag-capability-matrix"
        aria-label={text('Adapter-Fähigkeiten', 'Adapter capabilities')}
      >
        <header>
          <span className="diag-device-glyph">
            <Icon name="chip" size={20} />
          </span>
          <div>
            <h3>{adapter.title}</h3>
            <p>{adapter.backend}</p>
          </div>
          <span className="diag-device-kind">{adapter.kind}</span>
          <span className="diag-active-badge" data-active={adapter.active}>
            {adapter.active ? text('AKTIV', 'ACTIVE') : text('INAKTIV', 'INACTIVE')}
          </span>
        </header>
        <div className="diag-device-codecs">
          {(['H.264', 'HEVC', 'AV1'] as const).map((codec) => (
            <DeviceCodecChip key={codec} label={codec} available={adapter.codecs[codec]} />
          ))}
        </div>
        <table>
          <thead>
            <tr>
              <th aria-label={text('Fähigkeit', 'Capability')} />
              {['H.264', 'HEVC', 'AV1'].map((codec) => (
                <th key={codec} scope="col">
                  {codec}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            <DeviceCapabilityRow
              label={text('Codec-Unterstützung', 'Codec support')}
              cells={cells(Object.values(adapter.codecs))}
            />
            {adapter.probed ? (
              <>
                <DeviceCapabilityRow
                  label="10-bit encode (P010)"
                  value={text('Verfügbar · systemweit', 'Available · system-wide')}
                />
                <DeviceCapabilityRow
                  label={text('Bitratensteuerung', 'Rate control')}
                  value={text('CQ · VBR · CBR · systemweit', 'CQ · VBR · CBR · system-wide')}
                />
                <DeviceCapabilityRow
                  label="4:4:4 encode (8-bit)"
                  cells={cells([true, true, false])}
                />
                <DeviceCapabilityRow label="B-frames (max)" cells={cells([4, 4, 0])} />
                <DeviceCapabilityRow label="Lookahead" cells={cells([true, true, true])} />
                <DeviceCapabilityRow label="Temporal AQ" cells={cells([true, true, true])} />
              </>
            ) : (
              <DeviceCapabilityRow
                label={text('Feature-Details', 'Feature detail')}
                value={text('Nicht geprüft', 'Not probed')}
              />
            )}
          </tbody>
        </table>
        <p className="diag-device-provenance">
          <Icon name={adapter.probed ? 'check' : 'info'} size={12} />
          {adapter.probed
            ? text(
                'Synthetische Adapter-Fakten · NVENC-Beispiel; Bit-Tiefe und Rate-Control sind systemweite Angaben.',
                'Synthetic adapter facts · NVENC fixture; bit depth and rate control are system-wide declarations.',
              )
            : text(
                'Für diesen Beispieladapter wurde keine Capability-Prüfung durchgeführt.',
                'This fixture adapter has no capability probe result.',
              )}
        </p>
      </section>
    </Editable>
  );
}

export function DeviceCapabilityPanel({
  mode = 'ready',
  onScan,
  onInspect,
}: {
  mode?: 'ready' | 'empty' | 'unprobed';
  onScan?: (count: number) => void;
  onInspect?: (adapter: DeviceFixture) => void;
}) {
  const text = useText();
  const [selected, select] = useState(mode === 'unprobed' ? 1 : 0);
  const list = mode === 'empty' ? [] : adapters;
  return (
    <Editable
      id="diagnostics.device.panel"
      name="DeviceCapabilityPanel"
      source={`${SOURCE}DeviceCapabilityPanel.qml`}
      container
      layout="flex"
      className="diag-device-panel"
    >
      <div className="diag-device-panel-heading">
        <p>
          {text(
            'Die Auswahl zeigt Fähigkeiten; sie ändert nicht das aktive Encoder-Gerät.',
            'Selection inspects capabilities; it does not change the active encoder device.',
          )}
        </p>
        <Button
          quiet
          size="compact"
          icon="refresh"
          aria-label={text('Adapter erneut scannen', 'Rescan adapters')}
          onClick={() => onScan?.(list.length)}
        >
          {text('Erneut scannen', 'Rescan')}
        </Button>
      </div>
      {list.length ? (
        <>
          <div className="diag-device-grid">
            {list.map((adapter, index) => (
              <Editable
                key={adapter.id}
                id={`diagnostics.device.adapter.${adapter.id}`}
                name="DeviceAdapterCard"
                source={`${SOURCE}DeviceAdapterCard.qml`}
              >
                <DeviceAdapterCard
                  adapter={adapter}
                  inspected={index === selected}
                  onSelect={() => {
                    select(index);
                    onInspect?.(adapter);
                  }}
                />
              </Editable>
            ))}
          </div>
          <DeviceCapabilityMatrix adapter={list[selected]} />
        </>
      ) : (
        <p className="diag-device-empty">
          {text('Keine Adapter in diesem Beispiel gefunden.', 'No adapters found in this fixture.')}
        </p>
      )}
    </Editable>
  );
}
