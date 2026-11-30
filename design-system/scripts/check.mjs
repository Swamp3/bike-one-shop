// npm run check: dist/ is what tokens.json builds, every contrast pair of pairs.json passes in the light AND the dark scheme
// (text 4.5:1, controls and the focus ring 3:1, as each pair says), and every dark value is a colour. No dependency.
import fs from 'node:fs';
import path from 'node:path';
import { fontCuts, fontSources, render } from './build.mjs';
import { licenceProblems } from './woff2-name.mjs';
import { FONTS, fontFile, latinFile } from './specimen.mjs';
import { evaluatePairs, flatten, isHex, isMain, readJson, ROOT, scheme } from './lib.mjs';

/** Problems of one tokens.json and pairs.json against the files in `dist` ({ name: text }); [] when all is well. */
export function problemsOf(source, pairs, dist) {
  const problems = [];
  const list = flatten(source);
  for (const t of list) if (t.type === 'color' || t.group === 'color') for (const v of [t.dark].filter(Boolean)) if (!isHex(v)) problems.push(`${t.name}: dark value "${v}" is not a #hex colour`);
  for (const mode of ['light', 'dark']) for (const p of evaluatePairs(pairs, scheme(list, mode))) if (!p.ok) problems.push(`${mode}: ${p.problem}`);
  for (const [name, text] of Object.entries(render(source, pairs))) {
    if (dist[name] === undefined) problems.push(`dist/${name} is missing: run npm run build`);
    else if (dist[name] !== text) problems.push(`dist/${name} is out of date: run npm run build`);
  }
  return problems;
}

if (isMain(import.meta.url)) {
  const source = readJson('tokens/tokens.json'), pairs = readJson('pairs.json');
  const dist = Object.fromEntries(Object.keys(render(source, pairs))
    .flatMap((n) => { const f = path.join(ROOT, 'dist', n); return fs.existsSync(f) ? [[n, fs.readFileSync(f, 'utf8')]] : []; }));
  const problems = problemsOf(source, pairs, dist);
  const pkg = readJson('package.json').version;
  if (pkg !== source.version) problems.push(`package.json version ${pkg} differs from tokens.json version ${source.version}`);
  if (!fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8').includes(`## ${source.version} `)) problems.push(`CHANGELOG.md has no entry for ${source.version}`);
  for (const name of fontCuts()) { // the cut font files: present, and smaller than the latin file they were cut from when that is installed
    const have = path.join(ROOT, 'dist/fonts', name);
    if (!fs.existsSync(have)) problems.push(`dist/fonts/${name} is missing: run npm run fonts`);
    else {
      for (const p of licenceProblems(fs.readFileSync(have))) problems.push(`dist/fonts/${name}: ${p} (the SIL OFL asks for the notices to stay in the file): run npm run fonts`);
      const [f, w] = FONTS.flatMap((x) => x.weights.map((v) => [x, v])).find(([x, v]) => fontFile(x.pkg, v) === name) ?? [];
      const latin = f && path.join(ROOT, 'node_modules/@fontsource', f.pkg, 'files', latinFile(f.pkg, w));
      if (latin && fs.existsSync(latin) && fs.statSync(have).size >= fs.statSync(latin).size) problems.push(`dist/fonts/${name} is not smaller than the latin file it should be cut from: run npm run fonts`);
    }
  }
  for (const { name, from } of fontSources()) { // the licences: present, and equal to node_modules when that is installed
    const have = path.join(ROOT, 'dist/fonts', name), src = path.join(ROOT, from);
    if (!fs.existsSync(have)) problems.push(`dist/fonts/${name} is missing: run npm run build`);
    else if (fs.existsSync(src) && !fs.readFileSync(have).equals(fs.readFileSync(src))) problems.push(`dist/fonts/${name} differs from ${from}: run npm run build`);
  }
  for (const p of problems) console.error(`  ${p}`);
  console.log(problems.length ? `design-system check: FAILED (${problems.length})` : `design-system check: ok (v${source.version}, ${pairs.length} pairs x 2 schemes)`);
  process.exit(problems.length ? 1 : 0);
}
