#!/usr/bin/env node
// design-sync helper: convert Storybook 6.5 stories.json (v3) into the
// index.json (v4 `entries`) format the design-sync compare harness expects.
//
// Storybook 6.5 (webpack4 builder) does not emit index.json; with
// `features.buildStoriesJson: true` in .storybook/main.js it emits stories.json.
// Re-sync rebuild procedure for this repo:
//   NODE_OPTIONS=--openssl-legacy-provider ./node_modules/.bin/build-storybook \
//     -c .storybook -o "$(pwd)/.design-sync/sb-reference"
//   node .design-sync/sb-index.mjs
import { readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const ref = process.argv[2] || '.design-sync/sb-reference';
const src = resolve(ref, 'stories.json');
const dst = resolve(ref, 'index.json');

const s = JSON.parse(readFileSync(src, 'utf8'));
const entries = {};
for (const [id, e] of Object.entries(s.stories ?? {})) {
  const docsOnly = e.parameters?.docsOnly === true;
  entries[id] = {
    id: e.id,
    title: e.title,
    name: e.name,
    importPath: e.importPath,
    type: docsOnly ? 'docs' : 'story',
    tags: e.tags ?? [],
  };
}
writeFileSync(dst, JSON.stringify({ v: 4, entries }, null, 2));
console.error(`wrote ${dst} — ${Object.keys(entries).length} entries`);
