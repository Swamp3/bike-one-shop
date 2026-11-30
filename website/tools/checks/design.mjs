// Check `design` (pure node, no build needed): the website uses the design system and nothing beside it.
//  (a) src/styles/tokens.css and tokens.mjs, src/assets/brand-fonts/fonts.css and every file of brand-fonts/fonts/ are byte-equal to design-system/dist
//  (they are synced copies: npm run design:sync, and no other file sits in those folders),
//  (b) no colour literal (#hex, rgb(), hsl(), a named colour), no raw font size and no font family that is not a font token in
//  src/**/*.{astro,css,ts} outside the synced files, no allowlist,
//  (c) every var(--x) used in src exists in tokens.css, (d) no custom property is defined anywhere outside tokens.css.
import fs from 'node:fs';
import path from 'node:path';
import { isMain, report, ROOT, walk } from '../lib/dist.mjs';
import { definedTokens, fileProblems } from '../lib/design.mjs';

const SYNCED = ['tokens.css', 'tokens.mjs'];

/** Synced files that differ from the design system's dist/: ['src/styles/tokens.css: ...']. `fontsDir` (src/assets/brand-fonts) holds fonts.css and fonts/, nothing else. */
export function syncProblems(distDir, stylesDir, fontsDir) {
  const one = (name, from, to, shown) => {
    if (!fs.existsSync(from)) return [`${path.relative(ROOT, from)} is missing: run npm run build in design-system/`];
    if (!fs.existsSync(to)) return [`${shown} is missing: run npm run design:sync`];
    return fs.readFileSync(from).equals(fs.readFileSync(to)) ? [] : [`${shown} differs from design-system/dist/${name} (a synced copy, never edited by hand): run npm run design:sync`];
  };
  const problems = SYNCED.flatMap((name) => one(name, path.join(distDir, name), path.join(stylesDir, name), `src/styles/${name}`));
  if (!fontsDir) return problems;
  const have = (d) => (fs.existsSync(d) ? fs.readdirSync(d) : []);
  problems.push(...one('fonts.css', path.join(distDir, 'fonts.css'), path.join(fontsDir, 'fonts.css'), 'src/assets/brand-fonts/fonts.css'));
  const want = have(path.join(distDir, 'fonts'));
  for (const f of want) problems.push(...one(`fonts/${f}`, path.join(distDir, 'fonts', f), path.join(fontsDir, 'fonts', f), `src/assets/brand-fonts/fonts/${f}`));
  for (const f of have(path.join(fontsDir, 'fonts'))) if (!want.includes(f)) problems.push(`src/assets/brand-fonts/fonts/${f} is no file of design-system/dist/fonts: run npm run design:sync and delete it`);
  return problems;
}

export function run(distDir = path.join(ROOT, '../design-system/dist'), root = ROOT) {
  const source = path.join(root, 'src'), problems = syncProblems(distDir, path.join(source, 'styles'), path.join(source, 'assets/brand-fonts'));
  const tokensFile = path.join(source, 'styles/tokens.css');
  const tokens = definedTokens(fs.existsSync(tokensFile) ? fs.readFileSync(tokensFile, 'utf8') : '');
  let files = 0;
  walk(source, (file, rel) => {
    if (!/\.(astro|css|ts)$/.test(rel) || (rel.startsWith('styles/') && SYNCED.includes(rel.slice('styles/'.length))) || rel === 'assets/brand-fonts/fonts.css') return;
    files++;
    problems.push(...fileProblems(`src/${rel}`, fs.readFileSync(file, 'utf8'), tokens));
  });
  return { problems, note: `${files} source files, ${tokens.size} tokens` };
}

if (isMain(import.meta.url)) { const { problems, note } = run(); process.exit(report('design', problems, note)); }
