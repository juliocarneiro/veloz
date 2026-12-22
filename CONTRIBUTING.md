# Contributing to Veloz

Thanks for helping. Bug reports, docs fixes and pull requests are all welcome.

## Setup

Requirements: Node.js 20+ and pnpm 10+ (the repo pins the version in `packageManager`; `corepack enable` picks it up).

```bash
git clone https://github.com/juliocarneiro/veloz.git
cd veloz
pnpm install
pnpm test        # all packages, against the sources
pnpm typecheck
pnpm build
```

Tests run against `packages/*/src` through Vitest aliases, so you don't need to build first.

## Layout

```
packages/
  core/         signals, memos, effects, ownership, context (no DOM)
  dom/          JSX runtime, render, hydrate, control flow, events, sanitizer
  css/          css``, styled(), css prop, SSR style collection
  ssr/          renderToString, renderToStream, server components
  vite-plugin/  JSX config + SSR module resolution
examples/
  todomvc/      client-only app
  ssr/          dev server with SSR + hydration
```

Run an example with `pnpm --dir examples/todomvc dev` or `pnpm --dir examples/ssr dev` (they use the built packages, so run `pnpm build` first).

## Pull requests

1. Branch from `main`.
2. Add a test that fails without your change. Bugs in rendering or hydration usually belong in `packages/dom/__tests__/regressions.test.tsx` or `ssr-hydration.test.ts`.
3. `pnpm typecheck && pnpm test && pnpm build` must pass.
4. Describe the user-facing change; add a line to `CHANGELOG.md` under "Unreleased".

### Guidelines

- TypeScript strict, small functions, comments that explain *why*.
- Keep server and client in step: anything the client renders as a reactive region must be wrapped in region markers by `@velozjs/ssr`, and elements must be created in the same order on both sides (the end-to-end test in `ssr-hydration.test.ts` checks this).
- Security tests are never removed or weakened.
- No `eval`, `new Function`, `document.write`, or `innerHTML` without `sanitize()`.

## Releasing (maintainers)

Packages are published by CI, never from a laptop: `.github/workflows/publish.yml` uses npm Trusted Publishing (OIDC), so no npm token exists to be stolen, and each package gets a provenance attestation.

1. Bump `version` in every `packages/*/package.json` and add the `CHANGELOG.md` entry.
2. `pnpm release:check` (typecheck, test, build, production audit).
3. Merge to `main`, then tag and push: `git tag v0.1.3 && git push origin v0.1.3`.
4. Approve the `npm` environment in the run (Actions tab): publishing waits for it. Only admins can create `v*` tags.
5. Create the GitHub Release from the tag with the changelog entry.

The workflow publishes every package whose version is not on npm yet. It packs with `pnpm pack`, which replaces the `workspace:^` ranges with real versions.

### Supply chain

- `pnpm-workspace.yaml` sets `minimumReleaseAge` (7 days): a version newer than that is never installed. Hijacked releases are usually pulled within hours.
- Only packages listed in `onlyBuiltDependencies` may run install scripts.
- GitHub Actions are pinned to commit SHAs; Dependabot updates them with the same 7-day cooldown.
- Building and testing need Node 22.22.2 or newer (tsup 9, jsdom 31); the published packages still run on Node 20.
- The published packages have no third-party runtime dependencies. Keep it that way.

## License

By contributing you agree that your contributions are licensed under the MIT License.
