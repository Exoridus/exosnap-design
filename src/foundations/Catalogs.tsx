import { useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import inventory from '../../references/source-inventory.json';
import assets from '../../references/assets.json';
import componentCoverage from '../../references/component-coverage.json';
import {
  assetUrl,
  Badge,
  Brand,
  Button,
  Card,
  Icon,
  KeyValueTable,
  SearchField,
  Select,
  Slider,
  Switch,
  type BrandState,
} from '../components';
import { brandFrameCount } from '../components/Brand';
import { ThemeProvider, tokens, useTheme, type Accent, type Theme } from '../tokens/theme';
import './catalogs.css';

const baseline = 'cee33654a26bb10e3ad020e62f75e2c4756d337b';
const qmlBase = `https://github.com/Exoridus/exosnap/blob/${baseline}/app/quick/ExoSnap/Quick/`;
export function SourceNote({ files, children }: { files: string[]; children?: ReactNode }) {
  return (
    <footer className="catalog-source">
      <span>Native source</span>
      {files.map((file) => (
        <a key={file} href={`${qmlBase}${file}`} target="_blank" rel="noreferrer">
          {file}
        </a>
      ))}
      {children && <small>{children}</small>}
    </footer>
  );
}
export function CatalogPage({
  title,
  eyebrow = 'Foundations',
  description,
  children,
}: {
  title: string;
  eyebrow?: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <main className="catalog-page">
      <header className="catalog-heading">
        <span className="catalog-eyebrow">{eyebrow}</span>
        <h1>{title}</h1>
        <p>{description}</p>
      </header>
      {children}
    </main>
  );
}

export function WelcomeCatalog() {
  return (
    <CatalogPage
      title="ExoSnap Design"
      eyebrow="The native design workbench"
      description="One component system for a compact recording workspace. Explore source-backed foundations, interactive controls, native window simulations and editable experiments."
    >
      <div className="catalog-intro-band">
        <Brand size={26} typeSize={22} />
        <span className="exo-spacer" />
        <Badge tone="accent">Baseline 0.11.0</Badge>
        <code>{baseline.slice(0, 8)}</code>
      </div>
      <div className="catalog-counts">
        {[
          ['145', 'Native QML items', 'A source map for every catalogued component.'],
          ['59', 'Original glyphs', 'Exact paths extracted from ExoGlyph.qml.'],
          ['614', 'Reference compositions', 'Organized into 219 scenario families.'],
          ['14', 'Reviewed native images', 'Original captures for qualitative comparison.'],
        ].map(([value, label, description]) => (
          <div key={label}>
            <span className="catalog-count-value">{value}</span>
            <h2>{label}</h2>
            <p>{description}</p>
          </div>
        ))}
      </div>
      <div className="catalog-two-columns">
        <Card title="Explore the system" subtitle="Use the Storybook sidebar and global controls.">
          <ol className="catalog-steps">
            <li>
              <strong>Set the environment.</strong>
              <span>Appearance, accent, locale and desktop viewport remain independent.</span>
            </li>
            <li>
              <strong>Exercise a real component.</strong>
              <span>Controls and simulated workflows respond to keyboard and pointer input.</span>
            </li>
            <li>
              <strong>Inspect and compare.</strong>
              <span>
                Edit an opted-in instance, then compare the rendered result with native evidence.
              </span>
            </li>
          </ol>
        </Card>
        <Card
          title="Evidence has a clear status"
          subtitle="Reference coverage and implementation coverage are separate."
        >
          <p className="catalog-prose">
            The supplied package is pinned to ExoSnap 0.11.0. Source definitions were prepared for a
            prior design reconstruction; 614 definitions do not mean 614 accepted React screens.
          </p>
          <p className="catalog-prose">
            Native screenshots remain unchanged. Public samples exclude visible machine paths.
            Missing references can be opened locally without uploading them.
          </p>
          <div className="catalog-link-row">
            <a href="./?path=/story/reference-catalog--native-captures" target="_top">
              Browse native captures ↗
            </a>
            <a href="./?path=/story/reference-catalog--scenarios" target="_top">
              Inspect scenario coverage ↗
            </a>
          </div>
        </Card>
      </div>
      <SourceNote files={['ExoTheme.qml', 'AppShell.qml']}>
        The native production repository stays independent of this workbench.
      </SourceNote>
    </CatalogPage>
  );
}

export function ColorCatalog() {
  const { accent: globalAccent } = useTheme();
  const [accent, setAccent] = useState<Accent>(globalAccent);
  return (
    <CatalogPage
      title="Color and appearance"
      description="Semantic surfaces, text and status roles come from the native source. Appearance and accent are separate axes; fixed-dark preview surfaces retain their own palette."
    >
      <div className="catalog-toolbar">
        <Select
          label="Accent"
          value={accent}
          onChange={(value) => setAccent(value as Accent)}
          options={['aqua', 'sky', 'violet', 'magenta']}
        />
        <span className="exo-muted">Both appearances shown together</span>
      </div>
      <div className="catalog-palette-pair">
        {(['dark', 'light'] as Theme[]).map((theme) => (
          <ThemeProvider key={theme} theme={theme} accent={accent} className="catalog-palette">
            <h2>{theme === 'dark' ? 'Dark' : 'Light'}</h2>
            <div className="catalog-swatch-grid">
              {Object.entries(tokens.appearance[theme]).map(([name, color]) => (
                <div key={name} className="catalog-swatch">
                  <div style={{ background: color }} />
                  <span>{name}</span>
                  <code>{color}</code>
                </div>
              ))}
            </div>
            <div className="catalog-accent-strip">
              {(['aqua', 'sky', 'violet', 'magenta'] as Accent[]).map((name) => (
                <div
                  key={name}
                  style={{
                    background: tokens.accents[name][theme],
                    color: tokens.accents[name][theme === 'dark' ? 'darkInk' : 'lightInk'],
                  }}
                >
                  <strong>{name}</strong>
                  <code>{tokens.accents[name][theme]}</code>
                </div>
              ))}
            </div>
            <div className="catalog-inline-sample">
              <Button tone="primary">Start recording</Button>
              <Badge tone="success">Ready</Badge>
              <Badge tone="warning">Paused</Badge>
              <Badge tone="error">Recording error</Badge>
            </div>
          </ThemeProvider>
        ))}
      </div>
      <Card title="Fixed-dark preview and overlay roles">
        <div className="catalog-fixed-dark">
          <span style={{ color: tokens.fixedDark.overlayInk }}>Preview text</span>
          <span style={{ color: tokens.fixedDark.overlayInkMuted }}>Secondary detail</span>
          <span style={{ color: tokens.fixedDark.overlayAccent[accent] }}>Selected source</span>
          <span style={{ color: tokens.fixedDark.overlayError }}>Recording</span>
        </div>
        <p className="catalog-prose">
          The viewer and desktop overlays keep their contrast against captured content. Shell
          notifications can use an independently selected shell appearance.
        </p>
      </Card>
      <SourceNote files={['ExoTheme.qml']}>
        Resolved appearance values and native provenance: src/tokens/native-tokens.json.
      </SourceNote>
    </CatalogPage>
  );
}

export function TypographyCatalog() {
  return (
    <CatalogPage
      title="Typography"
      description="Hanken Grotesk carries the interface; IBM Plex Mono makes time, measurements and technical details easy to scan. Original font files and notices are bundled."
    >
      <div className="catalog-two-columns">
        <Card title="Hanken Grotesk" subtitle="Regular · Medium · SemiBold · Bold">
          <div className="catalog-type-specimen">Aufnehmen, prüfen, weiterarbeiten.</div>
          <div className="catalog-weight-row">
            {[400, 500, 600, 700].map((weight) => (
              <div key={weight} style={{ fontWeight: weight }}>
                Aa <code>{weight}</code>
              </div>
            ))}
          </div>
        </Card>
        <Card title="IBM Plex Mono" subtitle="Regular · Medium">
          <div className="catalog-type-specimen exo-mono">00:12:34.500</div>
          <div className="catalog-weight-row">
            {[400, 500].map((weight) => (
              <div className="exo-mono" key={weight} style={{ fontWeight: weight }}>
                0123 <code>{weight}</code>
              </div>
            ))}
          </div>
        </Card>
      </div>
      <section className="catalog-type-table">
        {Object.entries(tokens.typography.sizesPx).map(([role, size]) => (
          <div key={role}>
            <code>{role}</code>
            <span
              style={{
                fontSize: size,
                fontWeight: role === 'pageTitle' || role === 'sectionTitle' ? 600 : 400,
              }}
            >
              {role.startsWith('value') ? '60 fps · 12.4 MB/s' : 'A clear view of every recording'}
            </span>
            <code>{size} px</code>
          </div>
        ))}
      </section>
      <p className="catalog-prose">
        The 42 historical text-style entries are combinations of family, size and weight. They do
        not require 42 separate React text components. Font rendering can differ between Qt and a
        browser even with identical source files.
      </p>
      <SourceNote files={['ExoTheme.qml', 'ExoBrandWordmark.qml']} />
    </CatalogPage>
  );
}

export function GeometryCatalog() {
  return (
    <CatalogPage
      title="Spacing, shape and window contracts"
      description="A compact desktop UI built on explicit native metrics. Preserve the distinction between 12 px QML medium spacing and 14 px shared C++ medium spacing."
    >
      <Card title="Quick UI spacing">
        <div className="catalog-spacing">
          {[4, 8, 12, 16, 24, 32].map((value) => (
            <div key={value}>
              <span style={{ width: value * 4 }} />
              <code>{value} px</code>
            </div>
          ))}
        </div>
      </Card>
      <div className="catalog-two-columns">
        <Card title="Corner radii">
          <div className="catalog-radius-grid">
            {[6, 8, 10, 14, 999].map((value) => (
              <div key={value}>
                <span style={{ borderRadius: value }} />
                <code>{value === 999 ? 'pill' : `${value} px`}</code>
              </div>
            ))}
          </div>
        </Card>
        <Card title="Control heights">
          <div className="catalog-inline-sample">
            {(['compact', 'normal', 'large'] as const).map((size, index) => (
              <Button key={size} size={size}>
                {[30, 36, 44][index]} px
              </Button>
            ))}
          </div>
        </Card>
      </div>
      <Card title="Native geometry">
        <KeyValueTable
          rows={[
            { label: 'Minimum window', value: '860 × 700' },
            { label: 'Preferred window', value: '1280 × 720' },
            { label: 'Regular reference', value: '1280 × 800; not the preferred-window token' },
            { label: 'Title band', value: '40 px' },
            { label: 'Maximum content', value: '1160 px' },
            {
              label: 'Settings columns',
              value: 'Two columns at content width ≥ 1000 px, effective window width ≥ 1064 px',
            },
            {
              label: 'Editor panel',
              value: '300 px default, 240 px minimum, native docking threshold 1000 px',
            },
            { label: 'Setup / Updater', value: '480 × 300 decision; 480 × 176 status / updater' },
          ]}
        />
      </Card>
      <SourceNote files={['ExoTheme.qml', 'AppShell.qml', 'SettingsPage.qml', 'EditPage.qml']} />
    </CatalogPage>
  );
}

export function MotionCatalog() {
  const [active, setActive] = useState(false);
  return (
    <CatalogPage
      title="Motion and state feedback"
      description="Short transitions communicate state without delaying the recording workflow. Native durations are documented separately from browser rendering qualification."
    >
      <div className="catalog-toolbar">
        <Button tone="primary" onClick={() => setActive(!active)}>
          Toggle motion
        </Button>
        <span className="exo-muted">
          Reduced-motion preferences are respected by the workbench.
        </span>
      </div>
      <div className="catalog-two-columns">
        {[
          { name: 'Fast', duration: 90, detail: 'Switch thumb and select indicator' },
          { name: 'Medium', duration: 140, detail: 'Disclosure and group toggle' },
        ].map((item) => (
          <Card key={item.name} title={`${item.name} · ${item.duration} ms`} subtitle={item.detail}>
            <div className="catalog-motion-track">
              <span
                style={{
                  transform: `translateX(${active ? 180 : 0}px)`,
                  transitionDuration: `${item.duration}ms`,
                }}
              />
            </div>
            <code>Easing.OutCubic</code>
          </Card>
        ))}
      </div>
      <Card title="Source-specific timings">
        <KeyValueTable
          rows={[
            { label: 'Toast enter / reflow', value: '160 ms · OutCubic' },
            { label: 'Toast leave', value: '120 ms · InCubic' },
            { label: 'Toast countdown', value: '100 ms · Linear' },
            { label: 'Progress interpolation', value: '120 ms · OutQuad' },
            { label: 'Benchmark pulse', value: '280 ms per leg; 560 ms complete cycle' },
          ]}
        />
      </Card>
      <SourceNote
        files={[
          'ExoSwitch.qml',
          'ExoDisclosure.qml',
          'ExoSelect.qml',
          'OverlayNotificationToast.qml',
          'ExoProgressBar.qml',
        ]}
      />
    </CatalogPage>
  );
}

const glyphNames = assets.assets
  .filter((item) => item.path.includes('/icons/exoglyph/'))
  .map((item) => item.path.split('/').at(-1)!.replace('.svg', ''))
  .sort();
export function IconsCatalog() {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState('speaker');
  const [size, setSize] = useState('18');
  const names = glyphNames.filter((name) => name.includes(query.toLowerCase()));
  return (
    <CatalogPage
      title="Original glyphs"
      description="59 monochrome glyphs preserve the exact native QML paths. CSS masks apply semantic color while the source SVG files remain unchanged."
    >
      <div className="catalog-toolbar">
        <SearchField value={query} onChange={setQuery} placeholder="Search glyphs" />
        <Select
          label="Preview size"
          value={size}
          onChange={setSize}
          options={['16', '18', '24', '32']}
        />
        <span className="reference-count">{names.length} of 59 glyphs</span>
      </div>
      <div className="catalog-icon-detail">
        <Icon name={selected} size={36} />
        <div>
          <strong>{selected}</strong>
          <code>assets/icons/exoglyph/{selected}.svg</code>
        </div>
        <span className="exo-spacer" />
        <Badge tone="accent">Native path</Badge>
      </div>
      <div className="catalog-icon-grid">
        {names.map((name) => (
          <button
            key={name}
            type="button"
            aria-pressed={selected === name}
            onClick={() => setSelected(name)}
          >
            <Icon name={name} size={Number(size)} />
            <span>{name}</span>
          </button>
        ))}
      </div>
      {!names.length && <p className="catalog-prose">No glyphs match this search.</p>}
      <SourceNote files={['ExoGlyph.qml']}>
        Source viewBox 18 × 18. Most glyphs use 1.5 px source strokes; filled glyphs retain their
        source fill semantics.
      </SourceNote>
    </CatalogPage>
  );
}

function SyntheticController() {
  const [pressed, setPressed] = useState(false);
  return (
    <div className="catalog-controller">
      <svg viewBox="0 0 300 120" role="img" aria-label="Synthetic generic controller illustration">
        <rect
          x="15"
          y="16"
          width="270"
          height="90"
          rx="32"
          fill="var(--exo-surface-raised)"
          stroke="var(--exo-line-strong)"
        />
        <path
          d="M64 42v38M45 61h38"
          stroke="var(--exo-text-muted)"
          strokeWidth="13"
          strokeLinecap="round"
        />
        <circle
          cx="229"
          cy="61"
          r="14"
          fill={pressed ? 'var(--exo-accent)' : 'var(--exo-surface-hover)'}
          stroke="var(--exo-text-muted)"
        />
        <text
          x="229"
          y="65"
          textAnchor="middle"
          fill={pressed ? 'var(--exo-accent-ink)' : 'var(--exo-text)'}
          fontSize="12"
        >
          A
        </text>
        <rect x="130" y="56" width="16" height="6" rx="3" fill="var(--exo-text-dim)" />
        <rect x="155" y="56" width="16" height="6" rx="3" fill="var(--exo-text-dim)" />
      </svg>
      <Switch label="Synthetic button state" checked={pressed} onChange={setPressed} />
    </div>
  );
}

export function BrandCatalog() {
  const marks = assets.assets.filter((item) => item.path.includes('/brand/marks/'));
  const [state, setState] = useState<BrandState>('recording');
  const [size, setSize] = useState(36);
  const [density, setDensity] = useState(1);
  const [animated, setAnimated] = useState(true);
  const [frame, setFrame] = useState(0);
  return (
    <CatalogPage
      title="Brand and visual assets"
      description="Original marks remain unchanged source assets. State variants communicate ready, recording, paused, processing, success and error states."
    >
      <div className="catalog-two-columns">
        <Card
          title="Live native asset"
          subtitle="Original geometry, current semantic palette, native optical sizing"
        >
          <div className="component-playground">
            <Brand
              state={state}
              size={size}
              typeSize={28}
              devicePixelRatio={density}
              animate={animated}
              frame={animated ? undefined : frame}
            />
          </div>
          <p className="catalog-prose">
            Recording has six frames and processing has four, at the native 250 ms cadence.
            Reduced-motion preferences stop automatic animation. Forced frames remain inspectable.
          </p>
        </Card>
        <Card title="Mark controls">
          <div className="exo-stack">
            <Select
              label="Mark state"
              value={state}
              onChange={(value) => {
                setState(value as BrandState);
                setFrame(0);
              }}
              options={['idle', 'recording', 'processing', 'paused', 'saved', 'warning', 'error']}
            />
            <Select
              label="Device pixel ratio"
              value={String(density)}
              onChange={(value) => setDensity(Number(value))}
              options={['1', '1.5', '2', '3']}
            />
            <Slider label="Logical mark size" min={16} max={72} value={size} onChange={setSize} />
            <Switch label="Animate mark" checked={animated} onChange={setAnimated} />
            {!animated && (
              <Slider
                label="Native mark frame"
                min={0}
                max={brandFrameCount(state) - 1}
                value={frame}
                onChange={setFrame}
              />
            )}
          </div>
        </Card>
      </div>
      <div className="catalog-brand-board">
        {marks.map((item) => {
          const name = item.path.split('/').at(-1)!.replace('.svg', '');
          return (
            <div key={name}>
              <img
                src={assetUrl(item.path.replace('public/', ''))}
                alt={`Original ExoSnap ${name} mark`}
              />
              <code>{name}</code>
            </div>
          );
        })}
      </div>
      <div className="catalog-two-columns">
        <Card title="Optical behavior" subtitle="Source-defined Small, Medium and Large profiles">
          <p className="catalog-prose">
            The idle center uses the error color, while its rings use the chosen accent. Wordmark
            letters are original Hanken Grotesk SemiBold outlines. Native optical profiles adjust
            circle strokes and the outer ring opacity.
          </p>
          <SourceNote files={['ExoBrandMark.qml', 'ExoBrandWordmark.qml']} />
        </Card>
        <Card
          title="Controller artwork boundary"
          subtitle="Original controller illustrations are not redistributed."
        >
          <p className="catalog-prose">
            The supplied controller files have pinned native provenance but no separate
            asset-specific attribution record. This teaching example uses a new, minimal geometric
            illustration.
          </p>
          <SyntheticController />
          <Badge>Code-drawn replacement · not a native controller asset</Badge>
        </Card>
      </div>
    </CatalogPage>
  );
}

export function SourceCatalog() {
  const [query, setQuery] = useState('');
  const [group, setGroup] = useState('all');
  const coverage = useMemo(
    () => new Map(componentCoverage.components.map((item) => [item.nativeName, item])),
    [],
  );
  const entries = inventory.components.filter(
    (item) =>
      (group === 'all' || item.group === group) &&
      `${item.name} ${item.sourcePath} ${item.role}`.toLowerCase().includes(query.toLowerCase()),
  );
  return (
    <CatalogPage
      title="Component source map"
      description="All 145 catalogued native QML items have a stable source identity. Implementation status below records the current reusable React counterpart; it does not imply visual equivalence."
    >
      <div className="catalog-toolbar">
        <SearchField
          value={query}
          onChange={setQuery}
          placeholder="Search component, role or QML path"
        />
        <Select
          label="Family"
          value={group}
          onChange={setGroup}
          options={[
            { value: 'all', label: 'All families' },
            ...Array.from(new Set(inventory.components.map((item) => item.group))).sort(),
          ]}
        />
        <span className="reference-count">{entries.length} components</span>
      </div>
      <div className="catalog-source-table">
        <table>
          <thead>
            <tr>
              <th>Native component</th>
              <th>React mapping</th>
              <th>Source</th>
            </tr>
          </thead>
          <tbody>
            {entries.map((item) => {
              const status = coverage.get(item.name);
              return (
                <tr key={item.id}>
                  <td>
                    <strong>{item.name}</strong>
                    <small>
                      {item.group} · {item.role}
                    </small>
                  </td>
                  <td>
                    <Badge
                      tone={
                        status?.status === 'implemented' || status?.status === 'composed'
                          ? 'accent'
                          : 'neutral'
                      }
                    >
                      {status?.status ?? 'notimplemented'}
                    </Badge>
                    <small>{status?.reactExport || 'Catalogued source only'}</small>
                  </td>
                  <td>
                    <a href={item.sourceUrl} target="_blank" rel="noreferrer">
                      <code>{item.sourcePath}</code>
                    </a>
                    <small>
                      {item.properties.length} properties · {item.dependencies.length} dependencies
                    </small>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </CatalogPage>
  );
}

export const catalogCanvasStyle: CSSProperties = { minHeight: '100vh' };
