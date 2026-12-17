import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { createSignal } from '@velozjs/core';
import { createElement } from '../src/jsx-runtime';
import { render } from '../src/render';
import { sanitize } from '../src/sanitizer';
import { validateAttribute } from '../src/security';

// Props that come from data (`{...fromApi}`): JSON can produce arrays, and
// String(["javascript:alert(1)"]) is "javascript:alert(1)".
const json = (text: string) => JSON.parse(text) as Record<string, unknown>;

let warn: ReturnType<typeof vi.spyOn>;
beforeEach(() => {
  warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
});
afterEach(() => warn.mockRestore());

describe('URL attributes with non-string values', () => {
  it('checks arrays as the string the browser will see', () => {
    const a = createElement('a', json('{"href":["javascript:alert(1)"]}')) as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBeNull();
  });

  it('checks objects with toString()', () => {
    const value = { toString: () => 'javascript:alert(1)' };
    const img = createElement('img', { src: value }) as HTMLImageElement;
    expect(img.getAttribute('src')).toBeNull();
    expect(validateAttribute('href', value)).toBe(false);
  });

  it('still accepts safe URLs given as arrays or numbers', () => {
    const a = createElement('a', { href: ['/ok'] }) as HTMLAnchorElement;
    expect(a.getAttribute('href')).toBe('/ok');
  });
});

describe('event handler names', () => {
  it('never writes ONCLICK (any case) as an attribute', () => {
    const el = createElement('div', json('{"ONCLICK":["alert(1)"],"Onmouseover":"alert(2)"}')) as HTMLElement;
    expect(el.getAttribute('onclick')).toBeNull();
    expect(el.getAttribute('onmouseover')).toBeNull();
    expect(typeof (el as unknown as { onclick: unknown }).onclick).not.toBe('function');
  });

  it('never writes a function given under a wrong-case name as inline script', () => {
    const el = createElement('div', { ONCLICK: () => 'alert(1)' }) as HTMLElement;
    expect(el.getAttribute('onclick')).toBeNull();
  });

  it('blocks non-function handlers on SVG elements', () => {
    const svg = createElement('svg', json('{"onload":["alert(1)"]}')) as Element;
    expect(svg.getAttribute('onload')).toBeNull();
  });

  it('keeps working handlers', () => {
    const spy = vi.fn();
    const el = createElement('button', { onClick: spy }) as HTMLButtonElement;
    document.body.appendChild(el);
    el.click();
    expect(spy).toHaveBeenCalledOnce();
    el.remove();
  });
});

describe('raw HTML properties', () => {
  it('ignores a reactive outerHTML', () => {
    const [html, setHtml] = createSignal('<b>ok</b>');
    const host = document.createElement('div');
    render(() => createElement('div', { outerHTML: () => html() }), host);
    setHtml('<img src=x onerror="alert(1)">');
    expect(host.innerHTML).not.toContain('onerror');
  });

  it('blocks srcdoc on iframes', () => {
    const frame = createElement('iframe', json('{"srcdoc":"<script>alert(1)</script>"}')) as HTMLIFrameElement;
    expect(frame.getAttribute('srcdoc')).toBeNull();
    const upper = createElement('iframe', { SRCDOC: '<script>alert(1)</script>' }) as HTMLIFrameElement;
    expect(upper.getAttribute('srcdoc')).toBeNull();
  });
});

describe('sanitizer', () => {
  it('drops style unless allowed explicitly', () => {
    expect(sanitize('<p style="position:fixed;inset:0">x</p>')).not.toContain('style');
    const allowed = sanitize('<p style="color:red">x</p>', { allowedAttrs: new Set(['style']) });
    expect(allowed).toContain('color:red');
  });

  it('drops ids and names that clobber globals', () => {
    const out = sanitize('<img name="cookie" src="/a.png"><a id="__veloz_data">x</a><a id="location">y</a><p id="intro">z</p>');
    expect(out).not.toContain('cookie');
    expect(out).not.toContain('__veloz_data');
    expect(out).not.toContain('location');
    expect(out).toContain('id="intro"');
  });

  it('inserts innerHTML as sanitized nodes', () => {
    const el = createElement('div', { innerHTML: '<p onclick="x()">hi<script>alert(1)</script></p>' }) as HTMLElement;
    expect(el.innerHTML).toBe('<p>hi</p>');
    const empty = createElement('div', { innerHTML: 42 }) as HTMLElement;
    expect(empty.innerHTML).toBe('');
  });
});
