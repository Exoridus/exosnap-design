import { useState } from 'react';
import type { Meta, StoryObj } from '@storybook/react-vite';
import { useArgs } from 'storybook/preview-api';
import { fn } from 'storybook/test';
import { LedgerCard, type LedgerCardProps } from './LedgerCard';
import { createLedgerSession, ledgerRows } from '../mocks/ledger';
import { useTheme } from '../tokens/theme';
import { eventArg, familyParameters, Playground, sourceParameters } from './playgroundShared';

const active = ledgerRows(createLedgerSession('diagnostics-ledger'), 'en')[0];
const settled = ledgerRows(createLedgerSession('diagnostics-ledger-stopped'), 'en')[0];
const meta = {
  title: 'Components/Ledger card',
  component: LedgerCard,
  tags: ['autodocs'],
  parameters: familyParameters(
    'A source-backed ExoLedgerCard for retained session evidence. The caller supplies already-formatted measurements and text; the card owns disclosure and action semantics. Local examples are synthetic.',
  ),
  args: {
    ...active,
    expanded: false,
    onExpandedChange: fn(),
    onShowInLog: fn(),
    onOpenAt: fn(),
    onAssistedFix: fn(),
  },
  argTypes: {
    active: { control: 'boolean' },
    expanded: { control: 'boolean' },
    count: { control: { type: 'number', min: 1, step: 1 } },
    occurrences: { control: 'object' },
    defaultExpanded: { control: false },
    style: { control: false },
    className: { control: false },
    onExpandedChange: eventArg,
    onShowInLog: eventArg,
    onOpenAt: eventArg,
    onAssistedFix: eventArg,
  },
} satisfies Meta<typeof LedgerCard>;
export default meta;
type Story = StoryObj<typeof meta>;

function Example({
  args,
  onExpandedChange,
}: {
  args: LedgerCardProps;
  onExpandedChange: (expanded: boolean) => void;
}) {
  const [lastAction, setLastAction] = useState('No action requested.');
  const { locale } = useTheme();
  const current = ledgerRows(createLedgerSession('diagnostics-ledger'), locale)[0];
  const previous = ledgerRows(createLedgerSession('diagnostics-ledger-stopped'), locale)[0];
  return (
    <Playground
      title="Session ledger entry"
      description="Expand evidence, open an occurrence, inspect its log and request an assisted action."
      sources={['ExoLedgerCard.qml']}
      notes="The caller supplies localized fragments. Locale changes the surrounding words, while Controls retain the exact text entered. Actions are reported below and in the Actions panel."
      states={[
        {
          label: 'Active · collapsed',
          content: <LedgerCard {...current} expanded={false} style={{ width: '100%' }} />,
        },
        {
          label: 'Settled · collapsed',
          content: <LedgerCard {...previous} expanded={false} style={{ width: '100%' }} />,
        },
        {
          label: 'Settled · expanded',
          content: <LedgerCard {...previous} expanded style={{ width: '100%' }} />,
        },
      ]}
    >
      <LedgerCard
        {...args}
        style={{ width: '100%', ...args.style }}
        onExpandedChange={(expanded) => {
          args.onExpandedChange?.(expanded);
          onExpandedChange(expanded);
        }}
        onOpenAt={(startMs) => {
          args.onOpenAt?.(startMs);
          setLastAction(`Open Editor at ${startMs} ms`);
        }}
        onShowInLog={(entryId) => {
          args.onShowInLog?.(entryId);
          setLastAction(`Show in log: ${entryId}`);
        }}
        onAssistedFix={(fixId) => {
          args.onAssistedFix?.(fixId);
          setLastAction(`Assisted action: ${fixId}`);
        }}
      />
      <p role="status" className="catalog-prose">
        {lastAction}
      </p>
    </Playground>
  );
}

export const Live: Story = {
  parameters: sourceParameters(
    ['ExoLedgerCard.qml'],
    'The collapsed row is 44 px. Space toggles disclosure, Enter does not. Active state fills warningSurface; a settled expanded card retains the plain surface and warning border. Evidence measurements are caller-owned.',
  ),
  render: function Render(args) {
    const [, updateArgs] = useArgs<LedgerCardProps>();
    return <Example args={args} onExpandedChange={(expanded) => updateArgs({ expanded })} />;
  },
};
export const ActiveEvidence: Story = { ...Live, args: { expanded: true } };
export const SettledEvidence: Story = {
  ...Live,
  args: {
    ...settled,
    expanded: true,
    onExpandedChange: fn(),
    onShowInLog: fn(),
    onOpenAt: fn(),
    onAssistedFix: fn(),
  },
};
