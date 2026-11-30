// Writes dist/ from tokens/tokens.json: tokens.css, tokens-dark.css, tokens.mjs, tailwind-preset.{cjs,mjs}, tokens.md, fonts.css, index.html
// (the specimen page) and copies the licences of the fonts from node_modules into dist/fonts/. The woff2 files there are the German-only cuts of
// scripts/subset.mjs (npm run fonts, needs pyftsubset), committed, so this build needs no Python.
// `node scripts/build.mjs` writes; `render(source, pairs)` is pure (check.mjs and the tests call it).
import fs from 'node:fs';
import path from 'node:path';
import { evaluatePairs, flatten, isMain, readJson, ROOT, scheme } from './lib.mjs';
import { FONTS, fontFile, fontsCss, page } from './specimen.mjs';

const banner = (v, what) => `GENERATED from design-system v${v} (tokens/tokens.json) by scripts/build.mjs${what}. Do not edit: change the source, then run \`npm run build\` in design-system/ and \`design:sync\` in the app.`;
const block = (list, indent, line) => list.map(line).join('\n').replace(/^/gm, indent);

/** { 'tokens.css': '...', ... } for one tokens.json and pairs.json. */
export function render(source, pairs) {
  const v = source.version, list = flatten(source);
  const groups = [...new Set(list.map((t) => t.group))].map((g) => list.filter((t) => t.group === g));
  const darkList = list.filter((t) => t.dark !== undefined);
  const dark = (indent) => [`${indent}color-scheme: dark;`, ...darkList.map((t) => `${indent}${t.name}: ${t.dark};`)].join('\n');
  const css = `/* ${banner(v, '')} */\n:root {\n${groups.map((g) => block(g, '  ', (t) => `${t.name}: ${t.value};${t.css ? ` /* ${t.css} */` : ''}`)).join('\n\n')}\n}\n`;
  const darkCss = `/* ${banner(v, '')} The dark scheme (the shop imports it, the website does not). An explicit data-theme wins over the system setting. */\n:root[data-theme="dark"] {\n${dark('  ')}\n}\n\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n${dark('    ')}\n  }\n}\n`;
  const mjs = `// ${banner(v, '')}\nexport const version = ${JSON.stringify(v)};\nexport const tokens = ${JSON.stringify(scheme(list, 'light'), null, 2)};\nexport const dark = ${JSON.stringify(scheme(list.filter((t) => t.dark !== undefined), 'dark'), null, 2)};\n`;
  const preset = presetOf(list);
  const tw = `// ${banner(v, '')}\n// Tokens only, every value a var(): the dark scheme needs no second preset. Keys carry a bo prefix so extend never overrides a Tailwind default.\n`;
  return {
    'tokens.css': css, 'tokens-dark.css': darkCss, 'tokens.mjs': mjs,
    'tailwind-preset.cjs': `${tw}module.exports = ${JSON.stringify(preset, null, 2)};\n`,
    'tailwind-preset.mjs': `${tw}export default ${JSON.stringify(preset, null, 2)};\n`,
    'tokens.md': markdown(source, list, pairs), 'fonts.css': fontsCss(banner(v, '')), 'index.html': page(source, list, pairs),
  };
}

const CATEGORY = [['space-', 'spacing'], ['radius', 'borderRadius'], ['text-', 'fontSize'], ['z-', 'zIndex'], ['motion-', 'transitionDuration'], ['container', 'maxWidth'], ['header-h', 'height']];
function presetOf(list) {
  const extend = { colors: { bo: {} }, fontFamily: {} };
  for (const t of list) {
    const name = t.name.slice(2), ref = `var(${t.name})`;
    if (t.group === 'color' || t.group === 'scrim') extend.colors.bo[name] = ref;
    else if (t.group === 'font') extend.fontFamily[`bo-${t.key}`] = [ref];
    else {
      const [prefix, tw] = CATEGORY.find(([p]) => name.startsWith(p)) ?? [];
      if (tw) (extend[tw] ??= {})[`bo-${prefix.endsWith('-') ? name.slice(prefix.length) : name}`] = ref;
    }
  }
  return { theme: { extend } };
}

function markdown(source, list, pairs) {
  const row = (t) => `| \`${t.name}\` | \`${t.value}\` | ${t.dark === undefined ? 'same' : `\`${t.dark}\``} | ${t.description ?? ''} |`;
  const tables = [...new Set(list.map((t) => t.group))].map((g) => `### ${g}\n\n| Token | Light | Dark | Use |\n| --- | --- | --- | --- |\n${list.filter((t) => t.group === g).map(row).join('\n')}\n`);
  const [light, dark] = ['light', 'dark'].map((m) => evaluatePairs(pairs, scheme(list, m)));
  const pairRows = light.map((p, i) => `| \`${p.fg}\` on \`${p.bg}\` | ${p.min}:1 | ${p.use} | ${p.ratio.toFixed(2)} | ${dark[i].ratio.toFixed(2)} |`);
  return `<!-- ${banner(source.version, '')} -->\n# Token reference (v${source.version})\n\n${tables.join('\n')}\n## Contrast pairs (pairs.json, checked in both schemes)\n\n| Pair | Minimum | Use | Light | Dark |\n| --- | --- | --- | --- | --- |\n${pairRows.join('\n')}\n`;
}

/** The files dist/fonts/ must hold: the cut woff2 files (made by scripts/subset.mjs, kept as they are) and the licences (copied from node_modules). */
export const fontCuts = () => FONTS.flatMap((f) => f.weights.map((w) => fontFile(f.pkg, w)));
export const fontSources = () => FONTS.map((f) => ({ name: `LICENSE-${f.pkg}.txt`, from: `node_modules/@fontsource/${f.pkg}/LICENSE` }));

if (isMain(import.meta.url)) {
  const source = readJson('tokens/tokens.json');
  const out = render(source, readJson('pairs.json'));
  fs.mkdirSync(path.join(ROOT, 'dist/fonts'), { recursive: true });
  for (const [name, text] of Object.entries(out)) fs.writeFileSync(path.join(ROOT, 'dist', name), text);
  for (const name of fontCuts()) if (!fs.existsSync(path.join(ROOT, 'dist/fonts', name))) { console.error(`design-system: dist/fonts/${name} is missing: run npm run fonts (needs pyftsubset)`); process.exit(2); }
  for (const { name, from } of fontSources()) {
    if (!fs.existsSync(path.join(ROOT, from))) { console.error(`design-system: ${from} is missing: run npm install in design-system/ (the fonts are devDependencies)`); process.exit(2); }
    fs.copyFileSync(path.join(ROOT, from), path.join(ROOT, 'dist/fonts', name));
  }
  console.log(`design-system: wrote ${Object.keys(out).length} files and ${fontSources().length} licences to dist/ (${fontCuts().length} font files kept) (v${source.version})`);
}
