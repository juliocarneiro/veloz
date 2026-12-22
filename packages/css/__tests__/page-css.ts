/**
 * The CSS Veloz put on the page, wherever it lives: the adopted stylesheet
 * (current browsers and jsdom) or the fallback <style> element. Spaces after
 * `:` are dropped, since the CSSOM and the raw text format them differently.
 */
export function pageCSS(): string {
  const adopted = (document.adoptedStyleSheets ?? []).flatMap((s) => Array.from(s.cssRules, (r) => r.cssText));
  const fallback = document.querySelector('style[data-veloz-css]')?.textContent ?? '';
  return [...adopted, fallback].join('\n').replace(/:\s+/g, ':');
}
