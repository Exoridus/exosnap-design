import type { ReactNode } from 'react';
import { Card } from './index';
import { CatalogPage, SourceNote } from '../foundations/Catalogs';
import '../foundations/catalogs.css';

const sourceBase =
  'https://github.com/Exoridus/exosnap/blob/69a17774178de752f59305330ba05a3a8ec08a8a/app/quick/ExoSnap/Quick/';

export const eventArg = {
  control: false,
  description: 'Callback recorded in Actions.',
  table: { category: 'Events' },
} as const;

export function familyParameters(description: string) {
  return {
    layout: 'fullscreen',
    controls: { expanded: true, sort: 'requiredFirst' },
    docs: {
      description: {
        component: `${description}\n\nControls edit the real shared component. Controlled values synchronize with canvas interactions; event args are recorded in Actions. Theme, accent and locale use the global toolbar. Native visual fidelity remains unqualified.`,
      },
    },
  };
}

export function sourceParameters(files: string[], description: string) {
  return {
    docs: {
      description: {
        story: `${description}\n\nNative source: ${files.map((file) => `[${file}](${sourceBase}${file})`).join(', ')}.`,
      },
    },
  };
}

export function Playground({
  title,
  description,
  sources,
  notes,
  children,
  states,
}: {
  title: string;
  description: string;
  sources: string[];
  notes?: ReactNode;
  children: ReactNode;
  states?: { label: string; content: ReactNode }[];
}) {
  return (
    <CatalogPage title={title} eyebrow="Component playground" description={description}>
      <p className="catalog-prose">
        Use <strong>Controls</strong> to change the props. Controlled values synchronize with the
        live component. Stories with event args record callbacks in <strong>Actions</strong>.
      </p>
      <section aria-label="Live component" className="exo-stack" style={{ marginTop: 24 }}>
        <h2 style={{ fontSize: 16, margin: 0 }}>Live component</h2>
        <Card>
          <div data-testid="live-component" className="exo-stack">
            {children}
          </div>
        </Card>
      </section>
      {states && (
        <section aria-label="Fixed state comparison" style={{ marginTop: 28 }}>
          <h2 style={{ fontSize: 16, marginBottom: 8 }}>State comparison</h2>
          <p className="catalog-prose">
            Fixed comparison samples. Use the live component above for keyboard and pointer
            interaction.
          </p>
          <div className="component-specimens">
            {states.map((state) => (
              <Card key={state.label} title={state.label}>
                <div inert>{state.content}</div>
              </Card>
            ))}
          </div>
        </section>
      )}
      <SourceNote files={sources}>{notes}</SourceNote>
    </CatalogPage>
  );
}
