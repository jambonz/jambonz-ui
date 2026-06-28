# design-sync notes — @jambonz/ui-kit

Repo-specific gotchas for syncing this design system to claude.ai/design.

## Build environment

- **Storybook 6.5 + webpack4 builder, run under Node 22.** The reference build
  needs `NODE_OPTIONS=--openssl-legacy-provider` (webpack4 uses an MD4 hash that
  OpenSSL 3 / Node 17+ rejects). Without it the build dies with
  `error:0308010C:digital envelope routines::unsupported`.
- **`build-storybook`, not `storybook build`.** SB 6.5's binary is
  `build-storybook` (the unified `storybook build` subcommand is SB 7+). The
  converter's own fallback (`npx storybook build`) therefore CANNOT build this
  repo — we always pre-build the reference ourselves and point `cfg.storybookStatic` at it.
- The DS package build is plain `npm run build` (tsc + sass + rollup). Its
  `package` script relocates `dist/` → `pkg/dist/` and the CSS → `pkg/public/css/`,
  so the converter `--entry` is `./pkg/dist/esm/index.js` and `cfg.cssEntry` is
  `pkg/public/css/styles.css`.

## Story index (index.json) — the SB6 quirk

SB 6.5 does not emit the SB7-style `index.json` the compare harness needs.
`.storybook/main.js` carries `features.buildStoriesJson: true` so the build emits
`stories.json` (v3); `.design-sync/sb-index.mjs` converts that to `index.json`
(v4 `entries`). **Reference rebuild procedure (re-sync):**

```sh
npm run build
NODE_OPTIONS=--openssl-legacy-provider ./node_modules/.bin/build-storybook \
  -c .storybook -o "$(pwd)/.design-sync/sb-reference"
node .design-sync/sb-index.mjs
```

The `features.buildStoriesJson` line in `.storybook/main.js` was ADDED by this
sync. It is a minimal, standard SB feature flag. If you remove it, the rebuild
procedure above stops working (no stories.json → no index.json).

## Title → export mapping

Story titles use display names that differ from the exported component names, so
`cfg.titleMap` maps them: Heading1–6 → H1–H6, Meta → M, MetaSmall → MS,
MetaXtraSmall → MXS, Paragraph → P. Button / ButtonGroup / Icon / IconGroup / Tabs
match their exports directly. `Tabs` lives directly under the "Jambonz UI" title
root, so it groups under `jambonz-ui` rather than a dedicated section — cosmetic.

## Components

15 exports; storied components: Button, ButtonGroup, H1–H6, Icon, IconGroup, M,
MS, MXS, P, Tabs. `Tab` is a subcomponent composed inside Tabs (no standalone
story). `getCssVar` / `classNames` are utility functions, not components.

The `Button` "AsRouterLink" story wraps itself in `BrowserRouter`/`Routes` and
the "WithInlineIcon" story uses a `react-feather` icon — both render
self-contained.

`Button` uses `cfg.overrides.Button.cardMode: "column"` — the AsRouterLink story
renders wider than a grid cell ([GRID_OVERFLOW] wide), so the card lays stories
out one per row at full width.

## Known render warns (triaged — do not treat as new on re-sync)

- **[FONT_MISSING]** `objectivityblack` / `objectivityblack_slanted` (`--font-black`,
  `--font-black-italic`) and `Andale Mono` / `Ubuntu Mono` (`--font-mono`).
  - The "black" weight is referenced by the DS's own SCSS (`src/styles/_vars.scss`)
    but **the woff2 files do not exist anywhere in the repo** — the DS never shipped
    them. `--font-black` falls back to a system font in real jambonz apps too, so the
    bundle is faithful. (Only regular/medium/bold weights + slanted variants ship.)
  - `--font-mono` is a system monospace **stack** (`Consolas, Monaco, "Andale Mono",
    "Ubuntu Mono", monospace`) — those families are intentional OS fallbacks, never
    brand fonts to bundle.
  - Both are non-shippable from repo assets and match the DS's actual rendering;
    accepted, not a config miss. The Storybook reference lacks them too, so the
    compare oracle renders identically on both sides.

## Re-sync risks (what to watch next time)

- **`.storybook/main.js` carries an added `features.buildStoriesJson: true`.** If a
  future edit or upstream merge drops it, `build-storybook` stops emitting
  `stories.json` and `sb-index.mjs` has nothing to convert → no `index.json` → the
  converter finds zero components. Re-add it (see "Story index" above).
- **`.design-sync/overrides/dts.mjs` has a hardcoded allowlist** (`H1`–`H6`, `MS`,
  `MXS`). If the DS adds another terse all-caps/-digit component name (e.g. `H7`, a
  `XL` size), add it to `TERSE_COMPONENTS` or it will be silently dropped as a
  "constant". The fork is a thin wrapper over the stock `dts.mjs` — re-check it still
  re-exports the same API if the bundled converter changes.
- **`pkg/public/css/styles.ds.css` is generated** by `prep-css.mjs` (a scoped
  `/fonts/` → `../fonts/` rewrite of the compiled `styles.css`). It's under the
  regenerated `pkg/`, so it must be re-created after every `npm run build`, before
  the converter. If the DS ever adds non-font absolute `url()`s to its CSS, the
  scoped replace won't touch them — revisit prep-css then.
- **`conventions.md` names real classes/tokens/props** validated against this build.
  On re-sync, re-validate them against the fresh build (grep `txt--*`/`bg--*`/`var(--*)`
  in `_ds_bundle.css`, props in the `.d.ts`s) and fix any that drift.
- The objectivity **black weight and mono fallbacks will stay [FONT_MISSING]** until
  the DS itself ships those font files — not a regression.

## Full re-sync procedure

```sh
npm run build                                   # regenerates pkg/dist + pkg/public/css
node .design-sync/prep-css.mjs                  # → pkg/public/css/styles.ds.css
NODE_OPTIONS=--openssl-legacy-provider ./node_modules/.bin/build-storybook \
  -c .storybook -o "$(pwd)/.design-sync/sb-reference"
node .design-sync/sb-index.mjs                  # stories.json → index.json
# fetch _ds_sync.json from the project → .design-sync/.cache/remote-sync.json, then:
node .ds-sync/resync.mjs --config .design-sync/config.json --node-modules ./node_modules \
  --entry ./pkg/dist/esm/index.js --out ./ds-bundle --remote .design-sync/.cache/remote-sync.json
```
