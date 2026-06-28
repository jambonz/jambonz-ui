#!/usr/bin/env node
// design-sync helper: produce a converter-only stylesheet with RELATIVE font paths.
//
// The DS's compiled stylesheet (pkg/public/css/styles.css) references its fonts with
// ABSOLUTE urls — `url("/fonts/objectivity-*.woff2")` — which is correct when Storybook
// serves pkg/public at the web root, but unresolvable to the design-sync converter
// (esbuild/extractFonts resolve url() against the file's directory, and an absolute path
// resolves to the filesystem root, so no woff2 is ever copied and every design renders
// in a fallback font).
//
// This writes pkg/public/css/styles.ds.css with the font urls rewritten to `../fonts/...`
// (resolvable from pkg/public/css/ → pkg/public/fonts/). cfg.cssEntry points at it, so the
// converter ships the real fonts and emits a clean fonts/fonts.css. The only url()s in the
// stylesheet are the @font-face sources, so a scoped replace is safe.
//
// Run AFTER `npm run build` (which regenerates pkg/), BEFORE the converter.
import { readFileSync, writeFileSync, existsSync } from 'node:fs';
import { resolve } from 'node:path';

const src = resolve('pkg/public/css/styles.css');
const dst = resolve('pkg/public/css/styles.ds.css');
if (!existsSync(src)) {
  console.error(`prep-css: ${src} not found — run \`npm run build\` first`);
  process.exit(1);
}
const css = readFileSync(src, 'utf8');
const fixed = css.replace(/url\(\s*(['"]?)\/fonts\//g, 'url($1../fonts/');
const n = (css.match(/url\(\s*['"]?\/fonts\//g) || []).length;
writeFileSync(dst, fixed);
console.error(`prep-css: wrote ${dst} — rewrote ${n} absolute /fonts/ url(s) to ../fonts/`);
