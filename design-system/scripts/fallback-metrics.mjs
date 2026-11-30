// One-off tool, not part of the build: prints the numbers of the metric-matched fallback faces (size-adjust, ascent-override,
// descent-override, line-gap-override) of the brand fonts against Arial.
//   node scripts/fallback-metrics.mjs <base URL of the served site, e.g. http://localhost:4321> <dist dir of that site> [<dir of Arial.ttf>]
// size-adjust = width of the text in the web font / width of the same text in Arial, measured in Chrome (canvas measureText, kerning included) over every
// text node of every page of the site (display: the h1 to h3 text), per role (display = Space Grotesk, body = Inter) and weight actually used (a weight no rule uses, 600, is measured on the
// nodes of 700, in its own weight). The overrides are the font file's hhea ascent, descent and line gap divided by unitsPerEm and by size-adjust (the fallback face is scaled
// by size-adjust, the overrides apply after the scaling). The result is copied into `fallback` of FONTS in scripts/specimen.mjs.
// Needs: the site served (review server), Playwright (PLAYWRIGHT_MODULE or the path below, system Chrome) and fontkitten (the one font parser that is
// installed, website/node_modules, a dependency of Astro) for the hhea values. No dependency of this package.
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { FONTS, fontFile } from './specimen.mjs';
import { ROOT } from './lib.mjs';

const [base, dist] = process.argv.slice(2);
if (!base || !dist) { console.error('usage: node scripts/fallback-metrics.mjs <base URL> <dist dir of the site>'); process.exit(2); }
const PLAYWRIGHT = process.env.PLAYWRIGHT_MODULE || '/Users/timo.alts/dev/astro-conversion-kit/node_modules/playwright/index.mjs';
const { create } = await import(pathToFileURL(path.resolve(ROOT, '../website/node_modules/fontkitten/dist/index.js')).href);
const { chromium } = await import(PLAYWRIGHT);

const urls = [];
const walk = (d, rel = '') => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.name === '_astro') continue; const r = `${rel}/${e.name}`; if (e.isDirectory()) walk(path.join(d, e.name), r); else if (e.name === 'index.html') urls.push(rel || '/'); else if (e.name.endsWith('.html')) urls.push(r); } };
walk(dist);
const weightsOf = Object.fromEntries(FONTS.map((f) => [f.role, f.weights]));
const faces = FONTS.flatMap((f) => f.weights.map((w) => `${w} 20px "${f.family}"`));
const browser = await chromium.launch({ channel: 'chrome' });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const sums = {}; // `${role} ${weight}` -> { web, arial, nodes } at 100 px
for (const url of urls) {
  await page.goto(new URL(url.endsWith('/') || url.endsWith('.html') ? url : `${url}/`, base).href, { waitUntil: 'load' });
  await page.evaluate((list) => Promise.all(list.map((f) => document.fonts.load(f))), faces);
  const rows = await page.evaluate((weightsOf) => {
    const c = document.createElement('canvas').getContext('2d'), out = [];
    const width = (font, t) => { c.font = font; return c.measureText(t).width; };
    const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
    for (let n; (n = walker.nextNode());) {
      const el = n.parentElement;
      if (!el || ['SCRIPT', 'STYLE'].includes(el.tagName)) continue;
      const cs = getComputedStyle(el);
      let t = n.nodeValue.replace(/\s+/g, ' ').trim();
      if (!t || cs.display === 'none') continue;
      if (cs.textTransform === 'uppercase') t = t.toUpperCase();
      const role = cs.fontFamily.includes('Space Grotesk') ? 'display' : cs.fontFamily.includes('Inter') ? 'body' : null;
      if (!role || (role === 'display' && !el.closest('h1, h2, h3'))) continue; // display: the headings, the only display text that wraps (eyebrows and menu items are short single lines)
      const weight = Number(cs.fontWeight) >= 600 ? Number(cs.fontWeight) : 400, family = role === 'display' ? '"Space Grotesk"' : 'Inter';
      // the node's width in every weight of its family (a weight no rule uses is measured on the nodes of the weight above it)
      out.push({ role, weight, arial: width(`${weight >= 600 ? 'bold' : 'normal'} 100px Arial`, t), web: Object.fromEntries(weightsOf[role].map((w) => [w, width(`${w} 100px ${family}`, t)])) });
    }
    return out;
  }, weightsOf);
  for (const r of rows) { const s = (sums[`${r.role} ${r.weight}`] ??= { web: {}, arial: 0, nodes: 0 }); for (const [w, v] of Object.entries(r.web)) s.web[w] = (s.web[w] ?? 0) + v; s.arial += r.arial; s.nodes++; }
}
await browser.close();

const pct = (v) => `${(v * 100).toFixed(2)}%`;
console.log(`${urls.length} pages`);
for (const f of FONTS) {
  const hhea = create(fs.readFileSync(path.join(ROOT, 'dist/fonts', fontFile(f.pkg, f.weights.at(-1)))));
  for (const w of f.weights) {
    const s = sums[`${f.role} ${w}`] ?? sums[`${f.role} 700`], web = s.web[w] ?? 0;
    const adjust = web / s.arial, upm = hhea.unitsPerEm;
    console.log(`${f.family} ${w}${sums[`${f.role} ${w}`] ? '' : ' (measured on the nodes of 700)'}: ${s.nodes} text nodes, width ${web.toFixed(0)} / Arial ${s.arial.toFixed(0)} (x100 px) => size-adjust ${pct(adjust)}; hhea ${hhea.ascent}/${hhea.descent}/${hhea.lineGap} of ${upm} => ascent-override ${pct(hhea.ascent / upm / adjust)}, descent-override ${pct(-hhea.descent / upm / adjust)}, line-gap-override ${pct(hhea.lineGap / upm / adjust)}`);
  }
}
