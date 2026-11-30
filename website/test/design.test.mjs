import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cssParts, declarations, definedTokens, fileProblems } from '../tools/lib/design.mjs';
import { run, syncProblems } from '../tools/checks/design.mjs';

const tokens = new Set(['--ink', '--header-text', '--text-2', '--font-body', '--font-display']);
const css = (rel, body) => fileProblems(rel, body, tokens);

test('cssParts: a .css whole, an .astro only its <style> bodies and style attributes, a .ts none', () => {
  assert.deepEqual(cssParts('a.css', 'x'), ['x']);
  assert.deepEqual(cssParts('a.astro', '<p style="color: red">x</p><style>a { top: 0 }</style>'), ['a { top: 0 }', 'color: red']);
  assert.deepEqual(cssParts('a.ts', 'color: red'), []);
});

test('declarations: skips selectors and at-rules, keeps nested declarations and the last one without a semicolon', () => {
  assert.deepEqual(declarations('/* c: red; */ a:hover { color: var(--ink); } @media (min-width: 48rem) { .x { font: 700 var(--text-2)/1 x } }'),
    [{ prop: 'color', value: 'var(--ink)' }, { prop: 'font', value: '700 var(--text-2)/1 x' }]);
});

test('clean CSS using tokens passes', () => {
  assert.deepEqual(css('src/a.css', 'a { color: var(--ink); background: transparent; border: 1px solid currentColor; font-size: var(--text-2); font: 700 var(--text-2)/1 var(--font-body); }'), []);
});

test('colour literals are named: hex of every length, rgb(), hsl(), named colours; fragment links and comments are not', () => {
  for (const lit of ['#fff', '#ffff', '#ffffff', '#ffffff1a']) assert.match(css('src/a.css', `a { color: ${lit}; }`).join(), /colour literal/, lit);
  assert.match(css('src/a.css', 'a { color: rgb(0 0 0 / 0.5); }').join(), /colour function rgb\(/);
  assert.match(css('src/a.css', 'a { background: linear-gradient(red, var(--ink)); }').join(), /named colour "red" in background/);
  assert.match(css('src/a.astro', '<style>a { border-color: Tomato }</style>').join(), /named colour "tomato"/);
  assert.match(css('src/a.astro', '<p style="color: #fff">x</p>').join(), /colour literal #fff/);
  assert.match(css('src/a.ts', "const c = '#121212';").join(), /colour literal #121212/);
  assert.match(css('src/a.astro', '<meta name="theme-color" content="#121212" />').join(), /colour literal/);
  assert.deepEqual(css('src/a.astro', '<a href="#add-to-cart">x</a><a href="/x/#main">y</a>'), []);
  assert.deepEqual(css('src/a.css', '/* was #fff and rgb(0 0 0) */ a { font-family: var(--font-body); content: "red"; }'), []);
});

test('font sizes must be --text-* tokens, in font-size and in the font shorthand', () => {
  assert.match(css('src/a.css', 'a { font-size: 1rem; }').join(), /font-size: 1rem: use a --text-\* token/);
  assert.match(css('src/a.css', 'a { font-size: clamp(1rem, 2vw, 2rem); }').join(), /font-size/);
  assert.match(css('src/a.css', 'a { font: 700 0.85rem/1 var(--font-body); }').join(), /the size must be a --text-\* token/);
  assert.deepEqual(css('src/a.css', 'a { font-size: inherit; }'), []);
});

test('font families must be font tokens: a literal Roboto, Arial or any family name fails, in font-family and in the font shorthand', () => {
  assert.match(css('src/a.css', "a { font-family: 'Roboto', sans-serif; }").join(), /font-family: 'Roboto', sans-serif: use a font token/);
  assert.match(css('src/a.css', 'a { font-family: Arial; }').join(), /use a font token/);
  assert.match(css('src/a.css', 'a { font: 700 var(--text-2)/1 Roboto Condensed, sans-serif; }').join(), /the family must be a font token/);
  assert.deepEqual(css('src/a.css', 'a { font-family: var(--font-display); } b { font-family: inherit; font: 700 var(--text-2)/1 var(--font-body); }'), []);
});

test('the ch unit is banned (it follows the font, a font swap would move the box); em and rem pass', () => {
  assert.match(css('src/a.css', 'p { max-width: 62ch; }').join(), /max-width: 62ch: no ch unit/);
  assert.match(css('src/a.astro', '<style>h1 { max-width: calc(18ch + 1rem); }</style>').join(), /no ch unit/);
  assert.deepEqual(css('src/a.css', 'p { max-width: 39em; } b { width: 12rem; } i { margin: 0 var(--text-2) 0 0; }'), []);
});

test('var() must name a token; no custom property is defined outside tokens.css, not even a font one', () => {
  assert.match(css('src/a.css', 'a { color: var(--nope); }').join(), /var\(--nope\) is no token/);
  assert.deepEqual(css('src/a.css', 'a { color: var(--ink, red); }'), []);
  assert.match(css('src/a.css', ':root { --mine: 1rem; }').join(), /custom property --mine defined here/);
  assert.match(css('src/styles/interim-fonts.css', ':root { --font-body: Arial; }').join(), /custom property --font-body defined here/);
});

test('definedTokens reads the custom properties of a token file, not those in comments', () => {
  assert.deepEqual([...definedTokens('/* --old: 1 */ :root { --a: 1; --b-c: x; }')].sort(), ['--a', '--b-c']);
});

test('syncProblems: equal copies pass; an edited, a missing and a stale copy are named (deliberate failures)', () => {
  const d = fs.mkdtempSync(path.join(os.tmpdir(), 'design-check-'));
  try {
    const dist = path.join(d, 'dist'), styles = path.join(d, 'styles');
    fs.mkdirSync(dist); fs.mkdirSync(styles);
    for (const n of ['tokens.css', 'tokens.mjs']) { fs.writeFileSync(path.join(dist, n), `${n} v1`); fs.writeFileSync(path.join(styles, n), `${n} v1`); }
    assert.deepEqual(syncProblems(dist, styles), []);
    fs.appendFileSync(path.join(styles, 'tokens.css'), ' hand edit');
    assert.match(syncProblems(dist, styles).join(), /src\/styles\/tokens\.css differs from design-system\/dist\/tokens\.css/);
    fs.rmSync(path.join(styles, 'tokens.mjs'));
    assert.match(syncProblems(dist, styles).join(), /tokens\.mjs is missing: run npm run design:sync/);
    assert.match(syncProblems(path.join(d, 'nowhere'), styles).join(), /is missing: run npm run build in design-system/);
    // the font files: fonts.css and fonts/ of dist are copied, a hand edit, a missing file and a stray file (a leftover Roboto) are named
    const fonts = path.join(d, 'brand-fonts');
    fs.writeFileSync(path.join(styles, 'tokens.mjs'), 'tokens.mjs v1');
    fs.mkdirSync(path.join(dist, 'fonts')); fs.mkdirSync(path.join(fonts, 'fonts'), { recursive: true });
    fs.writeFileSync(path.join(dist, 'fonts.css'), 'f'); fs.writeFileSync(path.join(dist, 'fonts/a.woff2'), 'a');
    fs.writeFileSync(path.join(fonts, 'fonts.css'), 'f'); fs.writeFileSync(path.join(fonts, 'fonts/a.woff2'), 'a');
    fs.writeFileSync(path.join(styles, 'tokens.css'), 'tokens.css v1');
    assert.deepEqual(syncProblems(dist, styles, fonts), []);
    fs.writeFileSync(path.join(fonts, 'fonts/roboto-de-400.woff2'), 'r');
    assert.match(syncProblems(dist, styles, fonts).join(), /roboto-de-400\.woff2 is no file of design-system\/dist\/fonts/);
    fs.rmSync(path.join(fonts, 'fonts/a.woff2')); fs.appendFileSync(path.join(fonts, 'fonts.css'), 'x');
    assert.match(syncProblems(dist, styles, fonts).join(), /brand-fonts\/fonts\.css differs[\s\S]*brand-fonts\/fonts\/a\.woff2 is missing/);
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('the real tree passes the design check', () => {
  const { problems } = run();
  assert.deepEqual(problems, []);
});
