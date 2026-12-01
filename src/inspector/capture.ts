/** Browser DOM capture at logical pixels. No server, screen permission or mock image. */
const excluded =
  '[data-capture-exclude], .viewport-resize, .studio-selection-box, .studio-hover-box, .studio-guide';
const resourceCache = new Map<string, Promise<string>>();

function dataURL(blob: Blob): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('Cannot read a capture resource.'));
    reader.readAsDataURL(blob);
  });
}
async function inlineResource(source: string, base = document.baseURI) {
  if (source.startsWith('data:')) return source;
  const url = new URL(source, base);
  if (url.origin !== window.location.origin && url.protocol !== 'blob:')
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
async function inlineURLs(css: string, base = document.baseURI) {
  const matches = [...css.matchAll(/url\((['"]?)(.*?)\1\)/g)];
  let result = css;
  for (const match of matches) {
    if (!match[2] || match[2].startsWith('#')) continue;
    const url = new URL(match[2], base);
    if (
      url.hash &&
      url.origin === window.location.origin &&
      url.pathname === window.location.pathname
    ) {
      result = result.replace(match[0], `url("${url.hash}")`);
      continue;
    }
    result = result.replace(match[0], `url("${await inlineResource(match[2], base)}")`);
  }
  return result;
}
async function embeddedStyles() {
  const styles: string[] = [];
  const visit = async (rules: CSSRuleList, base: string) => {
    for (const rule of rules) {
      if (
        rule.type === CSSRule.FONT_FACE_RULE ||
        (rule instanceof CSSStyleRule &&
          /::-(?:webkit-slider-(?:thumb|runnable-track)|moz-range-(?:thumb|track|progress))\b/.test(
            rule.selectorText,
          ))
      )
        styles.push(await inlineURLs(rule.cssText, base));
      else if ('cssRules' in rule) await visit((rule as CSSGroupingRule).cssRules, base);
    }
  };
  for (const sheet of document.styleSheets) {
    try {
      await visit(sheet.cssRules, sheet.href ?? document.baseURI);
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'SecurityError')) throw error;
    }
  }
  return styles.join('\n');
}
function styleText(style: CSSStyleDeclaration) {
  return Array.from(style)
    .map((key) => `${key}:${style.getPropertyValue(key)};`)
    .join('');
}
async function cloneRendered(
  element: Element,
  extraCSS: string[],
  index: { value: number },
): Promise<Element> {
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
  clone.setAttribute('style', await inlineURLs(styleText(computed)));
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
    clone.setAttribute('src', await inlineResource(element.currentSrc || element.src));
    clone.removeAttribute('srcset');
    clone.removeAttribute('loading');
  }
  if (element instanceof SVGImageElement) {
    const href = element.getAttribute('href') || element.getAttribute('xlink:href');
    if (href) {
      clone.setAttribute('href', await inlineResource(href));
      clone.removeAttribute('xlink:href');
    }
  }
  if (element instanceof HTMLElement) {
    const identity = `capture-${index.value++}`;
    clone.setAttribute('data-capture-node', identity);
    for (const pseudo of ['::before', '::after']) {
      const style = getComputedStyle(element, pseudo);
      if (!['none', 'normal'].includes(style.content)) {
        extraCSS.push(
          `[data-capture-node="${identity}"]${pseudo}{${await inlineURLs(styleText(style))}}`,
        );
      }
    }
  }
  if (!(element instanceof HTMLTextAreaElement)) {
    for (const child of element.childNodes) {
      if (child instanceof Element) {
        if (!child.matches(excluded)) {
          const clonedChild = await cloneRendered(child, extraCSS, index);
          if (
            element instanceof HTMLElement &&
            (element.scrollTop || element.scrollLeft) &&
            clonedChild instanceof HTMLElement
          ) {
            const transform = clonedChild.style.transform;
            clonedChild.style.transform = `translate(${-element.scrollLeft}px, ${-element.scrollTop}px)${transform && transform !== 'none' ? ` ${transform}` : ''}`;
          }
          clone.append(clonedChild);
        }
      } else clone.append(child.cloneNode(true));
    }
  }
  return clone;
}
export interface CapturedPNG {
  blob: Blob;
  width: number;
  height: number;
}
export async function capturePNG(element: HTMLElement): Promise<CapturedPNG> {
  await document.fonts?.ready;
  const width = Math.ceil(element.offsetWidth),
    height = Math.ceil(element.offsetHeight);
  if (width < 1 || height < 1) throw new Error('The selected surface has no visible dimensions.');
  if (width > 8192 || height > 8192)
    throw new Error('PNG export supports surfaces up to 8192 pixels per side.');
  const extraCSS: string[] = [await embeddedStyles()];
  const clone = (await cloneRendered(element, extraCSS, { value: 0 })) as HTMLElement;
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
  const container = document.createElement('div');
  container.setAttribute('xmlns', 'http://www.w3.org/1999/xhtml');
  container.style.cssText = `width:${width}px;height:${height}px;overflow:hidden;`;
  const style = document.createElement('style');
  style.textContent = `${extraCSS.join('\n')} *{animation:none!important;transition:none!important;caret-color:transparent!important;}`;
  container.append(style, clone);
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
