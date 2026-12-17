import { describe, it, expect, afterEach } from 'vitest';
import { renderToString, renderToStringAsync, serializeData, jsx, validateAttribute } from '../src/index.js';
import { css } from '@velozjs/css';
import { createResource } from '@velozjs/core';

const json = (text: string) => JSON.parse(text) as Record<string, unknown>;

describe('SSR attributes', () => {
  it('never prints event handlers, whatever the case', () => {
    const { html } = renderToString(() => jsx('div', json('{"ONCLICK":"alert(1)","Onmouseover":"alert(2)","oNload":["x"]}')));
    expect(html.toLowerCase()).not.toMatch(/\son\w+=/);
  });

  it('checks URL arrays like the browser', () => {
    const { html } = renderToString(() => jsx('a', json('{"href":["javascript:alert(1)"],"children":"x"}')));
    expect(html).not.toContain('javascript');
    expect(validateAttribute('href', ['javascript:alert(1)'])).toBe(false);
  });

  it('never prints srcdoc or outerHTML', () => {
    const { html } = renderToString(() => jsx('iframe', { srcdoc: '<script>alert(1)</script>', outerHTML: '<b>' }));
    expect(html).not.toContain('srcdoc');
    expect(html).not.toContain('outerHTML');
  });
});

describe('server styles', () => {
  it('does not keep styles registered during a render', () => {
    const value = `rgb(1, 2, ${Math.floor(Math.random() * 255)})`;
    const first = renderToString(() => jsx('div', { css: { color: value } }));
    expect(first.css).toContain(value);
    const second = renderToString(() => jsx('div', {}));
    expect(second.css).not.toContain(value);
  });

  it('keeps module-level styles for every render', () => {
    const cls = css`border: 1px solid tomato;`;
    expect(renderToString(() => jsx('div', { class: cls })).css).toContain('tomato');
    expect(renderToString(() => jsx('div', {})).css).toContain('tomato');
  });
});

describe('serialized errors', () => {
  const env = process.env.NODE_ENV;
  afterEach(() => {
    process.env.NODE_ENV = env;
  });

  it('hides error messages in production', () => {
    process.env.NODE_ENV = 'production';
    const out = serializeData({ a: { e: new Error('connect ECONNREFUSED db.internal:5432') } });
    expect(out).not.toContain('db.internal');
    expect(serializeData({ a: { e: new Error('Not found') } }, { exposeErrors: true })).toContain('Not found');
  });

  it('shows them in development', () => {
    process.env.NODE_ENV = 'development';
    expect(serializeData({ a: { e: new Error('boom') } })).toContain('boom');
  });

  it('applies to renderToStringAsync', async () => {
    process.env.NODE_ENV = 'production';
    const { script } = await renderToStringAsync(() => {
      const [r] = createResource(() => Promise.reject(new Error('secret /var/app/.env')));
      return jsx('p', { children: () => (r.error ? 'err' : '...') });
    });
    expect(script).not.toContain('secret');
  });
});
