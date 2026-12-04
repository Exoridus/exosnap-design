import { DESIGN_FORMAT, DESIGN_VERSION, type DesignDocument, type EditableMetadata } from './types';
import { isEditableComponent, validateComponentProps } from './componentProps';
import { DEVELOPMENT_REFERENCE, developmentScenario } from '../targets/developmentReference';
import {
  COMPONENT_STYLE_SELECTORS,
  hasComponentStyleTarget,
  splitComponentStyles,
} from './componentStyles';
export const BASELINE = 'cee33654a26bb10e3ad020e62f75e2c4756d337b';
export const LEGACY_BASELINE = '69a17774178de752f59305330ba05a3a8ec08a8a';
export const STYLE_KEYS = [
  'width',
  'height',
  'minWidth',
  'minHeight',
  'maxWidth',
  'maxHeight',
  'padding',
  'paddingTop',
  'paddingRight',
  'paddingBottom',
  'paddingLeft',
  'margin',
  'marginTop',
  'marginRight',
  'marginBottom',
  'marginLeft',
  'gap',
  'rowGap',
  'columnGap',
  'display',
  'flexDirection',
  'flexWrap',
  'flexGrow',
  'flexShrink',
  'flexBasis',
  'alignItems',
  'alignSelf',
  'alignContent',
  'justifyContent',
  'justifySelf',
  'order',
  'gridTemplateColumns',
  'gridTemplateRows',
  'gridColumn',
  'gridRow',
  'fontSize',
  'fontWeight',
  'fontFamily',
  'lineHeight',
  'letterSpacing',
  'textAlign',
  'textTransform',
  'whiteSpace',
  'overflowWrap',
  'wordBreak',
  'textOverflow',
  'color',
  'background',
  'backgroundColor',
  'border',
  'borderWidth',
  'borderStyle',
  'borderColor',
  'borderRadius',
  'opacity',
  'overflow',
  'boxSizing',
  'position',
  'left',
  'top',
] as const;
export const TOKEN_NAMES = [
  'background',
  'surface',
  'surface-raised',
  'surface-hover',
  'line',
  'line-strong',
  'text',
  'text-secondary',
  'text-muted',
  'text-dim',
  'success',
  'warning',
  'error',
  'success-ink',
  'warning-ink',
  'error-ink',
  'warning-surface',
  'error-surface',
  'overlay-scrim',
  'paused',
  'success-text',
  'warning-text',
  'error-text',
  'accent',
  'accent-ink',
  'radius-xs',
  'radius-sm',
  'radius-md',
  'radius-lg',
  'space-xs',
  'space-sm',
  'space-md',
  'space-lg',
  'space-xl',
  'space-2xl',
  'control-height',
] as const;
const idPattern = /^[a-zA-Z0-9][a-zA-Z0-9._:/-]{0,159}$/;
const safeObject = (value: unknown): value is Record<string, unknown> =>
  value !== null &&
  typeof value === 'object' &&
  !Array.isArray(value) &&
  Object.keys(value).every((key) => !['__proto__', 'constructor', 'prototype'].includes(key));
function assert(value: unknown, message: string): asserts value {
  if (!value) throw new Error(message);
}
function keys(value: Record<string, unknown>, allowed: string[]) {
  assert(
    Object.keys(value).every((key) => allowed.includes(key)),
    'Unsupported document property.',
  );
}
function identifier(value: unknown) {
  assert(typeof value === 'string' && idPattern.test(value), 'Invalid stable element identifier.');
}
export function validStyleValue(key: string, value: unknown): boolean {
  if (!(STYLE_KEYS as readonly string[]).includes(key)) return false;
  const numericProperties =
    /^(width|height|minWidth|minHeight|maxWidth|maxHeight|padding.*|margin.*|gap|rowGap|columnGap|flexGrow|flexShrink|flexBasis|order|gridColumn|gridRow|fontSize|fontWeight|lineHeight|letterSpacing|borderWidth|borderRadius|opacity|left|top)$/;
  if (typeof value === 'number')
    return (
      numericProperties.test(key) &&
      Number.isFinite(value) &&
      Math.abs(value) <= 8192 &&
      (value >= 0 || /^(margin.*|order|letterSpacing|left|top)$/.test(key)) &&
      (key !== 'opacity' || (value >= 0 && value <= 1))
    );
  if (typeof value !== 'string' || value.length > 200 || !value.trim()) return false;
  if (/url\s*\(|javascript|expression|@|[;{}<>\\]|\/\*/i.test(value)) return false;
  if (key === 'position') return ['relative', 'static', 'absolute'].includes(value);
  const refs = [...value.matchAll(/var\(([^)]+)\)/g)];
  if (
    value.includes('var(') &&
    (refs.length === 0 ||
      refs.some(
        (match) =>
          !(TOKEN_NAMES as readonly string[]).some((token) => match[1] === `--exo-${token}`),
      ))
  )
    return false;
  if (key === 'opacity' && !(Number(value) >= 0 && Number(value) <= 1)) return false;
  if (!/^[\w\s#.,%()+/'"-]+$/.test(value)) return false;
  const property = key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`);
  if (typeof CSS !== 'undefined' && typeof CSS.supports === 'function')
    return CSS.supports(property, value);
  if (typeof document !== 'undefined') {
    const probe = document.createElement('span').style;
    probe.setProperty(property, value);
    return probe.getPropertyValue(property) !== '';
  }
  if (/color|background/i.test(key))
    return /^(#[\da-f]{3,4}|#[\da-f]{6}|#[\da-f]{8}|transparent|currentColor|inherit|var\([^)]+\)|(?:rgb|hsl)a?\([\d\s,.%/]+\))$/i.test(
      value,
    );
  return (
    !numericProperties.test(key) ||
    /^-?[\d.]+(?:px|rem|em|%|vw|vh|fr)?$/.test(value) ||
    /^(auto|none|normal|min-content|max-content|fit-content|inherit|initial|unset)$/.test(value) ||
    /^(var|calc|min|max|clamp)\(.+\)$/.test(value)
  );
}
export function createDocument(
  storyId: string,
  globals: Partial<DesignDocument['globals']> | Record<string, unknown> = {},
): DesignDocument {
  return {
    format: DESIGN_FORMAT,
    version: DESIGN_VERSION,
    componentVersion: '1',
    name: 'Untitled experiment',
    storyId,
    baseline: BASELINE,
    ...(storyId === 'design-lab-compositions--workshop'
      ? { composition: 'workshop' as const, scene: { surface: 'workshop', scenario: 'default' } }
      : {}),
    overrides: {},
    tokens: {},
    added: [],
    globals: {
      theme: globals.theme === 'light' ? 'light' : 'dark',
      accent: typeof globals.accent === 'string' ? globals.accent : 'aqua',
      locale: globals.locale === 'en' ? 'en' : 'de',
      width: Number(globals.width) || 1120,
      height: Number(globals.height) || 760,
    },
  };
}
export function parseDocument(json: string): DesignDocument {
  assert(json.length <= 500_000, 'Document is too large (500 KB limit).');
  let d: unknown;
  try {
    d = JSON.parse(json);
  } catch {
    throw new Error('Import must be valid JSON.');
  }
  assert(safeObject(d), 'Document must be an object.');
  keys(d, [
    'format',
    'version',
    'componentVersion',
    'name',
    'storyId',
    'baseline',
    'development',
    'originBaseline',
    'composition',
    'scene',
    'sources',
    'target',
    'overrides',
    'tokens',
    'added',
    'globals',
  ]);
  assert(
    d.format === DESIGN_FORMAT && d.version === DESIGN_VERSION && d.componentVersion === '1',
    'Unsupported document or component version.',
  );
  assert(
    d.baseline === BASELINE || d.baseline === LEGACY_BASELINE,
    'This experiment uses an incompatible native baseline.',
  );
  if (d.development !== undefined) {
    assert(safeObject(d.development), 'Invalid development reference.');
    assert(
      Object.keys(d.development).every((key) => ['version', 'sourceCommit'].includes(key)) &&
        d.development.version === DEVELOPMENT_REFERENCE.version &&
        d.development.sourceCommit === DEVELOPMENT_REFERENCE.sourceCommit &&
        d.baseline === BASELINE &&
        d.composition === 'product',
      'Unsupported development reference. Keep the accepted baseline and use a registered development source.',
    );
  }
  if (d.originBaseline !== undefined)
    assert(
      d.baseline === BASELINE && d.originBaseline === LEGACY_BASELINE,
      'Unsupported baseline migration provenance.',
    );
  if (d.target !== undefined) {
    assert(safeObject(d.target), 'Invalid Target metadata.');
    keys(d.target, ['status', 'originName', 'intent', 'acceptanceCriteria', 'approvedBy']);
    assert(
      ['proposed', 'approved'].includes(String(d.target.status)),
      'Invalid Target approval state.',
    );
    assert(
      typeof d.target.originName === 'string' &&
        d.target.originName.trim().length > 0 &&
        d.target.originName.length <= 100,
      'Invalid Target origin name.',
    );
    assert(
      typeof d.target.intent === 'string' && d.target.intent.length <= 2000,
      'Invalid Target intent.',
    );
    assert(
      Array.isArray(d.target.acceptanceCriteria) &&
        d.target.acceptanceCriteria.length <= 30 &&
        d.target.acceptanceCriteria.every(
          (item) => typeof item === 'string' && item.trim().length > 0 && item.length <= 1000,
        ),
      'Invalid Target acceptance criteria.',
    );
    if (d.target.status === 'approved')
      assert(
        typeof d.target.approvedBy === 'string' &&
          d.target.approvedBy.trim().length > 0 &&
          d.target.approvedBy.length <= 100,
        'Approved Target requires a maintainer name.',
      );
    else assert(d.target.approvedBy === undefined, 'Proposed Target cannot retain approval.');
  }
  if (d.composition !== undefined)
    assert(
      typeof d.composition === 'string' &&
        ['product', 'workshop', 'custom'].includes(d.composition),
      'Unsupported composition.',
    );
  if (d.composition === 'product')
    assert(d.scene !== undefined, 'Product composition requires a scene.');
  if (d.scene !== undefined) {
    assert(safeObject(d.scene), 'Invalid scene configuration.');
    keys(d.scene, ['surface', 'scenario']);
    identifier(d.scene.surface);
    identifier(d.scene.scenario);
    if (String(d.scene.scenario).startsWith('v012-')) {
      assert(
        d.development !== undefined,
        'Development scene requires its pinned development reference.',
      );
      assert(
        developmentScenario(String(d.scene.surface), String(d.scene.scenario)),
        'Unsupported development scene. Choose a registered v0.12 state.',
      );
    }
  }
  if (d.sources !== undefined) {
    assert(
      safeObject(d.sources) && Object.keys(d.sources).length <= 500,
      'Invalid source mappings.',
    );
    for (const [id, source] of Object.entries(d.sources)) {
      identifier(id);
      assert(safeObject(source), 'Invalid source mapping.');
      keys(source, ['name', 'source', 'parentId', 'component']);
      assert(typeof source.name === 'string' && source.name.length <= 200, 'Invalid source name.');
      if (source.source !== undefined)
        assert(
          typeof source.source === 'string' && source.source.length <= 500,
          'Invalid source path.',
        );
      if (source.parentId !== undefined) identifier(source.parentId);
      if (source.component !== undefined)
        assert(
          typeof source.component === 'string' && source.component.length <= 100,
          'Invalid source component.',
        );
    }
  }
  assert(
    typeof d.name === 'string' && d.name.trim().length > 0 && d.name.length <= 100,
    'Experiment name must contain 1–100 characters.',
  );
  identifier(d.storyId);
  assert(safeObject(d.globals), 'Missing appearance globals.');
  keys(d.globals, ['theme', 'accent', 'locale', 'width', 'height']);
  assert(
    typeof d.globals.theme === 'string' &&
      ['dark', 'light'].includes(d.globals.theme) &&
      typeof d.globals.locale === 'string' &&
      ['de', 'en'].includes(d.globals.locale) &&
      typeof d.globals.accent === 'string' &&
      ['aqua', 'sky', 'violet', 'magenta'].includes(d.globals.accent),
    'Unsupported theme, locale or accent.',
  );
  for (const dimension of ['width', 'height'])
    assert(
      typeof d.globals[dimension] === 'number' &&
        Number.isFinite(d.globals[dimension]) &&
        Number(d.globals[dimension]) >= (dimension === 'height' ? 120 : 240) &&
        Number(d.globals[dimension]) <= 4096,
      'Viewport width must be 240–4096 px and height 120–4096 px.',
    );
  assert(
    safeObject(d.overrides) && Object.keys(d.overrides).length <= 300,
    'Too many or invalid element overrides.',
  );
  for (const [id, override] of Object.entries(d.overrides)) {
    identifier(id);
    assert(safeObject(override), 'Invalid element override.');
    keys(override, ['style', 'styleTarget', 'text', 'hidden', 'props', 'component']);
    if (override.component !== undefined)
      assert(isEditableComponent(override.component), 'Unsupported component descriptor.');
    if (override.styleTarget !== undefined) {
      assert(
        override.styleTarget === 'frame' || override.styleTarget === 'component',
        'Unsupported style target.',
      );
      if (override.styleTarget === 'component')
        assert(
          hasComponentStyleTarget(override.component as string | undefined),
          'Component style target requires a supported descriptor.',
        );
    }
    if (override.text !== undefined)
      assert(
        typeof override.text === 'string' && override.text.length <= 4000,
        'Text exceeds the 4000-character limit.',
      );
    if (override.hidden !== undefined)
      assert(typeof override.hidden === 'boolean', 'Hidden must be a boolean.');
    if (override.style !== undefined) {
      assert(safeObject(override.style), 'Invalid style object.');
      for (const [key, value] of Object.entries(override.style))
        assert(validStyleValue(key, value), `Unsupported or unsafe style: ${key}.`);
    }
    if (override.props !== undefined) {
      assert(safeObject(override.props), 'Invalid component properties.');
      validateComponentProps(override.component as string | undefined, override.props);
    }
  }
  assert(safeObject(d.tokens) && Object.keys(d.tokens).length <= 60, 'Invalid token overrides.');
  for (const [key, value] of Object.entries(d.tokens))
    assert(
      (TOKEN_NAMES as readonly string[]).includes(key.replace(/^--exo-/, '')) &&
        validStyleValue(
          /^(?:--exo-)?(?:radius-|space-|control-height)/.test(key) ? 'width' : 'color',
          value,
        ) &&
        typeof value === 'string',
      'Unsupported token name or value.',
    );
  assert(Array.isArray(d.added) && d.added.length <= 100, 'Too many added elements.');
  const added = new Map<string, string>();
  for (const item of d.added) {
    assert(safeObject(item), 'Invalid added element.');
    keys(item, ['id', 'parentId', 'component', 'text']);
    identifier(item.id);
    identifier(item.parentId);
    assert(
      item.id !== item.parentId && !added.has(String(item.id)),
      'Duplicate element or invalid parent.',
    );
    assert(
      typeof item.component === 'string' &&
        ['Button', 'Text', 'Card', 'Badge'].includes(item.component),
      'Unsupported component type.',
    );
    assert(typeof item.text === 'string' && item.text.length <= 4000, 'Invalid component text.');
    const override = d.overrides[String(item.id)] as Record<string, unknown> | undefined;
    if (override?.component !== undefined)
      assert(
        override.component === item.component,
        'Added element component descriptor does not match its type.',
      );
    if (override?.props && override.component !== undefined)
      validateComponentProps(String(item.component), override.props as Record<string, unknown>);
    added.set(String(item.id), String(item.parentId));
  }
  for (const [id, parent] of added) {
    let next: string | undefined = parent;
    const visited = new Set([id]);
    while (next && added.has(next)) {
      assert(!visited.has(next), 'Added element parent cycle.');
      visited.add(next);
      next = added.get(next);
    }
  }
  return d as unknown as DesignDocument;
}
export function encodeShare(document: DesignDocument): string {
  const json = JSON.stringify(parseDocument(JSON.stringify(document)));
  const encoded = btoa(
    Array.from(new TextEncoder().encode(json), (byte) => String.fromCharCode(byte)).join(''),
  )
    .replace(/\+/g, '-')
    .replace(/\//g, '_')
    .replace(/=+$/, '');
  if (encoded.length > 16_000)
    throw new Error('This experiment is too large for a link. Export JSON instead.');
  return `#design=${encoded}`;
}
export function decodeShare(hash: string): DesignDocument {
  const encoded = hash.replace(/^#?design=/, '');
  assert(
    encoded.length <= 16_000 && /^[A-Za-z0-9_-]+$/.test(encoded),
    'Invalid or oversized share link.',
  );
  try {
    return parseDocument(
      new TextDecoder().decode(
        Uint8Array.from(atob(encoded.replace(/-/g, '+').replace(/_/g, '/')), (char) =>
          char.charCodeAt(0),
        ),
      ),
    );
  } catch (error) {
    throw new Error(
      `Cannot open shared experiment: ${error instanceof Error ? error.message : 'invalid payload'}`,
      { cause: error },
    );
  }
}
export function cssSuggestions(document: DesignDocument, metadata: EditableMetadata[]): string {
  const unitless = new Set([
    'opacity',
    'order',
    'flexGrow',
    'flexShrink',
    'fontWeight',
    'lineHeight',
    'gridColumn',
    'gridRow',
  ]);
  const clean = (value: string) => value.replace(/[\r\n]/g, ' ').replace(/\*\//g, '');
  return [
    `/* ExoSnap design suggestions · ${clean(document.name)} · source baseline ${document.baseline} */`,
    ...Object.entries(document.tokens).map(
      ([key, value]) => `:root { --exo-${key.replace(/^--exo-/, '')}: ${value}; }`,
    ),
    ...Object.entries(document.overrides).map(([id, override]) => {
      const node = metadata.find((item) => item.id === id);
      const component = override.component ?? node?.component;
      const styles = splitComponentStyles(
        override.style,
        override.styleTarget === 'component' && hasComponentStyleTarget(component),
      );
      const declarations = Object.entries(styles.frame).map(
        ([key, value]) =>
          `  ${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}: ${value}${typeof value === 'number' && !unitless.has(key) ? 'px' : ''};`,
      );
      if (override.hidden) declarations.push('  display: none;');
      const componentDeclarations = Object.entries(styles.component).map(
        ([key, value]) =>
          `  ${key.replace(/[A-Z]/g, (letter) => `-${letter.toLowerCase()}`)}: ${value}${typeof value === 'number' && !unitless.has(key) ? 'px' : ''};`,
      );
      const props = override.props
        ? ` · ${component ?? 'component'} props: ${clean(JSON.stringify(override.props))}`
        : '';
      return (
        `/* ${clean(node?.name || id)} · QML: ${clean(node?.source || 'unmapped')} ${override.text !== undefined ? `· text: ${clean(override.text)}` : ''}${props} */\n[data-editable-id="${id}"] {\n${declarations.join('\n')}\n}` +
        (componentDeclarations.length
          ? `\n[data-editable-id="${id}"] ${COMPONENT_STYLE_SELECTORS[component!]} {\n${componentDeclarations.join('\n')}\n}`
          : '')
      );
    }),
  ].join('\n\n');
}
