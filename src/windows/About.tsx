import { useState, type ReactNode } from 'react';
import { Badge, Brand, Button, Icon } from '../components';
import { Editable } from '../inspector/Editable';
import { useText } from '../locales';
import baseline from '../../references/product-baseline.json';
import './about.css';

export interface AboutMetadata {
  version: string;
  commit: string;
  built: string;
  install: string;
  channel: string;
  author: string;
  unofficial?: boolean;
  debug?: boolean;
  dirty?: boolean;
}

/** AboutInfo owns binary metadata in native. Unknown binary facts stay unknown here. */
export function AboutMetadataRow({
  label,
  value,
  href,
}: {
  label: string;
  value: ReactNode;
  href?: string;
}) {
  return (
    <div className="about-metadata-row">
      <dt>{label}</dt>
      <dd>
        {href ? (
          <a href={href} target="_blank" rel="noreferrer">
            {value}
          </a>
        ) : (
          value
        )}
      </dd>
    </div>
  );
}

export function About({
  scenario = 'default',
  metadata,
}: {
  scenario?: string;
  metadata?: Partial<AboutMetadata>;
}) {
  const text = useText();
  const info: AboutMetadata = {
    version: baseline.version,
    commit: baseline.sourceRevision,
    built: text('Nicht verfügbar', 'Unavailable'),
    install:
      scenario === 'about-managed' ? text('Extern verwaltet', 'Externally managed') : 'Portable',
    channel: 'Stable',
    author: 'Exoridus',
    unofficial:
      scenario === 'about-unofficial' ||
      scenario === 'about-debug' ||
      scenario === 'about-dirty-source',
    debug: scenario === 'about-debug',
    dirty: scenario === 'about-dirty-source',
    ...metadata,
  };
  const [copying, setCopying] = useState(false);
  const [status, setStatus] = useState('');
  const [fallback, setFallback] = useState('');
  const copyDetails = async () => {
    const details = [
      'ExoSnap — browser reference fixture',
      `Version: ${info.version}`,
      `Commit: ${info.commit}`,
      `Build time: ${info.built}`,
      `Install mode: ${info.install}`,
      `Update channel: ${info.channel}`,
      `Unofficial build fixture: ${info.unofficial ? 'yes' : 'no'}`,
      `Debug build fixture: ${info.debug ? 'yes' : 'no'}`,
      `Dirty source tree fixture: ${info.dirty ? 'yes' : 'no'}`,
      'Executable SHA-256: unavailable (browser simulation)',
    ].join('\n');
    setCopying(true);
    setStatus('');
    setFallback('');
    try {
      if (!navigator.clipboard?.writeText) throw new Error('Clipboard unavailable');
      await navigator.clipboard.writeText(details);
      setStatus(
        text(
          'Details ohne Prüfsumme einer Programmdatei kopiert.',
          'Details copied without an executable checksum.',
        ),
      );
    } catch {
      setFallback(details);
      setStatus(
        text(
          'Zwischenablage nicht verfügbar. Details unten auswählen und kopieren.',
          'Clipboard unavailable. Select and copy the details below.',
        ),
      );
    } finally {
      setCopying(false);
    }
  };
  return (
    <Editable
      id="about.root"
      name="AboutPage"
      source="app/quick/ExoSnap/Quick/AboutPage.qml"
      container
      className="about-native-page exo-scroll"
    >
      <div className="about-native-content">
        <section className="about-native-card" aria-label={text('Über ExoSnap', 'About ExoSnap')}>
          <header className="about-native-header">
            <Brand size={48} wordmark={false} />
            <div>
              <Brand size={0} typeSize={28} />
              <p>
                {text(
                  `Version ${info.version} · für Windows`,
                  `Version ${info.version} · for Windows`,
                )}
              </p>
            </div>
          </header>
          <p className="about-description">
            {text(
              'Ein übersichtlicher Bildschirmrecorder mit Vorschau, leistungsfähiger GPU-Pipeline, mehrspuriger Audioweiterleitung und Diagnose bei Bedarf.',
              'A calm, preview-first screen recorder with a high-performance GPU pipeline, multi-track audio routing, and diagnostics when you need them.',
            )}
          </p>
          <dl className="about-metadata">
            <AboutMetadataRow label="Version" value={info.version} />
            <AboutMetadataRow
              label="Commit"
              value={info.commit.slice(0, 8)}
              href={`https://github.com/Exoridus/exosnap/commit/${info.commit}`}
            />
            <AboutMetadataRow label={text('Erstellt', 'Built')} value={info.built} />
            <AboutMetadataRow label={text('Installation', 'Install')} value={info.install} />
            <AboutMetadataRow label={text('Kanal', 'Channel')} value={info.channel} />
            <AboutMetadataRow
              label={text('Autor', 'Author')}
              value={info.author}
              href="https://github.com/Exoridus"
            />
          </dl>
          {(info.unofficial || info.debug || info.dirty) && (
            <div className="about-build-badges">
              {info.unofficial && (
                <Badge tone="warning">{text('Inoffizieller Build', 'Unofficial build')}</Badge>
              )}
              {info.debug && <Badge tone="warning">Debug build</Badge>}
              {info.dirty && (
                <Badge tone="warning">{text('Geänderter Quellbaum', 'Dirty source tree')}</Badge>
              )}
            </div>
          )}
          <div className="about-native-actions">
            <a
              className="exo-button"
              href="https://github.com/Exoridus/exosnap"
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="external-link" size={14} />
              GitHub
            </a>
            <Button icon="copy" disabled={copying} onClick={() => void copyDetails()}>
              {copying
                ? text('Wird kopiert…', 'Copying…')
                : text('Details kopieren', 'Copy details')}
            </Button>
            <a
              className="exo-button"
              href="https://github.com/Exoridus/exosnap/releases"
              target="_blank"
              rel="noreferrer"
            >
              <Icon name="external-link" size={14} />
              {text('Release-Informationen', 'Release notes')}
            </a>
          </div>
          {status && (
            <p className="about-copy-status" role="status">
              {status}
            </p>
          )}
          {fallback && (
            <textarea
              aria-label={text('Details zum Kopieren', 'Details to copy')}
              className="about-copy-fallback"
              readOnly
              value={fallback}
              onFocus={(event) => event.currentTarget.select()}
            />
          )}
        </section>
      </div>
    </Editable>
  );
}
