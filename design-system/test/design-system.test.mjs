import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { render } from '../scripts/build.mjs';
import { problemsOf } from '../scripts/check.mjs';
import { evaluatePairs, flatten, ratio, readJson, scheme } from '../scripts/lib.mjs';
import { sync } from '../scripts/sync.mjs';

const source = {
  version: '9.9.9',
  color: { $type: 'color', $extensions: { bikeone: { prefix: '' } },
    bg: { $value: '#ffffff', $extensions: { mode: { dark: '#000000' } } },
    ink: { $value: '#000000', $extensions: { mode: { dark: '#ffffff' }, bikeone: { css: 'text' } } } },
  font: { $type: 'fontFamily', mono: { $value: 'ui-monospace, monospace' } },
  size: { $extensions: { bikeone: { prefix: '' } }, 'space-1': { $value: '0.25rem' } },
};
const pairs = [{ fg: '--ink', bg: '--bg', min: 4.5, use: 'body text' }];

test('flatten: group prefix, empty prefix, dark and css comment', () => {
  assert.deepEqual(flatten(source).map((t) => t.name), ['--bg', '--ink', '--font-mono', '--space-1']);
  assert.equal(flatten(source)[1]?.css, 'text');
  assert.deepEqual(scheme(flatten(source), 'dark'), { '--bg': '#000000', '--ink': '#ffffff', '--font-mono': 'ui-monospace, monospace', '--space-1': '0.25rem' });
});

test('flatten: a duplicate name and a token without a value throw', () => {
  assert.throws(() => flatten({ a: { x: { $value: '1' } }, b: { $extensions: { bikeone: { prefix: 'a' } }, x: { $value: '2' } } }), /duplicate token --a-x/);
  assert.throws(() => flatten({ a: { x: {} } }), /no string \$value/);
});

test('render: light css, dark selectors in both forms, flat module, preset keys', () => {
  const out = render(source, pairs);
  assert.match(out['tokens.css'], /:root \{\n  --bg: #ffffff;\n  --ink: #000000; \/\* text \*\/\n\n  --font-mono: ui-monospace, monospace;\n\n  --space-1: 0.25rem;\n\}\n$/);
  assert.match(out['tokens-dark.css'], /:root\[data-theme="dark"\] \{\n  color-scheme: dark;\n  --bg: #000000;\n  --ink: #ffffff;\n\}/);
  assert.match(out['tokens-dark.css'], /@media \(prefers-color-scheme: dark\) \{\n  :root:not\(\[data-theme="light"\]\) \{\n    color-scheme: dark;\n    --bg: #000000;/);
  assert.doesNotMatch(out['tokens-dark.css'], /--space-1|--font-mono/);
  assert.match(out['tokens.mjs'], /export const dark = \{\n  "--bg": "#000000",\n  "--ink": "#ffffff"\n\};/);
  assert.match(out['tailwind-preset.cjs'], /"bo-mono": \[\n\s+"var\(--font-mono\)"/);
  assert.match(out['tailwind-preset.cjs'], /"spacing": \{\n\s+"bo-1": "var\(--space-1\)"/);
  assert.match(out['tokens.md'], /\| `--ink` on `--bg` \| 4.5:1 \| body text \| 21.00 \| 21.00 \|/);
  assert.equal(render(source, pairs)['tokens.css'], out['tokens.css'], 'deterministic');
});

test('ratio: black on white is 21:1, same colour 1:1', () => {
  assert.equal(Math.round(ratio('#000000', '#ffffff')), 21);
  assert.equal(ratio('#7b848c', '#7b848c'), 1);
});

test('evaluatePairs: names a failing pair and a pair that is no colour', () => {
  const [fail] = evaluatePairs([{ fg: '--ink', bg: '--bg', min: 4.5, use: 'x' }], { '--ink': '#777777', '--bg': '#888888' });
  assert.match(fail?.problem ?? '', /contrast --ink #777777 on --bg #888888 is 1\.\d\d:1, need 4\.5:1 \(x\)/);
  assert.match(evaluatePairs([{ fg: '--nope', bg: '--bg', min: 3, use: 'x' }], { '--bg': '#fff' })[0]?.problem ?? '', /not a token or colour/);
});

test('problemsOf: clean tree is green; stale dist, a missing file and a dark pair that fails are named (deliberate failures)', () => {
  const dist = render(source, pairs);
  assert.deepEqual(problemsOf(source, pairs, dist), []);
  assert.match(problemsOf(source, pairs, { ...dist, 'tokens.css': `${dist['tokens.css']} ` }).join(), /dist\/tokens\.css is out of date/);
  const { 'tokens.mjs': _gone, ...partial } = dist;
  assert.match(problemsOf(source, pairs, partial).join(), /dist\/tokens\.mjs is missing/);
  const bad = structuredClone(source);
  bad.color.ink.$extensions.mode.dark = '#000001'; // dark text on a dark background
  assert.match(problemsOf(bad, pairs, render(bad, pairs)).join(), /^dark: contrast --ink #000001 on --bg #000000 is 1\.00:1, need 4\.5:1/);
  bad.color.ink.$extensions.mode.dark = 'white';
  assert.match(problemsOf(bad, pairs, render(bad, pairs)).join(), /dark value "white" is not a #hex colour/);
});

test('sync: copies, reports a difference, --check writes nothing', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'ds-sync-'));
  try {
    fs.mkdirSync(path.join(root, 'website/src/styles'), { recursive: true });
    assert.equal(sync('website', { check: true, root }).length, 2);
    assert.equal(fs.existsSync(path.join(root, 'website/src/styles/tokens.css')), false);
    assert.equal(sync('website', { root }).length, 2);
    assert.deepEqual(sync('website', { root }), []);
    fs.appendFileSync(path.join(root, 'website/src/styles/tokens.css'), '/* hand edit */');
    assert.deepEqual(sync('website', { check: true, root }), ['website/src/styles/tokens.css']);
    assert.throws(() => sync('admin', { root }), /unknown app/);
    assert.equal(sync('storefront', { check: true, root }).length, 3, 'the shop takes tokens.css, tokens-dark.css and the Tailwind preset');
    assert.equal(sync('website', { root, fonts: true }).length, 9, 'the hand-edited tokens.css, fonts.css and the 7 files of fonts/');
    assert.ok(fs.existsSync(path.join(root, 'website/src/assets/brand-fonts/fonts/inter-de-400.woff2')));
  } finally { fs.rmSync(root, { recursive: true, force: true }); }
});

test('render: fonts.css has one face and one Arial fallback face per weight, the specimen page names the fonts and escapes values', () => {
  const out = render({ ...source, font: { ...source.font, body: { $value: "'Inter', <b>" } } }, pairs);
  assert.equal((out['fonts.css'].match(/@font-face/g) ?? []).length, 10, '5 web faces and 5 fallback faces');
  assert.match(out['fonts.css'], /font-family: 'Space Grotesk'; .*font-weight: 700; src: url\(\.\/fonts\/space-grotesk-de-700\.woff2\) format\('woff2'\); unicode-range: U\+0020-007E, U\+00A0.*U\+2013-2014/);
  assert.match(out['fonts.css'], /font-family: 'Inter Fallback'; font-weight: 400; src: local\('Arial'\), local\('ArialMT'\); size-adjust: 106\.26%; ascent-override: 91\.17%; descent-override: 22\.70%; line-gap-override: 0%;/);
  assert.match(out['fonts.css'], /font-family: 'Space Grotesk Fallback'; font-weight: 700; src: local\('Arial Bold'\)/);
  assert.match(out['index.html'], /<link rel="stylesheet" href="fonts\.css">/);
  assert.match(out['index.html'], /&lt;b>/);
  assert.doesNotMatch(out['index.html'], /https?:\/\//);
});

test('the real font tokens name the web font, its metric-matched Fallback face (defined in fonts.css) and a generic family', () => {
  const real = readJson('tokens/tokens.json'), out = render(real, readJson('pairs.json')), vars = Object.fromEntries(flatten(real).map((t) => [t.name, t.value]));
  assert.equal(vars['--font-display'], "'Space Grotesk', 'Space Grotesk Fallback', Arial, sans-serif");
  assert.match(vars['--font-body'] ?? '', /^'Inter', 'Inter Fallback', system-ui, .*, sans-serif$/);
  for (const family of ["'Space Grotesk Fallback'", "'Inter Fallback'", "'Space Grotesk'", "'Inter'"]) assert.ok(out['fonts.css'].includes(`font-family: ${family};`), family);
});

test('every font file named by the build exists in dist/fonts (and carries its licence), cut from the latin file', async () => {
  const { fontCuts, fontSources } = await import('../scripts/build.mjs');
  for (const name of [...fontCuts(), ...fontSources().map((f) => f.name)]) assert.ok(fs.existsSync(path.join(import.meta.dirname, '../dist/fonts', name)), name);
  assert.equal(fs.readdirSync(path.join(import.meta.dirname, '../dist/fonts')).filter((f) => f.endsWith('.woff2')).length, fontCuts().length, 'no latin file left next to the cuts');
  assert.match(fs.readFileSync(path.join(import.meta.dirname, '../dist/fonts/LICENSE-inter.txt'), 'utf8'), /SIL OPEN FONT LICENSE Version 1\.1/);
});

test('every font cut keeps its OFL name records (copyright and licence URL), and the reader refuses what is not woff2', async () => {
  const { licenceProblems, woff2Names } = await import('../scripts/woff2-name.mjs');
  const dir = path.join(import.meta.dirname, '../dist/fonts');
  for (const f of fs.readdirSync(dir).filter((n) => n.endsWith('.woff2'))) assert.deepEqual(licenceProblems(fs.readFileSync(path.join(dir, f))), [], f);
  assert.match(woff2Names(fs.readFileSync(path.join(dir, 'inter-de-400.woff2'))).get(14) ?? '', /openfontlicense/);
  assert.throws(() => woff2Names(Buffer.alloc(60)), /not a woff2 file/);
});
