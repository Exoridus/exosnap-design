/** Browser DOM capture at logical pixels. No server, screen permission or mock image. */
const excluded =
  '[data-capture-exclude], .viewport-resize, .studio-selection-box, .studio-hover-box, .studio-guide';
const resourceCache = new Map<string, Promise<string>>();
interface CaptureLocation {
  base: string;
  origin: string;
  pathname: string;
}
interface CaptureCSS {
  text: string;
  base: string;
}

function dataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Cannot read a capture resource.'));
    reader.readAsDataURL(blob);
  });
}
async function inlineResource(source: string, location: CaptureLocation, base = location.base) {
  if (source.startsWith('data:')) return source;
  const url = new URL(source, base);
  if (url.origin !== location.origin && url.protocol !== 'blob:')
    throw new Error('PNG export cannot include an external resource without same-origin access.');
  if (!resourceCache.has(url.href))
    resourceCache.set(
      url.href,
      (async () => {
        const response = await fetch(url.href);
        if (!response.ok)
          throw new Error(`Cannot load a PNG capture resource (${response.status}).`);
        if (
          /^(?:text\/html|application\/xhtml\+xml)(?:;|$)/i.test(
            response.headers.get('content-type') ?? '',
          )
        )
          throw new Error(
            'A PNG capture resource returned an HTML page instead of an image or font.',
          );
        return dataURL(await response.blob());
      })().catch((error) => {
        resourceCache.delete(url.href);
        throw error;
      }),
    );
  return resourceCache.get(url.href)!;
}
async function inlineURLs(css: string, location: CaptureLocation, base = location.base) {
  const matches = [...css.matchAll(/url\((['"]?)(.*?)\1\)/g)];
  let result = css;
  for (const match of matches) {
    if (!match[2] || match[2].startsWith('#')) continue;
    const url = new URL(match[2], base);
    if (url.hash && url.origin === location.origin && url.pathname === location.pathname) {
      result = result.replace(match[0], `url("${url.hash}")`);
      continue;
    }
    result = result.replace(match[0], `url("${await inlineResource(match[2], location, base)}")`);
  }
  return result;
}
function snapshotStyles(location: CaptureLocation) {
  const styles: CaptureCSS[] = [];
  const visit = (rules: CSSRuleList, base: string) => {
    for (const rule of rules) {
      if (
        rule.type === CSSRule.FONT_FACE_RULE ||
        (rule instanceof CSSStyleRule &&
          /::-(?:webkit-slider-(?:thumb|runnable-track)|moz-range-(?:thumb|track|progress))\b/.test(
            rule.selectorText,
          ))
      )
        styles.push({ text: rule.cssText, base });
      else if ('cssRules' in rule) visit((rule as CSSGroupingRule).cssRules, base);
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      visit(sheet.cssRules, sheet.href ?? location.base);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error;
    }
  }
  return styles;
}
function styleText(style: CSSStyleDeclaration) {
  return Array.from(style)
    .map((key) => `${key}:${style.getPropertyValue(key)};`)
    .join('');
}
interface StickyCapture {
  original: HTMLElement;
  clone: HTMLElement;
}
function cloneRendered(
  element: Element,
  extraCSS: CaptureCSS[],
  index: { value: number },
  location: CaptureLocation,
  sticky: StickyCapture[],
): Element {
  if (element instanceof HTMLCanvasElement) {
    const image = document.createElement('img');
    image.src = element.toDataURL('image/png');
    image.width = element.width;
    image.height = element.height;
    image.setAttribute('style', styleText(getComputedStyle(element)));
    return image;
  }
  const clone = element.cloneNode(false) as Element;
  const computed = getComputedStyle(element);
  clone.setAttribute('style', styleText(computed));
  if (
    computed.position === 'sticky' &&
    element instanceof HTMLElement &&
    clone instanceof HTMLElement
  )
    sticky.push({ original: element, clone });
  if (clone instanceof HTMLElement) {
    // Frozen child dimensions already include the live scrollbar's layout effect.
    // A foreignObject can otherwise introduce its own scrollbars and clip the content again.
    if (['auto', 'scroll'].includes(computed.overflowX)) clone.style.overflowX = 'hidden';
    if (['auto', 'scroll'].includes(computed.overflowY)) clone.style.overflowY = 'hidden';
  }
  if (element instanceof HTMLInputElement) {
    clone.setAttribute('value', element.value);
    if (element.checked) clone.setAttribute('checked', '');
    else clone.removeAttribute('checked');
  }
  if (element instanceof HTMLOptionElement) {
    if (element.selected) clone.setAttribute('selected', '');
    else clone.removeAttribute('selected');
  }
  if (element instanceof HTMLTextAreaElement) clone.textContent = element.value;
  if (element instanceof HTMLImageElement) {
    clone.setAttribute('src', element.currentSrc || element.src);
    clone.removeAttribute('srcset');
    clone.removeAttribute('loading');
  }
  if (element instanceof SVGImageElement) {
    const href = element.getAttribute('href') || element.getAttribute('xlink:href');
    if (href) {
      clone.setAttribute('href', new URL(href, location.base).href);
      clone.removeAttribute('xlink:href');
    }
  }
  if (element instanceof HTMLElement) {
    const identity = `capture-${index.value++}`;
    clone.setAttribute('data-capture-node', identity);
    for (const pseudo of ['::before', '::after']) {
      const style = getComputedStyle(element, pseudo);
      if (!['none', 'normal'].includes(style.content)) {
        extraCSS.push({
          text: `[data-capture-node="${identity}"]${pseudo}{${styleText(style)}}`,
          base: location.base,
        });
      }
    }
  }
  if (!(element instanceof HTMLTextAreaElement)) {
    const scroll =
      element instanceof HTMLElement && (element.scrollTop || element.scrollLeft)
        ? { left: element.scrollLeft, top: element.scrollTop }
        : undefined;
    for (const child of element.childNodes) {
      if (child instanceof Element) {
        if (!child.matches(excluded)) {
          const clonedChild = cloneRendered(child, extraCSS, index, location, sticky);
          if (scroll && (clonedChild instanceof HTMLElement || clonedChild instanceof SVGElement)) {
            const transform = clonedChild.style.transform;
            clonedChild.style.transform = `translate(${-scroll.left}px, ${-scroll.top}px)${transform && transform !== 'none' ? ` ${transform}` : ''}`;
          }
          clone.append(clonedChild);
        }
      } else if (scroll && child.nodeType === Node.TEXT_NODE) {
        // Relative positioning moves all text lines without changing their flow.
        const text = document.createElement('span');
        text.style.cssText = `position:relative;left:${-scroll.left}px;top:${-scroll.top}px;`;
        text.append(child.cloneNode(true));
        clone.append(text);
      } else clone.append(child.cloneNode(true));
    }
  }
  return clone;
}

function freezeStickyPositions(
  original: HTMLElement,
  clone: HTMLElement,
  container: HTMLElement,
  sticky: StickyCapture[],
) {
  if (!sticky.length) return;
  const bounds = original.getBoundingClientRect();
  const scaleX = bounds.width / original.offsetWidth || 1;
  const scaleY = bounds.height / original.offsetHeight || 1;
  for (const entry of sticky)
    if (entry.clone !== clone)
      Object.assign(entry.clone.style, {
        position: 'relative',
        inset: '0',
        insetBlock: '0',
        insetInline: '0',
      });
  const host = document.createElement('div');
  host.style.cssText = 'all:initial;position:fixed;left:0;top:0;opacity:0;pointer-events:none;';
  // Measure only the clone. The shadow root keeps capture-only styles out of the app.
  host.attachShadow({ mode: 'closed' }).append(container);
  document.body.append(host);
  try {
    const origin = clone.getBoundingClientRect();
    for (const entry of sticky) {
      if (entry.clone === clone) continue;
      const source = entry.original.getBoundingClientRect();
      const target = entry.clone.getBoundingClientRect();
      const parent = entry.clone.parentElement!;
      const parentBounds = parent.getBoundingClientRect();
      const parentScaleX = parentBounds.width / parent.offsetWidth || 1;
      const parentScaleY = parentBounds.height / parent.offsetHeight || 1;
      const x = ((source.left - bounds.left) / scaleX - (target.left - origin.left)) / parentScaleX;
      const y = ((source.top - bounds.top) / scaleY - (target.top - origin.top)) / parentScaleY;
      // Scroll state cannot be serialized. Preserve the actual sticky pose, including
      // its containing-block clamp, instead of assuming every header is fully pinned.
      const transform = entry.clone.style.transform;
      entry.clone.style.transform = `translate(${x}px, ${y}px)${transform && transform !== 'none' ? ` ${transform}` : ''}`;
    }
  } finally {
    container.remove();
    host.remove();
  }
}

/** Follow explicit product ownership; workspace menus outside the subtree are not roots. */
function ownedExternalElements(root: HTMLElement): HTMLElement[] {
  const owners: Element[] = [root];
  const external = new Set<HTMLElement>();
  for (const owner of owners) {
    for (const element of [owner, ...owner.querySelectorAll('[aria-controls], [aria-owns]')]) {
      const ids = `${element.getAttribute('aria-controls') ?? ''} ${element.getAttribute('aria-owns') ?? ''}`;
      for (const id of ids.split(/\s+/).filter(Boolean)) {
        const target = document.getElementById(id);
        if (
          !(target instanceof HTMLElement) ||
          external.has(target) ||
          root.contains(target) ||
          target.contains(root) ||
          target.closest(excluded)
        )
          continue;
        const style = getComputedStyle(target);
        if (
          style.display === 'none' ||
          style.visibility !== 'visible' ||
          target.offsetWidth === 0 ||
          target.offsetHeight === 0
        )
          continue;
        external.add(target);
        owners.push(target);
      }
    }
  }
  return [...external].filter(
    (element) => ![...external].some((other) => other !== element && other.contains(element)),
  );
}

function captureBounds(clone: HTMLElement, width: number, height: number) {
  // Computed logical insets survive physical left/top writes and can move a selected
  // free-layout frame outside its PNG. Its measured border box owns the export bounds.
  for (const property of Array.from(clone.style)) {
    if (
      /^(?:inset|margin)(?:-|$)/.test(property) ||
      /^(?:min-|max-)?(?:inline|block)-size$/.test(property)
    )
      clone.style.removeProperty(property);
  }
  Object.assign(clone.style, {
    margin: '0',
    position: 'relative',
    inset: 'auto',
    left: '0',
    top: '0',
    width: `${width}px`,
    height: `${height}px`,
    minWidth: '0',
    minHeight: '0',
    maxWidth: 'none',
    maxHeight: 'none',
    boxSizing: 'border-box',
    transform: 'none',
  });
}

/** Only detached nodes and immutable strings are read once resource loading starts. */
async function embedSnapshot(
  container: HTMLElement,
  extraCSS: CaptureCSS[],
  location: CaptureLocation,
): Promise<string> {
  const pending: Promise<void>[] = [];
  for (const element of [container, ...container.querySelectorAll('*')]) {
    const style = element.getAttribute('style');
    if (style?.includes('url('))
      pending.push(
        inlineURLs(style, location).then((value) => element.setAttribute('style', value)),
      );
    const attribute =
      element instanceof HTMLImageElement
        ? 'src'
        : element instanceof SVGImageElement
          ? 'href'
          : undefined;
    const source = attribute && element.getAttribute(attribute);
    if (attribute && source && !source.startsWith('data:'))
      pending.push(
        inlineResource(source, location).then((value) => element.setAttribute(attribute, value)),
      );
  }
  const styles = Promise.all(extraCSS.map(({ text, base }) => inlineURLs(text, location, base)));
  const [resolvedStyles] = await Promise.all([styles, Promise.all(pending)]);
  return resolvedStyles.join('\n');
}

export interface CapturedPNG {
  blob: Blob;
  width: number;
  height: number;
}
export interface CaptureOptions {
  /** Throw if the intended scene changed while waiting for fonts, before any DOM is copied. */
  validateSnapshot?: () => void;
}
export async function capturePNG(
  element: HTMLElement,
  options: CaptureOptions = {},
): Promise<CapturedPNG> {
  await document.fonts?.ready;
  options.validateSnapshot?.();
  const width = Math.ceil(element.offsetWidth),
    height = Math.ceil(element.offsetHeight);
  if (width < 1 || height < 1) throw new Error('The selected surface has no visible dimensions.');
  if (width > 8192 || height > 8192)
    throw new Error('PNG export supports surfaces up to 8192 pixels per side.');
  const location: CaptureLocation = {
    base: document.baseURI,
    origin: window.location.origin,
    pathname: window.location.pathname,
  };
  const extraCSS = snapshotStyles(location);
  const index = { value: 0 };
  const sticky: StickyCapture[] = [];
  const clone = cloneRendered(element, extraCSS, index, location, sticky) as HTMLElement;
  captureBounds(clone, width, height);
  const container = document.createElement('div');
  container.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  container.style.cssText = `position:relative;width:${width}px;height:${height}px;overflow:hidden;`;
  container.append(clone);
  // Preserve sticky geometry before any resource wait can change the live scene.
  freezeStickyPositions(element, clone, container, sticky);
  const bounds = element.getBoundingClientRect();
  const scaleX = bounds.width / width || 1,
    scaleY = bounds.height / height || 1;
  const overlay = document.createElement('div');
  overlay.style.cssText = 'position:absolute;inset:0;pointer-events:none;z-index:2147483647';
  for (const portal of ownedExternalElements(element)) {
    const rect = portal.getBoundingClientRect();
    const portalWidth = portal.offsetWidth,
      portalHeight = portal.offsetHeight;
    const portalClone = cloneRendered(portal, extraCSS, index, location, []) as HTMLElement;
    captureBounds(portalClone, portalWidth, portalHeight);
    Object.assign(portalClone.style, {
      position: 'absolute',
      left: `${(rect.left - bounds.left) / scaleX}px`,
      top: `${(rect.top - bounds.top) / scaleY}px`,
      transform: `scale(${rect.width / portalWidth / scaleX}, ${rect.height / portalHeight / scaleY})`,
      transformOrigin: 'top left',
    });
    overlay.append(portalClone);
  }
  if (overlay.childElementCount) container.append(overlay);

  // Everything above is synchronous: later view changes cannot alter this snapshot.
  const embedded = await embedSnapshot(container, extraCSS, location);
  const style = document.createElement('style');
  style.textContent = `${embedded} *{animation:none!important;transition:none!important;caret-color:transparent!important;}`;
  container.prepend(style);
  const serialized = new XMLSerializer().serializeToString(container);
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}"><foreignObject x="0" y="0" width="100%" height="100%">${serialized}</foreignObject></svg>`;
  const image = new Image();
  await new Promise<void>((resolve, reject) => {
    image.onload = () => resolve();
    image.onerror = () =>
      reject(
        new Error(
          'This browser cannot rasterize the rendered surface. Try the current Chromium browser.',
        ),
      );
    image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
  });
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Canvas export is unavailable in this browser.');
  context.drawImage(image, 0, 0, width, height);
  const blob = await new Promise<Blob>((resolve, reject) =>
    canvas.toBlob(
      (value) => (value ? resolve(value) : reject(new Error('PNG encoding failed.'))),
      'image/png',
    ),
  );
  return { blob, width, height };
}
export function downloadBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
