// The two generated files that need the brand fonts: fonts.css (@font-face for the self-hosted woff2 in dist/fonts/) and index.html,
// the specimen and token reference page that renders with those fonts. Pure: no file access (build.mjs copies the font files).
import { evaluatePairs, scheme } from './lib.mjs';

/** The kept characters: Basic Latin, no-break space, section and copyright signs, guillemets, degree, middle dot, umlauts, ss and e-acute (Cervelo),
 *  en and em dash, typographic quotes (single and double, low and high), bullet, ellipsis, single right guillemet (the breadcrumb arrow), euro, trademark, minus. */
export const GERMAN = 'U+0020-007E,U+00A0,U+00A7,U+00A9,U+00AB,U+00B0,U+00B7,U+00BB,U+00C4,U+00D6,U+00DC,U+00DF,U+00E4,U+00F6,U+00FC,U+00E9,U+2013,U+2014,U+2018-201E,U+2022,U+2026,U+203A,U+20AC,U+2122,U+2212';
/** The same set as a CSS unicode-range (a range of two members is written as a range). */
export const GERMAN_RANGE = GERMAN.replace('U+2013,U+2014', 'U+2013-2014').replace(/,/g, ', ');

/** The brand fonts: German-only subsets (scripts/subset.mjs) of the `latin` files of @fontsource 5.3.0. `fallback` is the metric-matched Arial face of each
 *  weight (measured in Chrome and computed by scripts/fallback-metrics.mjs, printed in percent): size-adjust, ascent-override, descent-override; the line gap is 0 in both fonts (hhea). */
export const FONTS = [
  { family: 'Space Grotesk', pkg: 'space-grotesk', role: 'display', weights: [600, 700], fallback: {
    600: { size: '100.05%', ascent: '98.35%', descent: '29.19%' }, 700: { size: '100.13%', ascent: '98.27%', descent: '29.16%' } } },
  { family: 'Inter', pkg: 'inter', role: 'body', weights: [400, 600, 700], fallback: {
    400: { size: '106.26%', ascent: '91.17%', descent: '22.70%' }, 600: { size: '101.29%', ascent: '95.64%', descent: '23.81%' }, 700: { size: '102.55%', ascent: '94.47%', descent: '23.52%' } } },
];
export const fontFile = (pkg, weight) => `${pkg}-de-${weight}.woff2`;
export const latinFile = (pkg, weight) => `${pkg}-latin-${weight}-normal.woff2`;

/** Arial is the fallback of every weight (Arial Bold from 600 on): it exists on macOS, Windows, iOS and, as Liberation Sans, on most Linux and Android systems. */
const arial = (w) => (w >= 600 ? "local('Arial Bold'), local('Arial-BoldMT')" : "local('Arial'), local('ArialMT')");
export const fontsCss = (banner) => `/* ${banner} Self-hosted, German-only subset (scripts/subset.mjs), SIL OFL 1.1 (LICENSE-*.txt next to the files). The Fallback faces are Arial scaled to the metrics of the web font, so the swap moves no line and no box (CLS). */
${FONTS.flatMap((f) => f.weights.map((w) =>
  `@font-face { font-family: '${f.family}'; font-style: normal; font-display: swap; font-weight: ${w}; src: url(./fonts/${fontFile(f.pkg, w)}) format('woff2'); unicode-range: ${GERMAN_RANGE}; }`)).join('\n')}
${FONTS.flatMap((f) => f.weights.map((w) => {
  const m = f.fallback[w];
  return `@font-face { font-family: '${f.family} Fallback'; font-weight: ${w}; src: ${arial(w)}; size-adjust: ${m?.size}; ascent-override: ${m?.ascent}; descent-override: ${m?.descent}; line-gap-override: 0%; }`;
})).join('\n')}
`;

const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;');

export function page(source, list, pairs) {
  const colours = list.filter((t) => t.group === 'color');
  const swatch = (t) => `<li class="sw"><span class="chip" style="background:var(${t.name})"></span><code>${t.name}</code><small>${esc(t.value)}${t.dark !== undefined ? ` / ${esc(t.dark)}` : ''}</small><small>${esc(t.description ?? '')}</small></li>`;
  const [light, dark] = ['light', 'dark'].map((m) => evaluatePairs(pairs, scheme(list, m)));
  const rows = light.map((p, i) => `<tr><td><code>${p.fg}</code> on <code>${p.bg}</code></td><td>${p.min}:1</td><td>${p.ratio.toFixed(2)}</td><td>${dark[i]?.ratio.toFixed(2)}</td><td>${esc(p.use)}</td></tr>`);
  const table = (g) => `<table><thead><tr><th>Token</th><th>Value</th><th>Use</th></tr></thead><tbody>${list.filter((t) => t.group === g).map((t) => `<tr><td><code>${t.name}</code></td><td><code>${esc(t.value)}</code></td><td>${esc(t.description ?? '')}</td></tr>`).join('')}</tbody></table>`;
  const steps = list.filter((t) => t.group === 'text' && /^\d+$/.test(t.key)).map((t) => `<p style="font-size:var(${t.name});margin:0.25rem 0"><code>${t.name}</code> ${esc(t.value)} The quick brown fox jumps over the lazy dog</p>`).join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>BikeOne design system v${source.version}</title>
<meta name="robots" content="noindex">
<link rel="stylesheet" href="fonts.css">
<link rel="stylesheet" href="tokens.css">
<link rel="stylesheet" href="tokens-dark.css">
<style>
body { margin: 0; padding: var(--space-5); background: var(--bg); color: var(--ink); font: 400 var(--text-base)/1.6 var(--font-body); }
main { max-width: var(--container); margin-inline: auto; }
h1, h2, h3 { font-family: var(--font-display); font-weight: 700; line-height: 1.15; }
h1 { font-size: var(--text-h1); } h2 { font-size: var(--text-h2); margin-top: var(--space-7); } h3 { font-size: var(--text-9); }
a { color: var(--accent-strong); } a:hover { color: var(--accent-strong-hover); }
:focus-visible { outline: 3px solid var(--focus); outline-offset: 3px; }
code { font-family: var(--font-mono); font-size: 0.9em; }
table { border-collapse: collapse; width: 100%; font-size: var(--text-2); } th, td { text-align: left; padding: var(--space-2) var(--space-3); border-bottom: 1px solid var(--line); vertical-align: top; }
ul.sws { list-style: none; padding: 0; display: grid; gap: var(--space-4); grid-template-columns: repeat(auto-fill, minmax(15rem, 1fr)); }
.sw { display: flex; flex-direction: column; gap: var(--space-1); background: var(--surface); border: 1px solid var(--line); border-radius: var(--radius-lg); padding: var(--space-3); }
.sw small { color: var(--ink-muted); } .chip { height: 2.5rem; border-radius: var(--radius); border: 1px solid var(--line-strong); }
.btn { font: 700 var(--text-base)/1.2 var(--font-body); min-height: 2.75rem; padding: var(--space-2) var(--space-5); border-radius: var(--radius); border: 2px solid var(--accent-strong); background: var(--accent-strong); color: var(--accent-ink); }
.btn.ghost { background: transparent; color: var(--ink); border-color: var(--line-strong); }
.bar { display: flex; gap: var(--space-2); } .bar button { font: 600 var(--text-2)/1 var(--font-body); min-height: 2.75rem; padding: 0 var(--space-4); border-radius: var(--radius-pill); border: 1px solid var(--line-strong); background: var(--surface); color: var(--ink); cursor: pointer; }
.num { font-variant-numeric: var(--font-numeric); }
</style>
</head>
<body>
<main>
<h1>BikeOne design system v${source.version}</h1>
<p>Generated from <code>tokens/tokens.json</code>. Fonts: Space Grotesk (display) and Inter (body), self-hosted from <code>fonts/</code>; this page uses no other file and no third party.</p>
<div class="bar" role="group" aria-label="Colour scheme"><button type="button" data-t="light">Light</button><button type="button" data-t="dark">Dark</button><button type="button" data-t="">System</button></div>
<h2>Colour</h2>
<ul class="sws">${colours.map(swatch).join('')}</ul>
<h2>Type</h2>
<h3 style="font-weight:600">Space Grotesk 600 and 700, Inter 400, 600 and 700</h3>
<p style="font-family:var(--font-display);font-weight:700;font-size:var(--text-h2);margin:0">Display 700: Rennrad, Gravelbike, E-Bike</p>
<p style="font-family:var(--font-display);font-weight:600;font-size:var(--text-10);margin:0">Display 600: Service und Werkstatt, ÄÖÜ ß</p>
<p>Body 400: Fahrräder, Beratung und Service in Oldenburg und Osnabrück. <strong style="font-weight:600">Body 600.</strong> <strong>Body 700.</strong></p>
<p class="num">Tabular numerals (<code>--font-numeric</code>): 1.299,00 € 1.111,11 € 8.888,88 €</p>
<p style="font-family:var(--font-mono)">Mono slot (<code>--font-mono</code>, system stack): 0123456789</p>
${steps}
<h2>Controls</h2>
<p><button class="btn" type="button">Primary</button> <button class="btn ghost" type="button">Ghost</button></p>
<h2>Scale</h2>
${['font', 'size', 'text', 'z', 'motion', 'scrim'].map((g) => `<h3>${g}</h3>${table(g)}`).join('')}
<h2>Contrast pairs</h2>
<table><thead><tr><th>Pair</th><th>Minimum</th><th>Light</th><th>Dark</th><th>Use</th></tr></thead><tbody>${rows.join('')}</tbody></table>
</main>
<script>
const root = document.documentElement;
for (const b of document.querySelectorAll('[data-t]')) b.addEventListener('click', () => { b.dataset.t ? root.setAttribute('data-theme', b.dataset.t) : root.removeAttribute('data-theme'); });
</script>
</body>
</html>
`;
}
