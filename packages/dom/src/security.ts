import { attributeViolation, isSafeURL } from '@velozjs/core';

function warn(message: string): void {
  if (typeof console !== 'undefined') console.warn(`[Veloz Security] ${message}`);
}

/** Returns false (and warns) for attributes that must not be set as given. */
export function validateAttribute(name: string, value: unknown): boolean {
  const violation = attributeViolation(name, value);
  if (violation) {
    warn(`Blocked "${name}": ${violation}.`);
    return false;
  }
  return true;
}

/** Returns the URL trimmed, or `about:blank` if it could run script. */
export function sanitizeURL(url: string): string {
  return isSafeURL(url) ? url.trim() : 'about:blank';
}

export function isExternalURL(url: string): boolean {
  try {
    const parsed = new URL(url, window.location.href);
    return parsed.origin !== window.location.origin;
  } catch {
    return false;
  }
}
