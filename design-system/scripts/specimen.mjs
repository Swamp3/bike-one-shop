// The two generated files that need the brand fonts: fonts.css (@font-face for the self-hosted woff2 in dist/fonts/) and index.html,
// the specimen and token reference page that renders with those fonts. Pure: no file access (build.mjs copies the font files).
import { evaluatePairs, scheme } from './lib.mjs';

/** Latin subset (covers German, the euro sign and the typographic quotes), from @fontsource 5.3.0. */
export const FONTS = [
  { family: 'Space Grotesk', pkg: 'space-grotesk', weights: [600, 700] },
  { family: 'Inter', pkg: 'inter', weights: [400, 600, 700] },
];
export const fontFile = (pkg, weight) => `${pkg}-latin-${weight}-normal.woff2`;

export const fontsCss = (banner) => `/* ${banner} Self-hosted, latin subset, SIL OFL 1.1 (LICENSE-*.txt next to the files). Not loaded by any app yet. */\n${FONTS.flatMap((f) => f.weights.map((w) =>
  `@font-face { font-family: '${f.family}'; font-style: normal; font-display: swap; font-weight: ${w}; src: url(./fonts/${fontFile(f.pkg, w)}) format('woff2'); }`)).join('\n')}\n`;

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
