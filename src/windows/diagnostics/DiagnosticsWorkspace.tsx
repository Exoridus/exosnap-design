import {
  useEffect,
  useLayoutEffect,
  useReducer,
  useRef,
  useState,
  type Dispatch,
  type ReactNode,
} from 'react';
import { Button, Dialog, Icon, KeyValueTable, Switch } from '../../components';
import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';
import { useDevelopmentTarget } from '../../targets/development';
import {
  createLedgerSession,
  isLedgerScenario,
  ledgerLogs,
  ledgerSessionReducer,
  type LedgerSessionAction,
  type LedgerSessionState,
} from '../../mocks/ledger';
import { DeviceCapabilityPanel } from './DeviceCapabilities';
import {
  DiagnosticsPipeline,
  DiagnosticsReferenceRow,
  DiagnosticsSectionHeader,
  DiagnosticsSelfTestRow,
  DiagnosticsStatusTile,
  DiagnosticsVerdict,
} from './DiagnosticsPrimitives';
import { DiagnosticsResourcesCard, type ResourceGroup } from './DiagnosticsResources';
import { DiagnosticsSession } from './DiagnosticsSession';
import { diagnosticsFixture, liveTiles, readinessTiles } from './fixtures';
import {
  createDiagnosticsCollection,
  diagnosticsCollectionPending,
  diagnosticsCollectionReducer,
  diagnosticsDpcSource,
  type DiagnosticsAdminPolicy,
  type DiagnosticsCollectionAction,
  type DiagnosticsCollectionState,
} from './collection';
import './diagnostics.css';

export interface DiagnosticsWorkspaceProps {
  scenario?: string;
  ledgerState?: LedgerSessionState;
  dispatchLedger?: Dispatch<LedgerSessionAction>;
  adminPolicy?: DiagnosticsAdminPolicy;
  companionState?: DiagnosticsCollectionState;
  dispatchCompanion?: Dispatch<DiagnosticsCollectionAction>;
  onOpenAt?: (startMs: number) => void;
  onAssistedFix?: (fixId: string) => void;
  baseLogs: readonly {
    time: string;
    level: string;
    area: string;
    message: string;
    entryId?: string;
  }[];
  renderLogs: (query: string, entries: ReturnType<typeof ledgerLogs>) => ReactNode;
}

/** Resident overview and lazy, retained logs mirror DiagnosticsWorkspace.qml. */
export function DiagnosticsWorkspace(props: DiagnosticsWorkspaceProps) {
  const development = useDevelopmentTarget();
  return (
    <DiagnosticsWorkspaceSession key={String(development)} {...props} development={development} />
  );
}

function DiagnosticsWorkspaceSession({
  scenario = 'diagnostics-healthy',
  ledgerState,
  dispatchLedger: externalDispatch,
  adminPolicy,
  companionState,
  dispatchCompanion,
  onOpenAt,
  onAssistedFix,
  baseLogs,
  renderLogs,
  development,
}: DiagnosticsWorkspaceProps & { development: boolean }) {
  const text = useText(),
    fixture = diagnosticsFixture(scenario, development);
  const [tab, setTab] = useState(scenario === 'diagnostics-logs' ? 'logs' : 'overview');
  const [logsLoaded, setLogsLoaded] = useState(tab === 'logs');
  const [logTarget, setLogTarget] = useState({ query: '', revision: 0 });
  const [internalCollection, reduceCollection] = useReducer(
    diagnosticsCollectionReducer,
    undefined,
    () => createDiagnosticsCollection(scenario, development),
  );
  const collection = development && companionState ? companionState : internalCollection;
  const dispatchCollection =
    development && dispatchCompanion ? dispatchCompanion : reduceCollection;
  const inDepth = collection.inDepth;
  const policy =
    adminPolicy ??
    (collection.development && scenario !== 'v012-companion-off'
      ? 'Ask when enabled'
      : 'Without administrator rights');
  useEffect(() => {
    if (development) dispatchCollection({ type: 'policy', policy });
  }, [development, dispatchCollection, policy]);
  useEffect(() => {
    if (companionState || !diagnosticsCollectionPending(collection)) return;
    const timer = window.setTimeout(() => dispatchCollection({ type: 'advance' }), 600);
    return () => window.clearTimeout(timer);
  }, [collection, companionState, dispatchCollection]);
  const [checked, setChecked] = useState(!fixture.unchecked);
  const [status, setStatus] = useState('');
  const [bundleOpen, setBundleOpen] = useState(false);
  const [inspectedAdapter, setInspectedAdapter] = useState(
    fixture.device === 'unprobed'
      ? 'Intel UHD Graphics 770 · No wired backend'
      : 'NVIDIA GeForce RTX 5070 Ti · NVENC · 16.0 GB VRAM',
  );
  const [internalLedger, reduceLedger] = useReducer(
    ledgerSessionReducer,
    scenario,
    createLedgerSession,
  );
  const ledger = ledgerState ?? internalLedger,
    dispatchLedger = externalDispatch ?? reduceLedger;
  const hasLedger = isLedgerScenario(scenario);
  const stopped = hasLedger && ledger.phase === 'stopped';
  const recording = hasLedger ? !stopped : fixture.recording;
  const degraded = hasLedger && ledger.entries.some((entry) => entry.active);
  const logHost = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!ledgerState) reduceLedger({ type: 'reset', scenario });
  }, [scenario, ledgerState]);
  useLayoutEffect(() => {
    if (tab === 'logs')
      logHost.current?.querySelector<HTMLInputElement>('input[type="search"]')?.focus();
  }, [tab, logTarget.revision]);
  const showLogs = (entryId?: string) => {
    if (entryId) setLogTarget((current) => ({ query: entryId, revision: current.revision + 1 }));
    setLogsLoaded(true);
    setTab('logs');
  };
  const scan = (count: number) =>
    setStatus(
      text(
        `Beispielscan abgeschlossen · ${count} Adapter`,
        `Fixture scan complete · ${count} adapters`,
      ),
    );
  const sources = [
    [
      text('Aufnahme-Pipeline', 'Recording pipeline'),
      recording
        ? text('Wird gemessen', 'Measuring')
        : text('Warten auf eine Aufnahme', 'Waiting for a recording'),
    ],
    [text('GPU / Speicher', 'GPU / memory'), text('Nicht verfügbar', 'Unavailable')],
    [
      text('Darstellung', 'Presentation'),
      fixture.presentation === 'no-data'
        ? text('Verbunden, wartet auf Daten', 'Connected, waiting for data')
        : fixture.presentation === 'access-denied'
          ? text('Nicht verfügbar: Zugriff verweigert', 'Unavailable — access denied')
          : text('Nicht angefordert', 'Not requested'),
    ],
    [
      'DPC / ISR',
      collection.development
        ? diagnosticsDpcSource(collection, text).label
        : recording && inDepth
          ? text('Wird gemessen', 'Measuring')
          : text('Diagnose mit Administratorrechten ist aus', 'Privileged diagnostics are off'),
    ],
  ];
  const groups: ResourceGroup[] = [
    ...(fixture.audioResources
      ? [
          {
            title: text('Physische Aufnahme', 'Physical capture'),
            rows: [
              {
                identity: 'WASAPI · Desktop audio',
                metrics: [
                  {
                    label: text('Verarbeitungszeit', 'Processing time'),
                    available: true,
                    value: '3.6 ms',
                  },
                  {
                    label: text('Geräteuhr-Drift', 'Device-clock drift'),
                    available: false,
                    reason: text(
                      'Keine Geräteuhr-Daten im Beispiel verfügbar.',
                      'No device-clock sample is available in this fixture.',
                    ),
                  },
                ],
              },
            ],
          },
          {
            title: text('Logische Quellen', 'Logical sources'),
            rows: [
              {
                identity: 'Desktop audio · source-1',
                metrics: [
                  { label: text('Aktive Routen', 'Active routes'), available: true, value: '2' },
                ],
              },
            ],
          },
          {
            title: text('Track-Ausgaben', 'Track outputs'),
            rows: [
              {
                identity: 'Track 1 · Opus',
                metrics: [
                  {
                    label: text('Kodierte Pakete', 'Encoded packets'),
                    available: true,
                    value: '625',
                  },
                ],
              },
            ],
          },
        ]
      : []),
    {
      title: text('Clip-Aufträge', 'Clip jobs'),
      rows: [
        {
          identity: text('Aufnahmespeicher', 'Recording memory'),
          metrics: [
            {
              label: text('Reserve für die Aufnahme', 'Recording reserve'),
              available: true,
              value: '500 MiB',
            },
          ],
        },
      ],
    },
  ];
  const selfTests = [
    [
      text('Aufnahme', 'Capture'),
      text('Windows Graphics Capture · Display 1', 'Windows Graphics Capture · Display 1'),
    ],
    ['Encoder', 'NVENC · AV1 · 800 × 800'],
    ['Muxer', 'Matroska · AV1 + Opus'],
    [
      text('Ausgabepfad', 'Output path'),
      text('Beispielpfad beschreibbar', 'Fixture output path writable'),
    ],
    [
      text('Audiogeräte', 'Audio devices'),
      text('1 Beispielquelle · 48 kHz · Stereo', '1 fixture source · 48 kHz · Stereo'),
    ],
  ];
  const verdictTitle = fixture.issues
    ? text('Vor der Aufnahme ist 1 Problem zu beheben', '1 problem must be fixed before recording')
    : fixture.paused
      ? text('PAUSIERT · BISHER IN ORDNUNG', 'PAUSED · HEALTHY SO FAR')
      : recording
        ? degraded
          ? text(
              'AUFNAHME BEEINTRÄCHTIGT — 2 Probleme beobachtet, 1 aktiv',
              'RECORDING DEGRADED — 2 problems observed, 1 active',
            )
          : text('AUFNAHME IN ORDNUNG', 'RECORDING HEALTHY')
        : stopped
          ? text(
              'Aufnahme möglich — Probleme im letzten Beispiel beobachtet',
              'Ready to record — problems observed in the last fixture',
            )
          : checked
            ? text('Bereit zur Aufnahme', 'Ready to record')
            : text('Noch nicht geprüft', 'Not checked yet');
  const verdictDetail = fixture.issues
    ? text(
        'Vor der Aufnahme ist 1 blockierendes Problem zu beheben. Siehe die Karten unten.',
        '1 blocking problem must be fixed before recording. See the cards below.',
      )
    : fixture.paused
      ? text(
          'Bis zur Pause keine aufnahmerelevanten Probleme beobachtet.',
          'No recording-impacting problems observed up to pause.',
        )
      : recording
        ? degraded
          ? text(
              'Audiogerät verloren: Aufnahme läuft weiter',
              'Audio device lost: recording continues',
            )
          : text(
              'Keine aufnahmerelevanten Probleme im Beispiel erkannt.',
              'No recording-impacting problems in the fixture.',
            )
        : stopped
          ? text(
              'Die eingefrorenen Belege bleiben bis zur nächsten Beispielsitzung erhalten.',
              'Frozen evidence stays until the next fixture session.',
            )
          : checked
            ? text(
                'Alle Prüfungen bestanden — 17 erfolgreiche Capability-Prüfungen im Beispiel.',
                'All checks passed — 17 successful capability checks in the fixture.',
              )
            : text(
                'Der Selbsttest wurde für dieses Beispiel noch nicht ausgeführt.',
                'The self-test has not run for this fixture.',
              );
  const bundle = JSON.stringify(
    {
      format: 'exosnap-design.diagnostics-fixture',
      synthetic: true,
      nativeVersion: '0.11.0',
      scenario,
      inDepth,
      selfTest: {
        status: checked ? 'pass' : 'not-run',
        results: selfTests.map(([title, detail]) => ({ title, detail, notRun: !checked })),
      },
      environment: {
        os: 'Windows 11 · synthetic fixture',
        graphics: 'Direct3D 11',
        adapterInspection: inspectedAdapter,
      },
      configuration: { video: 'AV1', audio: 'Opus', container: 'MKV' },
      ledger,
      logs: [...ledgerLogs(ledger), ...baseLogs],
    },
    null,
    2,
  );

  return (
    <Editable
      id="diagnostics.root"
      name="DiagnosticsPage"
      source="app/quick/ExoSnap/Quick/DiagnosticsPage.qml"
      container
      layout="flex"
      className={`diagnostics-page diag-workspace${development ? ' diag-development' : ''}`}
    >
      <div className="diag-overview" hidden={tab !== 'overview'}>
        <Editable
          id="diagnostics.in-depth"
          name="DiagnosticsMeasureMode"
          source="app/quick/ExoSnap/Quick/DiagnosticsPage.qml"
          container
          className="diag-mode-wrap"
        >
          <div className="diag-mode">
            <div>
              <strong>{text('Ausführliche Diagnose', 'In-depth diagnostics')}</strong>
              <small>
                {inDepth
                  ? text('Ein · grundlegende Messungen aktiv', 'On · core measurements active')
                  : text(
                      'Aus · grundlegende Aufnahmeüberwachung bleibt aktiv',
                      'Off · core recording health remains active',
                    )}
              </small>
            </div>
            <Switch
              label={text('Ausführliche Diagnose', 'In-depth diagnostics')}
              checked={inDepth}
              disabled={collection.development && collection.companion === 'stopping'}
              onChange={(enabled) =>
                dispatchCollection({
                  type: 'toggle',
                  enabled,
                  requestPrivileged: policy === 'Ask when enabled',
                })
              }
            />
          </div>
        </Editable>
        <div className="diag-scroll exo-scroll">
          <div className="diag-reading-column">
            {inDepth && (
              <Editable
                id="diagnostics.measurement-sources"
                name="DiagnosticsMeasurementSources"
                source="app/quick/ExoSnap/Quick/DiagnosticsPage.qml"
                container
              >
                <section
                  aria-label={text('Messquellen', 'Measurement sources')}
                  className="diag-measurement-sources"
                >
                  <DiagnosticsSectionHeader title={text('Messquellen', 'Measurement sources')} />
                  <div>
                    {sources.map(([title, value]) => (
                      <div
                        key={title}
                        data-measurement-source={title === 'DPC / ISR' ? 'dpc-isr' : undefined}
                        data-tone={
                          title === 'DPC / ISR' && collection.development
                            ? diagnosticsDpcSource(collection, text).tone
                            : undefined
                        }
                      >
                        <strong>{title}</strong>
                        <span>{value}</span>
                      </div>
                    ))}
                  </div>
                </section>
              </Editable>
            )}
            <Editable
              id="diagnostics.verdict"
              name="DiagnosticsVerdictBand"
              source="app/quick/ExoSnap/Quick/DiagnosticsPage.qml"
            >
              <DiagnosticsVerdict
                state={
                  fixture.issues
                    ? 'critical'
                    : degraded || stopped
                      ? 'warn'
                      : checked
                        ? 'ok'
                        : 'neutral'
                }
                title={verdictTitle}
                detail={verdictDetail}
                paused={fixture.paused}
              />
            </Editable>
            {recording && (
              <>
                <Editable
                  id="diagnostics.pipeline"
                  name="ExoPipelineFlow"
                  source="app/quick/ExoSnap/Quick/ExoPipelineFlow.qml"
                  container
                >
                  <DiagnosticsPipeline paused={fixture.paused} />
                </Editable>
                <Editable
                  id="diagnostics.status-grid"
                  name="DiagnosticStatusTiles"
                  source="app/quick/ExoSnap/Quick/ExoStatusTile.qml"
                  container
                  layout="grid"
                  className="diag-tiles"
                >
                  {liveTiles(text, degraded, inDepth)
                    .map((tile) =>
                      collection.development && tile.id === 'dpc-isr'
                        ? collection.dpcAvailable
                          ? {
                              ...tile,
                              value: '210 µs',
                              sub: text(
                                'Ø 80 µs · rohe Spitze; Auswirkungen separat bewertet',
                                'avg 80 µs · raw peak; impact assessed separately',
                              ),
                              detail: text('Kein Treiber zugeordnet', 'no driver attributed'),
                            }
                          : {
                              ...tile,
                              value: '—',
                              detail: text(
                                'DPC/ISR-Trace meldet keine Daten',
                                'DPC/ISR trace is not reporting',
                              ),
                            }
                        : tile,
                    )
                    .map((tile, i) => (
                      <Editable
                        key={tile.id}
                        id={`diagnostics.tile.${i}`}
                        name="ExoStatusTile"
                        source="app/quick/ExoSnap/Quick/ExoStatusTile.qml"
                      >
                        <DiagnosticsStatusTile tile={tile} />
                      </Editable>
                    ))}
                </Editable>
              </>
            )}
            {hasLedger && (
              <DiagnosticsSession
                ledger={ledger}
                dispatch={dispatchLedger}
                onShowInLog={showLogs}
                onOpenAt={onOpenAt}
                onAssistedFix={onAssistedFix}
                onStatus={setStatus}
              />
            )}
            {!recording && (
              <Editable
                id="diagnostics.status-grid"
                name="DiagnosticStatusTiles"
                source="app/quick/ExoSnap/Quick/ExoStatusTile.qml"
                container
                layout="grid"
                className="diag-tiles diag-readiness-tiles"
              >
                {readinessTiles(text).map((tile, i) => (
                  <Editable
                    key={tile.id}
                    id={`diagnostics.tile.${i}`}
                    name="ExoStatusTile"
                    source="app/quick/ExoSnap/Quick/ExoStatusTile.qml"
                  >
                    <DiagnosticsStatusTile
                      tile={
                        fixture.device === 'empty' && i === 0
                          ? {
                              ...tile,
                              value: '—',
                              sub: text(
                                'Kein Adapter im Beispiel gefunden',
                                'No adapter found in this fixture',
                              ),
                              chips: [],
                            }
                          : tile
                      }
                    />
                  </Editable>
                ))}
              </Editable>
            )}
            {fixture.issues && (
              <div className="diag-issues">
                {[
                  [
                    text('Video-Codec wird nicht unterstützt', 'Video codec is not supported'),
                    'AV1 encoding is not available on the selected adapter.',
                    'rec.codec.unsupported',
                    'critical',
                  ],
                  [
                    text('Konfiguration muss validiert werden', 'Configuration needs validation'),
                    'This quality target has not been validated on this machine yet.',
                    'rec.configuration.unvalidated',
                    'warn',
                  ],
                  [
                    text('Globale Tastenkürzel sind nicht aktiv', 'Global hotkeys are inactive'),
                    text(
                      'Tastenkürzel sind konfiguriert, derzeit aber nicht registriert.',
                      'Hotkeys are configured but are not currently registered.',
                    ),
                    'rec.hotkeys.inactive',
                    'warn',
                  ],
                ].map(([title, summary, id, tone]) => (
                  <Editable
                    key={id}
                    id={`diagnostics.issue.${id}`}
                    name="ExoIssueCard"
                    source="app/quick/ExoSnap/Quick/ExoIssueCard.qml"
                    container
                  >
                    <section className="diag-issue" data-tone={tone}>
                      <h3>
                        <Icon name={tone === 'critical' ? 'close' : 'warning'} size={14} />
                        {title}
                      </h3>
                      <p>{summary}</p>
                      <DiagnosticsReferenceRow
                        title={text('Messdaten', 'Evidence')}
                        summary=""
                        initialOpen={fixture.referencesExpanded}
                      >
                        <code>[fixture] {id}</code>
                        <p>
                          {text(
                            'Festes Diagnosebeispiel. Keine Capability-Prüfung auf diesem Gerät.',
                            'Fixed diagnostic example. No capability check was performed on this device.',
                          )}
                        </p>
                      </DiagnosticsReferenceRow>
                    </section>
                  </Editable>
                ))}
              </div>
            )}
            <DiagnosticsResourcesCard groups={groups} />
            <section className="diag-reference" aria-label={text('Referenz', 'Reference')}>
              <DiagnosticsSectionHeader
                title={text('Referenz', 'Reference')}
                meta={text('in jedem Zustand gleich', 'the same in every state')}
              />
              <Editable
                id="diagnostics.reference.self-test"
                name="ExoReferenceRow"
                source="app/quick/ExoSnap/Quick/ExoReferenceRow.qml"
                container
              >
                <DiagnosticsReferenceRow
                  title={text('Selbsttest', 'Self-test')}
                  summary={
                    checked
                      ? 'PASS · capture, encoder, muxer, output path, audio devices'
                      : text('Noch nicht ausgeführt', 'Not run yet')
                  }
                  initialOpen={fixture.referencesExpanded}
                  trailing={
                    <Button
                      quiet
                      size="compact"
                      icon="run"
                      onClick={() => {
                        setChecked(true);
                        setStatus(
                          text(
                            'Beispiel-Selbsttest abgeschlossen · 5 Prüfungen bestanden',
                            'Fixture self-test complete · 5 checks passed',
                          ),
                        );
                      }}
                    >
                      {text('Erneut ausführen', 'Run again')}
                    </Button>
                  }
                >
                  <div className="diag-self-tests">
                    {selfTests.map(([title, detail]) => (
                      <DiagnosticsSelfTestRow
                        key={title}
                        result={{
                          title,
                          status: checked ? 'PASS' : text('Nicht ausgeführt', 'Not run'),
                          detail: checked
                            ? detail
                            : text(
                                'Der Beispiel-Selbsttest wurde noch nicht ausgeführt.',
                                'The fixture self-test has not run.',
                              ),
                          tone: 'pass',
                          notRun: !checked,
                        }}
                      />
                    ))}
                  </div>
                </DiagnosticsReferenceRow>
              </Editable>
              <Editable
                id="diagnostics.reference.hardware"
                name="ExoReferenceRow"
                source="app/quick/ExoSnap/Quick/ExoReferenceRow.qml"
                container
              >
                <DiagnosticsReferenceRow
                  title={text('Hardware-Fähigkeiten', 'Hardware capabilities')}
                  summary={
                    fixture.device === 'empty'
                      ? text('Keine Adapter gefunden', 'No adapters found')
                      : inspectedAdapter
                  }
                  initialOpen={fixture.referencesExpanded || fixture.hardwareExpanded}
                  trailing={
                    <Button
                      quiet
                      size="compact"
                      onClick={() => scan(fixture.device === 'empty' ? 0 : 2)}
                    >
                      {text('Erneut scannen', 'Rescan')}
                    </Button>
                  }
                >
                  <DeviceCapabilityPanel
                    mode={fixture.device}
                    onScan={scan}
                    onInspect={(adapter) =>
                      setInspectedAdapter(`${adapter.title} · ${adapter.backend}`)
                    }
                  />
                </DiagnosticsReferenceRow>
              </Editable>
              <Editable
                id="diagnostics.reference.environment"
                name="ExoReferenceRow"
                source="app/quick/ExoSnap/Quick/ExoReferenceRow.qml"
                container
              >
                <DiagnosticsReferenceRow
                  title={text('Umgebung & Konfiguration', 'Environment & configuration')}
                  summary={text(
                    'Standard: Grundlegende Aufnahmeüberwachung verfügbar; optionale Traces hängen von den Token-Rechten ab',
                    'Standard: core recording health available; optional traces depend on token privileges',
                  )}
                  initialOpen={fixture.referencesExpanded}
                >
                  <KeyValueTable
                    rows={[
                      { label: 'ExoSnap', value: '0.11.0 · fixture' },
                      { label: 'OS', value: 'Windows 11 · synthetic fixture' },
                      { label: text('Grafik-API', 'Graphics API'), value: 'Direct3D 11' },
                      {
                        label: text('Prozesstoken', 'Process token'),
                        value:
                          fixture.presentation === 'access-denied'
                            ? text('Standard · Zugriff verweigert', 'Standard · access denied')
                            : text('Synthetische Berechtigungen', 'Synthetic privileges'),
                      },
                    ]}
                  />
                  <KeyValueTable
                    rows={[
                      { label: 'Video', value: 'AV1 · 60 fps · 800 × 800' },
                      { label: 'Audio', value: 'Opus · 48 kHz · Stereo' },
                      { label: text('Container', 'Container'), value: 'MKV' },
                      { label: text('Ausgabe', 'Output'), value: 'C:\\Recordings · fixture' },
                    ]}
                  />
                </DiagnosticsReferenceRow>
              </Editable>
              <Editable
                id="diagnostics.reference.support"
                name="ExoReferenceRow"
                source="app/quick/ExoSnap/Quick/ExoReferenceRow.qml"
                container
              >
                <DiagnosticsReferenceRow
                  title={text('Support-Paket', 'Support bundle')}
                  summary={text(
                    'Logs, Konfiguration, Selbsttest und letzter Session-Bericht als eine Datei zum Teilen',
                    'Logs, configuration, self-test and the last session report, as one file to share',
                  )}
                  initialOpen={fixture.referencesExpanded}
                  trailing={
                    <Button quiet size="compact" icon="folder" onClick={() => setBundleOpen(true)}>
                      {text('Erstellen', 'Create')}
                    </Button>
                  }
                >
                  <p>
                    {text(
                      'Dieses Beispiel erstellt eine lokale JSON-Datei mit ausschließlich synthetischen Daten. Sie wird nicht automatisch übertragen.',
                      'This example creates a local JSON file containing only synthetic data. It is not sent anywhere automatically.',
                    )}
                  </p>
                </DiagnosticsReferenceRow>
              </Editable>
              <div className="diag-open-logs">
                <Button size="compact" onClick={() => showLogs()}>
                  {text('Logs öffnen', 'Open logs')}
                  <Icon name="arrow-right" size={15} />
                </Button>
                {fixture.issues && (
                  <span className="diag-log-error">{text('Fehler im Log', 'Errors in log')}</span>
                )}
              </div>
            </section>
          </div>
        </div>
      </div>
      {logsLoaded && (
        <div className="diag-logs-workspace" hidden={tab !== 'logs'} ref={logHost}>
          <header>
            <Button icon="arrow-right" quiet onClick={() => setTab('overview')}>
              {text('Übersicht', 'Overview')}
            </Button>
            <span>{text('Diagnose / Logs', 'Diagnostics / Logs')}</span>
          </header>
          <div className="diag-logs-body" key={logTarget.revision}>
            {renderLogs(logTarget.query, hasLedger ? ledgerLogs(ledger) : [])}
          </div>
        </div>
      )}
      {status && (
        <div className="diag-action-result" role="status">
          <span>{status}</span>
          <Button
            quiet
            size="compact"
            aria-label={text('Hinweis schließen', 'Dismiss result')}
            onClick={() => setStatus('')}
          >
            <Icon name="close" size={12} />
          </Button>
        </div>
      )}
      <Dialog
        open={bundleOpen}
        title={text('Support-Paket · Beispiel', 'Support bundle · fixture')}
        onClose={() => setBundleOpen(false)}
        footer={
          <>
            <Button onClick={() => setBundleOpen(false)}>{text('Schließen', 'Close')}</Button>
            <a
              className="exo-button"
              data-size="compact"
              data-tone="primary"
              href={`data:application/json;charset=utf-8,${encodeURIComponent(bundle)}`}
              download="exosnap-support-fixture.json"
            >
              {text('Beispielpaket herunterladen', 'Download fixture bundle')}
            </a>
          </>
        }
      >
        <p>
          {text(
            'Enthält nur die sichtbaren Beispieldaten, keine Daten dieses Computers.',
            'Contains only the visible fixture data, with no data from this computer.',
          )}
        </p>
        <pre className="diag-bundle-preview">{bundle}</pre>
      </Dialog>
    </Editable>
  );
}
