// Writes dist/ from tokens/tokens.json: tokens.css, tokens-dark.css, tokens.mjs, tailwind-preset.{cjs,mjs}, tokens.md.
// `node scripts/build.mjs` writes; `render(source, pairs)` is pure (check.mjs and the tests call it).
import fs from 'node:fs';
import path from 'node:path';
import { evaluatePairs, flatten, isMain, readJson, ROOT, scheme } from './lib.mjs';

const banner = (v, what) => `GENERATED from design-system v${v} (tokens/tokens.json) by scripts/build.mjs${what}. Do not edit: change the source, then run \`npm run build\` in design-system/ and \`design:sync\` in the app.`;
const block = (list, indent, line) => list.map(line).join('\n').replace(/^/gm, indent);

/** { 'tokens.css': '...', ... } for one tokens.json and pairs.json. */
export function render(source, pairs) {
  const v = source.version, list = flatten(source);
  const groups = [...new Set(list.map((t) => t.group))].map((g) => list.filter((t) => t.group === g));
  const darkList = list.filter((t) => t.dark !== undefined);
  const dark = (indent) => [`${indent}color-scheme: dark;`, ...darkList.map((t) => `${indent}${t.name}: ${t.dark};`)].join('\n');
  const css = `/* ${banner(v, '')} */\n:root {\n${groups.map((g) => block(g, '  ', (t) => `${t.name}: ${t.value};${t.css ? ` /* ${t.css} */` : ''}`)).join('\n\n')}\n}\n`;
  const darkCss = `/* ${banner(v, '')} The dark scheme: no app imports it yet. An explicit data-theme wins over the system setting. */\n:root[data-theme="dark"] {\n${dark('  ')}\n}\n\n@media (prefers-color-scheme: dark) {\n  :root:not([data-theme="light"]) {\n${dark('    ')}\n  }\n}\n`;
  const mjs = `// ${banner(v, '')}\nexport const version = ${JSON.stringify(v)};\nexport const tokens = ${JSON.stringify(scheme(list, 'light'), null, 2)};\nexport const dark = ${JSON.stringify(scheme(list.filter((t) => t.dark !== undefined), 'dark'), null, 2)};\n`;
  const preset = presetOf(list);
  const tw = `// ${banner(v, '')}\n// Tokens only, every value a var(): the dark scheme needs no second preset. Keys carry a bo prefix so extend never overrides a Tailwind default.\n`;
  return {
    'tokens.css': css, 'tokens-dark.css': darkCss, 'tokens.mjs': mjs,
    'tailwind-preset.cjs': `${tw}module.exports = ${JSON.stringify(preset, null, 2)};\n`,
    'tailwind-preset.mjs': `${tw}export default ${JSON.stringify(preset, null, 2)};\n`,
    'tokens.md': markdown(source, list, pairs),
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

if (isMain(import.meta.url)) {
  const out = render(readJson('tokens/tokens.json'), readJson('pairs.json'));
  fs.mkdirSync(path.join(ROOT, 'dist'), { recursive: true });
  for (const [name, text] of Object.entries(out)) fs.writeFileSync(path.join(ROOT, 'dist', name), text);
  console.log(`design-system: wrote ${Object.keys(out).length} files to dist/ (v${readJson('tokens/tokens.json').version})`);
}
