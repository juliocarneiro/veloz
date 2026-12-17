# Security Policy

## Supported versions

| Version | Supported |
| --- | --- |
| 0.1.3 and later | Yes |
| 0.1.0 – 0.1.2 | No: upgrade, see the 0.1.3 changelog for the XSS fixes |

## Reporting a vulnerability

Please **do not open a public issue** for security problems. Report them privately through GitHub: [Security → Report a vulnerability](https://github.com/juliocarneiro/veloz/security/advisories/new).

Include what you found, how to reproduce it, and the impact you expect. You will get an answer within a few days; fixes for confirmed issues ship as patch releases and are credited in the advisory unless you prefer otherwise.

## What Veloz protects against

### Text is never HTML

The DOM renderer inserts text with `createTextNode`, and the SSR renderer escapes `& < > " '` in text and attribute values. Strings in JSX can't create elements.

### `innerHTML` is sanitized

`innerHTML` on an element always goes through `sanitize()`: an allowlist of tags and attributes, no `on*` attributes, no `srcdoc`/`formaction`, unsafe URLs replaced by `about:blank`, and `rel="noopener noreferrer"` on links. `style` is not in the default allowlist (untrusted CSS can draw a fake form over the page); add it with `allowedAttrs` for HTML you trust. `id` and `name` values that would shadow a global or a `document` property (`cookie`, `location`, `__veloz_data`...) are dropped, against DOM clobbering. The sanitized nodes are inserted as nodes, not re-parsed from a string, so the markup can't change meaning on the way (mutation XSS). When the browser supports Trusted Types, the output is wrapped in a `veloz-sanitize` policy (if the page's CSP doesn't allow that policy name, Veloz falls back to plain strings instead of throwing).

On the server there is no DOM to sanitize with, so SSR does **not** print `innerHTML`; the client sets it, sanitized, during hydration.

### URLs can't run script

`href`, `src`, `action`, `formaction`, `srcset`, `poster`, `xlink:href` and other URL attributes are checked on the client, in the sanitizer and in SSR with one shared function. Values are checked as the string the browser will see, so an array (`["javascript:…"]`, easy to get from JSON) or an object with `toString()` can't slip past. It first removes the characters browsers ignore when reading a URL scheme (tabs, newlines, control characters, spaces), so `java\tscript:` or `\x01javascript:` are caught. `javascript:` and `vbscript:` are always blocked; `data:` is allowed only for raster images (`png`, `gif`, `jpeg`, `webp`, `avif`, `bmp`) in `src`, `poster` and `srcset`. A rejected value removes the attribute instead of leaving an older one in place.

### Attribute names can't inject markup

Names with spaces, quotes, `=`, `>` or other characters outside `[A-Za-z_:][-A-Za-z0-9_:.]*` are rejected, both in the browser and in SSR. Tag names are validated in SSR too. This matters when props are spread from data you don't control.

### Event handlers are functions

Handlers are props like `onClick={fn}`. They are stored on a private symbol and never written as attributes: any other `on*` prop, in any case (`ONCLICK`, `Onload`) and with any value that is not a function, is dropped on the client, and SSR never prints `on*` props.

### No raw HTML through other props

`outerHTML` and `srcdoc` parse their value as markup, so the renderer and SSR refuse them. Set them through a `ref` if the HTML is yours.

### Prototype pollution

Internal maps use `Object.create(null)`, and `validateKey()` rejects `__proto__`, `constructor` and `prototype` for code that builds objects from user input.

### Server data

`renderToStringAsync` sends settled resources to the browser in a `<script>` (JSON with `<`, `>`, `&` and line separators escaped). When `NODE_ENV` is `production`, the messages of resources that failed are replaced by a generic one, since server errors often carry hostnames, SQL or file paths; pass `exposeErrors: true` to send the real message.

### Server styles

Styles registered while a render runs (the `css` prop, `styled()` with interpolated props) belong to that render's `<style>` only. They are not kept on the server, so distinct values can't grow memory without limit and one request's styles never reach another. Class names use a 53-bit hash, so a style value chosen by a user can't be brute-forced into another component's class name.

### Content Security Policy

No `eval`, `new Function`, `document.write` or inline scripts. Runtime styles go to a constructable stylesheet (`adoptedStyleSheets`), falling back to a single `<style data-veloz-css>` element. Server CSS escapes `</style` so a style value can't close the tag.

## Supply chain

The published packages have **no third-party runtime dependencies**: installing Veloz installs only Veloz. For the build and test tools:

- `pnpm-workspace.yaml` sets `minimumReleaseAge` to 7 days, so a freshly hijacked release is never installed, and only allowlisted packages may run install scripts.
- CI audits both production and development dependencies, and its GitHub Actions are pinned to commit SHAs.
- Releases are published by GitHub Actions with npm Trusted Publishing: no long-lived npm token exists, and every package carries a provenance attestation you can check with `npm audit signatures`.

## Your responsibilities

- Don't pass untrusted strings to `innerHTML` and expect them to keep markup the sanitizer removes; extend `sanitize()` options deliberately.
- URL checks block script execution, not open redirects: validate destinations that come from users.
- Style values from users can still change how your page looks; don't put untrusted input in `css` / `style` without validation.
