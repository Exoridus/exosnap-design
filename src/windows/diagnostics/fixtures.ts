/** Fixed native-shaped examples. No value is sampled from the browser or host. */
export type DiagnosticText = (de: string, en: string) => string;
export type DiagnosticTone = 'neutral' | 'ok' | 'warn' | 'critical';
export interface DiagnosticTile {
  id: string;
  title: string;
  value: string;
  sub?: string;
  detail?: string;
  tone?: DiagnosticTone;
  valueTone?: DiagnosticTone;
  subTone?: DiagnosticTone;
  subTinted?: string;
  usage?: number;
  chips?: string[];
}
export interface DiagnosticFixture {
  recording: boolean;
  paused: boolean;
  inDepth: boolean;
  referencesExpanded: boolean;
  hardwareExpanded: boolean;
  issues: boolean;
  unchecked: boolean;
  device: 'ready' | 'empty' | 'unprobed';
  presentation: 'not-requested' | 'no-data' | 'access-denied';
  audioResources: boolean;
}

export const DIAGNOSTICS_SCENARIOS = [
  'diagnostics-healthy',
  'diagnostics-healthy-expanded',
  'diagnostics-expanded',
  'diagnostics-full-collapsed',
  'diagnostics-full-expanded',
  'diagnostics-issues-collapsed',
  'diagnostics-issues-expanded',
  'diagnostics-live-healthy-collapsed',
  'diagnostics-live-healthy-expanded',
  'diagnostics-live-degraded-collapsed',
  'diagnostics-live-degraded-expanded',
  'diagnostics-live-in-depth-collapsed',
  'diagnostics-live-in-depth-expanded',
  'diagnostics-live-paused-collapsed',
  'diagnostics-live-paused-expanded',
  'diagnostics-live-after-stop-collapsed',
  'diagnostics-live-after-stop-expanded',
  'diagnostics-live-opt-in-unelevated-collapsed',
  'diagnostics-live-opt-in-unelevated-expanded',
  'diagnostics-live-present-no-data-collapsed',
  'diagnostics-live-present-no-data-expanded',
  'diagnostics-degraded',
  'diagnostics-degraded-expanded',
  'diagnostics-ledger',
  'diagnostics-ledger-stopped',
  'diagnostics-device',
  'diagnostics-device-empty',
  'diagnostics-device-unprobed',
  'diagnostics-unchecked',
  'diagnostics-resources',
  'diagnostics-logs',
  'diagnostics-after-stop',
  'diagnostics-in-depth',
  'diagnostics-paused',
] as const;

export function diagnosticsFixture(scenario: string, development = false): DiagnosticFixture {
  if (
    development &&
    ['off', 'declined', 'running', 'missing', 'failed', 'waiting'].some(
      (phase) => scenario === 'v012-companion-' + phase,
    )
  )
    return {
      ...diagnosticsFixture('diagnostics-live-healthy-collapsed'),
      inDepth: scenario !== 'v012-companion-off',
      presentation: 'access-denied',
    };
  const known = (DIAGNOSTICS_SCENARIOS as readonly string[]).includes(scenario)
    ? scenario
    : 'diagnostics-healthy';
  const inDepth =
    known.includes('in-depth') || known.includes('opt-in') || known.includes('no-data');
  const paused = known.includes('paused');
  return {
    recording:
      paused ||
      known.includes('live-healthy') ||
      known.includes('degraded') ||
      known.includes('in-depth') ||
      known === 'diagnostics-ledger',
    paused,
    inDepth,
    referencesExpanded: known.endsWith('expanded'),
    hardwareExpanded: known.startsWith('diagnostics-device'),
    issues: known.includes('issues'),
    unchecked: known === 'diagnostics-unchecked',
    device:
      known === 'diagnostics-device-empty'
        ? 'empty'
        : known === 'diagnostics-device-unprobed'
          ? 'unprobed'
          : 'ready',
    presentation: known.includes('no-data')
      ? 'no-data'
      : known.includes('opt-in')
        ? 'access-denied'
        : 'not-requested',
    audioResources: known === 'diagnostics-resources',
  };
}

export function readinessTiles(text: DiagnosticText): DiagnosticTile[] {
  return [
    {
      id: 'encoder',
      title: 'Encoder',
      value: 'GeForce RTX 5070 Ti',
      sub: text('NVENC · Treiber 581.29', 'NVENC · driver 581.29'),
      chips: ['H.264', 'HEVC', 'AV1'],
    },
    {
      id: 'disk',
      title: text('Datenträger', 'Disk'),
      value: '76 GB',
      sub: text('frei · C:', 'free · C:'),
      usage: 92,
    },
    {
      id: 'display',
      title: text('Bildschirm', 'Display'),
      value: '800 × 800',
      sub: text('60 Hz · Desktop – Display 1', '60 Hz · Desktop – Display 1'),
    },
    {
      id: 'audio',
      title: 'Audio',
      value: 'Opus',
      sub: text('1 Quelle · 48 kHz · Stereo', '1 source · 48 kHz · Stereo'),
    },
  ];
}

export function liveTiles(
  text: DiagnosticText,
  degraded: boolean,
  inDepth: boolean,
): DiagnosticTile[] {
  const core: DiagnosticTile[] = [
    {
      id: 'frame-pacing',
      title: 'Frame pacing',
      value: '59.74 fps',
      valueTone: 'ok',
      sub: text('0 betroffene Ausgabe-Slots', '0 affected output slots'),
      detail: text('In Ordnung', 'Healthy'),
    },
    {
      id: 'encoder',
      title: 'Encoder',
      value: 'AV1',
      sub: 'p99 3.7 ms · budget 16.67 ms',
      subTinted: 'p99 3.7 ms',
      subTone: 'ok',
      detail: 'Backlog 0',
    },
    {
      id: 'audio-sync',
      title: text('Audio-Synchronisation', 'Audio sync'),
      value: '+0.5 ms',
      valueTone: 'ok',
      tone: degraded ? 'warn' : 'neutral',
      sub: '48 kHz · Stereo',
      detail: degraded
        ? text('Spitze 1.7 ms · 1 Quelle stumm', 'Peak 1.7 ms · 1 source silent')
        : text('Spitze 1.7 ms', 'Peak 1.7 ms'),
    },
    {
      id: 'storage',
      title: 'Storage',
      value: '85 MiB/s',
      sub: text('Schreibfehler 0 · peak write 2 ms', 'Write errors 0 · peak write 2 ms'),
      subTinted: 'peak write 2 ms',
      subTone: 'ok',
      detail: text('Geschätzte Restzeit > 6 h', 'Estimated remaining > 6 h'),
    },
  ];
  if (!inDepth) return core;
  const missing = (
    id: string,
    title: string,
    detail = text('Nicht gemessen', 'Not measured'),
  ): DiagnosticTile => ({ id, title, value: '—', detail });
  return [
    ...core,
    missing(
      'selection-residual',
      text('Timing / Verbleibender Auswahlfehler', 'Timing / Selection residual'),
    ),
    missing(
      'selected-age',
      text('Timing / Alter des gewählten Frames', 'Timing / Selected frame age'),
    ),
    missing('scheduler', text('Timing / Worker-Verspätung', 'Timing / Worker lateness')),
    {
      id: 'source-timing',
      title: text('Timing / Quelle', 'Timing / Source'),
      value: '1.20 ms variation',
      detail: text(
        'Rohe Quellenvariation ist kein Aufnahmeverlust',
        'Raw source variation is not output loss',
      ),
    },
    missing(
      'selection-ring',
      text('Timing / Auswahl-Ring', 'Timing / Selection ring'),
      text('Auswahl anhand der Present-Zeit nicht verfügbar', 'Present-time selection unavailable'),
    ),
    {
      id: 'gpu-execution',
      title: text('GPU / Recorder-Ausführung', 'GPU / Recorder execution'),
      value: '9.80 ms',
      valueTone: 'ok',
      detail: 'budget 16.67 ms',
    },
    missing(
      'gpu-utilization',
      text('GPU / Geräteauslastung', 'GPU / Device utilization'),
      text(
        'Geräteweit; hohe Auslastung allein ist kein Problem',
        'Device-wide; high usage alone is not a problem',
      ),
    ),
    missing('encoder-utilization', text('GPU / Encoder-Auslastung', 'GPU / Encoder utilization')),
    missing(
      'gpu-temperature',
      text('GPU / Temperatur', 'GPU / Temperature'),
      text('Takt nicht verfügbar', 'Clock unavailable'),
    ),
    missing(
      'video-memory',
      text('GPU / Lokaler Prozessspeicher', 'GPU / Process local memory'),
      text('DXGI-Budget nicht verfügbar', 'DXGI budget unavailable'),
    ),
    missing(
      'surface-ownership',
      text('GPU / Verfolgte Oberflächen-Texel', 'GPU / Tracked surface texels'),
      text(
        'Alle Prozessadapter; ohne Treiberspeicher und externe Pools',
        'All process adapters; excludes driver storage and external pools',
      ),
    ),
    missing(
      'encoder-sessions',
      text('GPU / Encoder-Sitzungen', 'GPU / Device encoder sessions'),
      text('Sitzungslatenz nicht verfügbar', 'Session latency unavailable'),
    ),
    missing(
      'performance-state',
      text('GPU / Leistungszustand', 'GPU / Performance state'),
      text(
        'Schreibgeschützter Gerätezustand; keine Ursache abgeleitet',
        'Read-only device state; no thermal or power cause inferred',
      ),
    ),
    missing(
      'present-mode',
      text('Darstellung / Modus', 'Presentation / Mode'),
      text('Present-Diagnose nicht angefordert', 'Present diagnostics not requested'),
    ),
    missing(
      'present-health',
      text('Darstellung / Zustand', 'Presentation / Health'),
      text('Keine Present-Daten im Beispiel', 'No presentation data in this fixture'),
    ),
    {
      id: 'dpc-isr',
      title: text('Systemlatenz / DPC / ISR', 'System latency / DPC / ISR'),
      value: '0.21 ms',
      detail: text('DPC Spitze · ISR 0.04 ms', 'DPC peak · ISR 0.04 ms'),
    },
    {
      id: 'storage-latency',
      title: text('Storage / Schreiblatenz', 'Storage / Write latency'),
      value: '2.0 ms peak',
      detail: text('Kein Speicher-Rückstau im Beispiel', 'No storage backpressure in the fixture'),
    },
    missing('producer-wait', text('Storage / Producer-Wartezeit', 'Storage / Producer wait')),
  ];
}
