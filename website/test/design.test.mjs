import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { cssParts, declarations, definedTokens, fileProblems, interimProblems } from '../tools/lib/design.mjs';
import { run, syncProblems } from '../tools/checks/design.mjs';

const tokens = new Set(['--ink', '--header-text', '--text-2', '--font-body']);
const css = (rel, body, opts) => fileProblems(rel, body, tokens, opts);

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
  assert.deepEqual(css('src/a.css', '/* was #fff and rgb(0 0 0) */ a { font-family: Arial, sans-serif; content: "red"; }'), []);
});

test('font sizes must be --text-* tokens, in font-size and in the font shorthand', () => {
  assert.match(css('src/a.css', 'a { font-size: 1rem; }').join(), /font-size: 1rem: use a --text-\* token/);
  assert.match(css('src/a.css', 'a { font-size: clamp(1rem, 2vw, 2rem); }').join(), /font-size/);
  assert.match(css('src/a.css', 'a { font: 700 0.85rem/1 var(--font-body); }').join(), /the size must be a --text-\* token/);
  assert.deepEqual(css('src/a.css', 'a { font-size: inherit; }'), []);
});

test('var() must name a token; custom properties are only defined in tokens.css and the marked interim file', () => {
  assert.match(css('src/a.css', 'a { color: var(--nope); }').join(), /var\(--nope\) is no token/);
  assert.deepEqual(css('src/a.css', 'a { color: var(--ink, red); }'), []);
  assert.match(css('src/a.css', ':root { --mine: 1rem; }').join(), /custom property --mine defined here/);
  assert.deepEqual(css('src/a.css', ':root { --font-body: Arial; }', { defines: true }), []);
});

test('interimProblems: marker and exactly the two font properties', () => {
  const ok = '/* interim until Stage 1c (d96): Roboto */ :root { --font-display: A; --font-body: B; }';
  assert.deepEqual(interimProblems(ok), []);
  assert.match(interimProblems(ok.replace('interim until', 'x')).join(), /marker comment/);
  assert.match(interimProblems(ok.replace('--font-body: B;', '--font-body: B; --ink: red;')).join(), /may only set/);
  assert.match(interimProblems(ok.replace('--font-body: B;', '')).join(), /does not set --font-body/);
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
  } finally { fs.rmSync(d, { recursive: true, force: true }); }
});

test('the real tree passes the design check', () => {
  const { problems } = run();
  assert.deepEqual(problems, []);
});
