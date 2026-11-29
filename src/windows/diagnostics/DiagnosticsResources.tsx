import { Editable } from '../../inspector/Editable';
import { useText } from '../../locales';
import { DiagnosticsSectionHeader } from './DiagnosticsPrimitives';

export interface ResourceMetric {
  label: string;
  available: boolean;
  value?: string;
  reason?: string;
}
export interface ResourceOwner {
  identity: string;
  metrics: ResourceMetric[];
}
export interface ResourceGroup {
  title: string;
  rows: ResourceOwner[];
}

export function DiagnosticsResourcesCard({ groups }: { groups: ResourceGroup[] }) {
  const text = useText();
  if (!groups.some((group) => group.rows.length)) return null;
  return (
    <Editable
      id="diagnostics.audio"
      name="DiagnosticsResourcesCard"
      source="app/quick/ExoSnap/Quick/DiagnosticsResourcesCard.qml"
      container
    >
      <section className="diag-resources" aria-label={text('Audioressourcen', 'Audio resources')}>
        <DiagnosticsSectionHeader title={text('Audioressourcen', 'Audio resources')} />
        <p>
          {text(
            'Die kumulierte Verarbeitungszeit wird pro Besitzer erfasst. Gemeinsam genutzte Aufnahme- und Verarbeitungsarbeit wird einmal gezählt, nicht einmal pro Route.',
            'Elapsed processing time is cumulative per owner. Shared capture and processing work is counted once, not once per route.',
          )}
        </p>
        {groups
          .filter((group) => group.rows.length)
          .map((group) => (
            <div className="diag-resource-group" key={group.title}>
              <h3>{group.title}</h3>
              {group.rows.map((row) => (
                <div className="diag-resource-owner" key={row.identity}>
                  <strong>{row.identity}</strong>
                  {row.metrics.map((metric) => (
                    <div
                      className="diag-resource-metric"
                      key={metric.label}
                      data-available={metric.available}
                    >
                      <div>
                        <span>{metric.label}</span>
                        <code>
                          {metric.available ? metric.value : text('Nicht gemessen', 'Not measured')}
                        </code>
                      </div>
                      {!metric.available && metric.reason && <small>{metric.reason}</small>}
                    </div>
                  ))}
                </div>
              ))}
            </div>
          ))}
      </section>
    </Editable>
  );
}
