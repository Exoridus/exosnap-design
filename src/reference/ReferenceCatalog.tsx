import { useEffect, useMemo, useRef, useState } from 'react';
import indexData from '../../references/native-screenshot-index.json';
import scenarioData from '../../references/scenarios.json';
import baseline from '../../references/product-baseline.json';
import { assetUrl, Badge, Button, KeyValueTable, SearchField, Select } from '../components';
import { publicSamples } from './ReferenceCompare';
import {
  getScenarioSupport,
  getScenarioTarget,
  scenarioStoryUrl,
  scenarioSupportCounts,
} from './scenarioSupport';
export { scenarioStoryUrl } from './scenarioSupport';
import './reference.css';

interface ImageRecord {
  capture: string;
  sha256: string;
  width: number;
  height: number;
  suite: string;
  page: string;
  imageType: string;
  publicFile: string | null;
}
interface Composition {
  id: string;
  key: string;
  area: string;
  productArea: string;
  scenario: string;
  appearance: string;
  accent: string;
  locale: string;
  viewport: number[];
  sourcePaths: string[];
  nativeReferences: {
    capture: string;
    presentInSuppliedNativeArchive: boolean;
    publicFile: string | null;
  }[];
}
const images = indexData.images as ImageRecord[];
const compositions = scenarioData.compositions as Composition[];
const revision = scenarioData.sourceRevision;

function LocalReference() {
  const [file, setFile] = useState<{ url: string; name: string }>();
  const [error, setError] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  useEffect(
    () => () => {
      if (file) URL.revokeObjectURL(file.url);
    },
    [file],
  );
  return (
    <div className="reference-local-preview">
      <Button onClick={() => ref.current?.click()} size="compact">
        Open local reference image
      </Button>
      <input
        ref={ref}
        hidden
        type="file"
        accept="image/png,image/jpeg,image/webp"
        onChange={(event) => {
          const next = event.target.files?.[0];
          if (!next) return;
          if (
            !['image/png', 'image/jpeg', 'image/webp'].includes(next.type) ||
            next.size > 20 * 1024 * 1024
          ) {
            setError('Choose a PNG, JPEG or WebP up to 20 MB.');
            return;
          }
          setError('');
          setFile({ url: URL.createObjectURL(next), name: next.name });
        }}
      />
      <p className="reference-method">
        Your image is read locally. It is never uploaded, added to the repository, or persisted as
        public evidence.
      </p>
      {error && <p role="alert">{error}</p>}
      {file && (
        <>
          <img src={file.url} alt={`Private local reference: ${file.name}`} />
          <Button quiet size="compact" onClick={() => setFile(undefined)}>
            Clear image
          </Button>
        </>
      )}
    </div>
  );
}

export function ReferenceCatalog() {
  const [query, setQuery] = useState('');
  const [suite, setSuite] = useState('all');
  const [availability, setAvailability] = useState('public');
  const [offset, setOffset] = useState(0);
  const [selected, setSelected] = useState(publicSamples[0].nativeCapture);
  const filtered = useMemo(
    () =>
      images.filter(
        (item) =>
          (suite === 'all' || item.suite === suite) &&
          (availability === 'all' || !!item.publicFile) &&
          `${item.capture} ${item.page} ${item.sha256}`.toLowerCase().includes(query.toLowerCase()),
      ),
    [query, suite, availability],
  );
  const current = filtered.find((item) => item.capture === selected) ?? filtered[0];
  const start = Math.min(offset, Math.max(0, filtered.length - 1));
  const items = filtered.slice(start, start + 80);
  return (
    <div className="catalog-page">
      <header className="catalog-heading">
        <span className="catalog-eyebrow">Native evidence</span>
        <h1>Reference library</h1>
        <p>
          1,496 verified capture records. Fourteen reviewed images are available here; the remaining
          captures stay private or metadata-only.
        </p>
      </header>
      <div className="reference-search-bar">
        <SearchField
          value={query}
          onChange={(value) => {
            setQuery(value);
            setOffset(0);
          }}
          placeholder="Search capture, page, state or SHA-256"
        />
        <Select
          label="Suite"
          value={suite}
          onChange={(value) => {
            setSuite(value);
            setOffset(0);
          }}
          options={[
            { value: 'all', label: 'All suites' },
            ...Array.from(new Set(images.map((item) => item.suite))).sort(),
          ]}
        />
        <Select
          label="Availability"
          value={availability}
          onChange={(value) => {
            setAvailability(value);
            setOffset(0);
          }}
          options={[
            { value: 'public', label: 'Reviewed public images' },
            { value: 'all', label: 'All metadata' },
          ]}
        />
        <span className="reference-count">{filtered.length} records</span>
      </div>
      <div className="reference-browser-grid">
        <div>
          <div className="reference-results" aria-label="Capture results">
            {items.length ? (
              items.map((item) => (
                <button
                  key={item.capture}
                  className="reference-result"
                  type="button"
                  aria-pressed={current?.capture === item.capture}
                  onClick={() => setSelected(item.capture)}
                >
                  <strong>{item.capture.split('/').at(-1)?.replace('.png', '')}</strong>
                  <small>
                    {item.page} · {item.width} × {item.height} · {item.suite}
                  </small>
                  <Badge tone={item.publicFile ? 'accent' : 'neutral'}>
                    {item.publicFile ? 'Reviewed original PNG' : 'Metadata only'}
                  </Badge>
                </button>
              ))
            ) : (
              <div className="reference-missing">No captures match these filters.</div>
            )}
          </div>
          <div className="reference-pagination">
            <Button
              size="compact"
              disabled={start === 0}
              onClick={() => setOffset(Math.max(0, start - 80))}
            >
              Previous
            </Button>
            <span>
              {filtered.length ? start + 1 : 0}–{Math.min(start + 80, filtered.length)}
            </span>
            <Button
              size="compact"
              disabled={start + 80 >= filtered.length}
              onClick={() => setOffset(start + 80)}
            >
              Next
            </Button>
          </div>
        </div>
        {current && (
          <article className="reference-detail">
            <h2>{current.page || current.suite}</h2>
            {current.publicFile ? (
              <img
                src={assetUrl(current.publicFile)}
                alt={`Original native ExoSnap capture, ${current.capture}`}
              />
            ) : (
              <div className="reference-missing">
                <strong>This native image is not redistributed</strong>
                <span>
                  Its original path, dimensions and checksum remain searchable. Public inclusion
                  requires visual and attribution review.
                </span>
                <LocalReference />
              </div>
            )}
            <KeyValueTable
              rows={[
                { label: 'Capture', value: <code>{current.capture}</code> },
                { label: 'Dimensions', value: `${current.width} × ${current.height} pixels` },
                { label: 'SHA-256', value: <code>{current.sha256}</code> },
                {
                  label: 'Capture revision',
                  value: (
                    <a
                      href={`https://github.com/Exoridus/exosnap/tree/${revision}`}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {revision.slice(0, 8)} · historical
                    </a>
                  ),
                },
                {
                  label: 'Current source',
                  value: (
                    <a href={baseline.sourceUrl} target="_blank" rel="noreferrer">
                      {baseline.version} / {baseline.sourceRevision.slice(0, 8)}
                    </a>
                  ),
                },
                {
                  label: 'Evidence',
                  value:
                    'Historical native application capture. React visual qualification is separate.',
                },
              ]}
            />
          </article>
        )}
      </div>
    </div>
  );
}

export function ScenarioCatalog() {
  const [query, setQuery] = useState('');
  const [area, setArea] = useState('all');
  const [supportFilter, setSupportFilter] = useState('all');
  const [page, setPage] = useState(0);
  const families = useMemo(() => {
    const map = new Map<string, Composition[]>();
    for (const item of compositions) {
      const key = `${item.area}/${item.scenario}`;
      map.set(key, [...(map.get(key) ?? []), item]);
    }
    return Array.from(map.values());
  }, []);
  const filtered = families.filter(
    (items) =>
      (area === 'all' || items[0].productArea === area) &&
      (supportFilter === 'all' || getScenarioSupport(items[0]).support === supportFilter) &&
      `${items[0].scenario} ${items[0].productArea} ${items.flatMap((item) => item.sourcePaths).join(' ')}`
        .toLowerCase()
        .includes(query.toLowerCase()),
  );
  const start = Math.min(page * 25, Math.max(0, filtered.length - 1));
  return (
    <div className="catalog-page">
      <header className="catalog-heading">
        <span className="catalog-eyebrow">Source coverage</span>
        <h1>Scenario catalog</h1>
        <p>
          219 scenario families organize 614 prepared compositions. The registered application
          ledger contains 171 scenarios. These counts measure reference data, not implemented or
          visually accepted screens.
        </p>
        <p>
          {scenarioSupportCounts.familiesWithLocalPreset} families have an explicit local preset;{' '}
          {scenarioSupportCounts.referenceOnlyFamilies} are reference-only. Every local preset is a
          partial prototype. Unsupported states offer a labelled related fixture and never pass
          their unknown state name to the simulator.
        </p>
      </header>
      <div className="reference-search-bar">
        <SearchField
          value={query}
          onChange={(value) => {
            setQuery(value);
            setPage(0);
          }}
          placeholder="Search state, family or QML source"
        />
        <Select
          label="Product area"
          value={area}
          onChange={(value) => {
            setArea(value);
            setPage(0);
          }}
          options={[
            { value: 'all', label: 'All areas' },
            ...Array.from(new Set(compositions.map((item) => item.productArea))).sort(),
          ]}
        />
        <span className="reference-count">{filtered.length} families</span>
        <Select
          label="Simulation support"
          value={supportFilter}
          onChange={(value) => {
            setSupportFilter(value);
            setPage(0);
          }}
          options={[
            { value: 'all', label: 'All support levels' },
            { value: 'local-preset', label: 'Local preset · partial prototype' },
            { value: 'reference-only', label: 'Reference-only state' },
          ]}
        />
      </div>
      <div className="scenario-table-scroll">
        <table className="scenario-table">
          <thead>
            <tr>
              <th>Scenario</th>
              <th>Reference configurations</th>
              <th>Native evidence</th>
              <th>Preview</th>
            </tr>
          </thead>
          <tbody>
            {filtered.slice(start, start + 25).map((items) => {
              const first = items[0];
              const support = getScenarioSupport(first);
              const target = getScenarioTarget(first);
              const href = scenarioStoryUrl(first);
              const captures = new Set(
                items.flatMap((item) =>
                  item.nativeReferences
                    .filter((ref) => ref.presentInSuppliedNativeArchive)
                    .map((ref) => ref.capture),
                ),
              );
              const sources = [...new Set(items.flatMap((item) => item.sourcePaths))];
              return (
                <tr key={`${first.area}/${first.scenario}`}>
                  <td>
                    <strong>{first.scenario}</strong>
                    <small>{first.productArea}</small>
                    <details>
                      <summary>Source traceability</summary>
                      <div className="scenario-detail">
                        {sources.map((source) => (
                          <a
                            key={source}
                            href={`https://github.com/Exoridus/exosnap/blob/${revision}/${source}`}
                            target="_blank"
                            rel="noreferrer"
                          >
                            <code>{source}</code>
                          </a>
                        ))}
                        <span>
                          All rows retain source-definition hashes in references/scenarios.json.
                        </span>
                      </div>
                    </details>
                  </td>
                  <td>
                    {items.length} compositions
                    <small>
                      {Array.from(new Set(items.map((item) => item.appearance))).join(' / ')} ·{' '}
                      {Array.from(new Set(items.map((item) => item.locale.toUpperCase()))).join(
                        ' / ',
                      )}
                    </small>
                    <small>
                      {Array.from(new Set(items.map((item) => item.viewport.join(' × ')))).join(
                        ', ',
                      )}
                    </small>
                  </td>
                  <td>
                    <Badge tone={captures.size ? 'accent' : 'warning'}>
                      {captures.size ? `${captures.size} matched captures` : 'Source-derived only'}
                    </Badge>
                    <small>Web fidelity not qualified</small>
                  </td>
                  <td>
                    <Badge tone={support.support === 'local-preset' ? 'accent' : 'neutral'}>
                      {support.support === 'local-preset'
                        ? 'Local preset · partial'
                        : 'Reference-only state'}
                    </Badge>
                    {href && target && (
                      <a href={href} target="_top">
                        {support.support === 'local-preset'
                          ? 'Open preset'
                          : 'Open related baseline'}
                        : {target.label} ↗
                      </a>
                    )}
                    <small>{support.explanation}</small>
                    {target && (
                      <small>
                        Target: <code>{target.scenario}</code>
                      </small>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <div className="reference-pagination">
        <Button size="compact" disabled={page === 0} onClick={() => setPage(Math.max(0, page - 1))}>
          Previous
        </Button>
        <span>
          {filtered.length ? start + 1 : 0}–{Math.min(start + 25, filtered.length)} of{' '}
          {filtered.length}
        </span>
        <Button
          size="compact"
          disabled={start + 25 >= filtered.length}
          onClick={() => setPage(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
