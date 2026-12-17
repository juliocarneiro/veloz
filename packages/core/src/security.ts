/**
 * Shared, DOM-free security helpers used by the renderer, the sanitizer and SSR.
 */

/** Attributes whose value is fetched or navigated to. */
export const URL_ATTRIBUTES: ReadonlySet<string> = new Set([
  'href', 'src', 'action', 'formaction', 'poster', 'srcset', 'background',
  'cite', 'codebase', 'longdesc', 'data', 'xlink:href', 'ping', 'manifest',
]);

const BLOCKED_SCHEMES = new Set(['javascript', 'vbscript', 'data']);
const SAFE_DATA_IMAGE = /^data:image\/(png|gif|jpe?g|webp|avif|bmp);/i;
// Browsers drop ASCII tab/newline anywhere and C0 controls/space at the ends
// before reading the scheme, so "java\tscript:" still runs. Strip them all.
// eslint-disable-next-line no-control-regex
const IGNORED_CHARS = /[\u0000- \u007f]+/g;
const SCHEME = /^([a-z][a-z0-9+.-]*):/i;

export interface SafeURLOptions {
  /** Allow raster `data:image/...` URLs (for `src`, `poster`, `srcset`). */
  allowDataImages?: boolean;
}

/** True when `url` cannot run script: no `javascript:`, `vbscript:` or (non-image) `data:`. */
export function isSafeURL(url: string, options?: SafeURLOptions): boolean {
  const normalized = String(url).replace(IGNORED_CHARS, '');
  const match = SCHEME.exec(normalized);
  if (!match) return true; // relative URL
  const scheme = match[1].toLowerCase();
  if (!BLOCKED_SCHEMES.has(scheme)) return true;
  return scheme === 'data' && options?.allowDataImages === true && SAFE_DATA_IMAGE.test(normalized);
}

/** Checks a URL attribute value; `srcset` is checked candidate by candidate. */
export function isSafeAttributeURL(name: string, value: string): boolean {
  const attr = name.toLowerCase();
  const allowDataImages = attr === 'src' || attr === 'poster' || attr === 'srcset';
  if (attr === 'srcset') {
    return value
      .split(',')
      .every((candidate) => isSafeURL(candidate.trim().split(/\s+/)[0] ?? '', { allowDataImages }));
  }
  return isSafeURL(value, { allowDataImages });
}

const ATTRIBUTE_NAME = /^[a-zA-Z_:][-a-zA-Z0-9_:.]*$/;
const TAG_NAME = /^[a-zA-Z][a-zA-Z0-9-]*$/;

/** Rejects names that would break out of an attribute (spaces, quotes, `=`, `>`...). */
export function isValidAttributeName(name: string): boolean {
  return ATTRIBUTE_NAME.test(name);
}

export function isValidTagName(name: string): boolean {
  return TAG_NAME.test(name);
}

/** `on*` in any case: HTML attribute names are case-insensitive, so `ONCLICK` is `onclick`. */
export function isEventAttribute(name: string): boolean {
  return /^on/i.test(name);
}

// Props that write raw HTML into the page and would skip the sanitizer.
const RAW_HTML_PROPS = new Set(['outerhtml', 'srcdoc']);

/** True for `outerHTML` and `srcdoc`, which parse their value as markup. */
export function isRawHTMLProperty(name: string): boolean {
  return RAW_HTML_PROPS.has(name.toLowerCase());
}

/**
 * The check shared by the DOM renderer and SSR. Returns why `value` must not
 * be set for `name`, or null when it is fine.
 *
 * Values are checked as the browser will see them: anything that is not
 * `null`/`undefined`/a boolean is turned into a string first, so an array or
 * an object with `toString()` (easy to get from JSON) can't slip past.
 */
export function attributeViolation(name: string, value: unknown): string | null {
  if (!isValidAttributeName(name)) return 'invalid attribute name';
  if (isEventAttribute(name)) {
    return typeof value === 'function' || value == null ? null : 'event handler that is not a function';
  }
  if (isRawHTMLProperty(name)) return 'raw HTML property';
  if (URL_ATTRIBUTES.has(name.toLowerCase()) && value != null && typeof value !== 'boolean') {
    if (!isSafeAttributeURL(name, String(value))) return 'dangerous URL';
  }
  return null;
}
