import { describe, it, expect, beforeEach, vi } from 'vitest';
import { insertCSS, hasStyle, clearStyles } from '../src/sheet';
import { pageCSS } from './page-css';

describe('sheet', () => {
  beforeEach(() => {
    clearStyles();
  });

  it('tracks inserted style IDs', () => {
    expect(hasStyle('test-1')).toBe(false);
    insertCSS('test-1', '.test-1{color:red}');
    expect(hasStyle('test-1')).toBe(true);
  });

  it('does not insert duplicate styles', () => {
    insertCSS('dup-1', '.dup-1{color:red}');
    insertCSS('dup-1', '.dup-1{color:blue}');
    expect(hasStyle('dup-1')).toBe(true);
  });

  it('clears all styles', () => {
    insertCSS('c-1', '.c-1{color:red}');
    insertCSS('c-2', '.c-2{color:blue}');
    expect(hasStyle('c-1')).toBe(true);
    expect(hasStyle('c-2')).toBe(true);
    clearStyles();
    expect(hasStyle('c-1')).toBe(false);
    expect(hasStyle('c-2')).toBe(false);
  });

  it('injects CSS through an adopted stylesheet', () => {
    insertCSS('dom-1', '.dom-1{color:green}');
    expect(document.adoptedStyleSheets.length).toBeGreaterThan(0);
    expect(document.querySelector('style[data-veloz-css]')).toBeNull();
    expect(pageCSS()).toContain('.dom-1');
  });

  it('falls back to a style tag without constructable stylesheets', async () => {
    vi.stubGlobal('CSSStyleSheet', undefined);
    vi.resetModules();
    try {
      const fresh = await import('../src/sheet');
      fresh.insertCSS('dom-2', '.dom-2{color:green}');
      const styleEl = document.querySelector('style[data-veloz-css]');
      expect(styleEl).toBeTruthy();
      expect(styleEl!.textContent).toContain('.dom-2');
    } finally {
      vi.unstubAllGlobals();
      document.querySelector('style[data-veloz-css]')?.remove();
    }
  });
});
