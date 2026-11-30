// Check `design` (pure node, no build needed): the website uses the design system and nothing beside it.
//  (a) src/styles/tokens.css and tokens.mjs are byte-equal to design-system/dist (they are synced copies: npm run design:sync),
//  (b) no colour literal (#hex, rgb(), hsl(), a named colour) and no raw font size in src/**/*.{astro,css,ts} outside the synced files, no allowlist,
//  (c) every var(--x) used in src exists in tokens.css, (d) no custom property is defined outside tokens.css except the one marked
//  interim file that pins today's Roboto stacks until Stage 1c (d96).
import fs from 'node:fs';
import path from 'node:path';
import { isMain, report, ROOT, walk } from '../lib/dist.mjs';
import { definedTokens, fileProblems, INTERIM, interimProblems } from '../lib/design.mjs';

const SYNCED = ['tokens.css', 'tokens.mjs'];

/** Synced files that differ from the design system's dist/: ['src/styles/tokens.css: ...']. */
export function syncProblems(distDir, stylesDir) {
  return SYNCED.flatMap((name) => {
    const from = path.join(distDir, name), to = path.join(stylesDir, name);
    if (!fs.existsSync(from)) return [`${path.relative(ROOT, from)} is missing: run npm run build in design-system/`];
    if (!fs.existsSync(to)) return [`src/styles/${name} is missing: run npm run design:sync`];
    return fs.readFileSync(from).equals(fs.readFileSync(to)) ? [] : [`src/styles/${name} differs from design-system/dist/${name} (a synced copy, never edited by hand): run npm run design:sync`];
  });
}

export function run(distDir = path.join(ROOT, '../design-system/dist'), root = ROOT) {
  const source = path.join(root, 'src'), problems = syncProblems(distDir, path.join(source, 'styles'));
  const tokensFile = path.join(source, 'styles/tokens.css');
  const tokens = definedTokens(fs.existsSync(tokensFile) ? fs.readFileSync(tokensFile, 'utf8') : '');
  let files = 0;
  walk(source, (file, rel) => {
    if (!/\.(astro|css|ts)$/.test(rel) || (rel.startsWith('styles/') && SYNCED.includes(rel.slice('styles/'.length)))) return;
    files++;
    const text = fs.readFileSync(file, 'utf8'), name = `src/${rel}`;
    if (name === INTERIM.file) problems.push(...fileProblems(name, text, tokens, { defines: true }), ...interimProblems(text));
    else problems.push(...fileProblems(name, text, tokens));
  });
  return { problems, note: `${files} source files, ${tokens.size} tokens` };
}

if (isMain(import.meta.url)) { const { problems, note } = run(); process.exit(report('design', problems, note)); }
