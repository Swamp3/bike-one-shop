# Stage 1c notes (design system, the website switches to Space Grotesk and Inter)

Branch `website-import`, not pushed. Decisions d100 (fonts) and d101 (checks) in `website/docs/plan.md` and `website/.conversion/state.json`. design-system 1.1.0.

## What was done

- One source for the font files: `design-system/dist/fonts/` (`<family>-de-<weight>.woff2`, five files, OFL texts next to them). `npm run fonts` (`scripts/subset.mjs`) cuts them from the `latin` files of `@fontsource` 5.3.0 with `pyftsubset` (same method and character set as the Roboto cut of d81, every layout feature kept). `pyftsubset` was not on the PATH and fontTools is not installed system-wide; I used the venv from an earlier session in the scratchpad (fontTools 4.60.2 + brotli, the version docs/fonts.md names), so no network was used. The cuts are committed; build, check and the apps need no Python.
- Sizes (bytes): Space Grotesk 600 8,624, 700 8,316; Inter 400 14,644, 600 15,092, 700 15,092; the `latin` files were 13,284, 12,840, 23,664, 24,452, 24,356. Home page fetches Space Grotesk 700 + Inter 400 + Inter 700 = 38,052 (Roboto 400 + 700 + Condensed 700 = 42,564).
- `sync.mjs --app website --fonts` (now what `npm run design:sync` does) copies `fonts.css` and `fonts/` to `website/src/assets/brand-fonts/` (committed). Proof that Cloudflare still builds from `website/` alone: `git archive HEAD:website`, `npm run build` there: 16 pages, the same five woff2 hashes, `dist` identical to the working tree's except `_redirects` (a path in a comment).
- Removed from the website: `@fontsource/roboto` and `roboto-condensed` (package.json, lockfile, node_modules), `src/assets/fonts/`, `src/styles/fonts.css`, `src/styles/interim-fonts.css` and its import. `Base.astro` imports `brand-fonts/fonts.css` and preloads `space-grotesk-de-700` (the only font preload).
- Tokens: `--font-display: 'Space Grotesk', 'Space Grotesk Fallback', Arial, sans-serif`, `--font-body: 'Inter', 'Inter Fallback', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif`; `--text-h1` is `clamp(1.75rem, 1rem + 4vw, 3rem)` (was `clamp(2rem, 1.2rem + 3.6vw, 3.5rem)`).
- Layout: no `--text-*` step other than h1 changed. base.css: headings `hyphens: auto; overflow-wrap: break-word`, `letter-spacing: 0.005em` dropped. Opening hours (`StoreCard`, `[booking]`, `Footer`) use `font-variant-numeric: var(--font-numeric)`. The site shows no prices. `ch` units became `em` (below).
- Checks: see d101. New files `tools/lib/woff2-cmap.mjs` (woff2 cmap reader, no library) and `test/woff2-cmap.test.mjs`; `test/design.test.mjs` extended.

## Metric computation (fallback faces)

Arial is the fallback of every weight (Arial Bold from 600). Per face: `size-adjust` = width of the site's text in the web font / width in Arial; `ascent-override` = hhea ascent / unitsPerEm / size-adjust; `descent-override` likewise with -descent; `line-gap-override` = hhea lineGap (0) / ... = 0.

Font files (fontkitten, hhea): Space Grotesk unitsPerEm 1000, ascent 984, descent -292, lineGap 0. Inter unitsPerEm 2048, ascent 1984, descent -494, lineGap 0. (Arial: 2048, 1854, -434, 67, not used: the overrides replace its own metrics.)

Widths: first attempt summed advance widths from the font files weighted by character frequency (no kerning): Space Grotesk 700 101.87%, Inter 400 106.81%, Inter 700 103.96%. The delayed-font CLS test showed it was off (Space Grotesk kerns a lot), so `scripts/fallback-metrics.mjs` measures in Chrome (canvas `measureText`, kerning on, text of all 16 pages, each text node in the weight and family it really uses; display: the h1 to h3 text, because only headings wrap; weight 600, unused, on the 700 nodes in its own weight). Result (printed by the tool, copied into `FONTS` in `specimen.mjs`):

| Face (fallback of) | width web / Arial (x100 px) | size-adjust | ascent-override | descent-override |
| --- | --- | --- | --- | --- |
| Space Grotesk 700 (Arial Bold) | 414,747 / 414,200 | 100.13% | 984/1000/1.0013 = 98.27% | 292/1000/1.0013 = 29.16% |
| Space Grotesk 600 | 414,398 / 414,200 | 100.05% | 98.35% | 29.19% |
| Inter 400 (Arial) | 2,454,810 / 2,310,252 | 106.26% | 1984/2048/1.0626 = 91.17% | 494/2048/1.0626 = 22.70% |
| Inter 700 (Arial Bold) | 214,010 / 208,695 | 102.55% | 1984/2048/1.0255 = 94.47% | 494/2048/1.0255 = 23.52% |
| Inter 600 | 211,383 / 208,695 | 101.29% | 95.64% | 23.81% |

Other node groups of Space Grotesk 700 for comparison (all text 99.79%, h1 100.68, h2 99.10, h3 100.82, eyebrows 92.65 uppercase): a single number cannot be exact; 100.13 is the heading average. A tuned 100.70 removed one more shifting page view in the stress test; I kept the measured number rather than tuning to the five post titles.

## Layout findings (why the extra changes)

- `ch` follows the font: Inter's zero is 0.631 em, scaled Arial's 0.591 em (Space Grotesk 0.648 vs 0.555), so `max-width: 62ch` (lead paragraphs), `18ch` (home h1), `16ch` (Ueber uns banner h1) changed width at the swap and moved lines (CLS 0.009 on /blog/). Replaced by `39em`, `11.7em`, `10.4em` (the widths they have with the web fonts), and the `design` check bans the `ch` unit.
- At 390 the post "Fahrrad-Ermüdungserscheinungen" (the word is about 410 px at 33 px Space Grotesk) scrolled the page by 50 px (32 px at 320 even with Roboto); hyphenation fixes it ("Ermüdungserscheinungen" splits as Ermüdungsschei-nungen in Chrome) and the smaller phone h1 keeps "Datenschutzerklärung" on one line.
- At 1440 the old 56 px h1 with the 19% wider face set the post title on four lines; the cap is 3rem (48 px): the hero line "Beratung & Service" is 583 px wide (was 578), titles take 3 lines.
- Nav, buttons, cards and footer needed no change: nothing overflowed at 320, 390, 768, 1440 (scan of every element, scrollWidth against clientWidth, 16 pages).

## Proof

All numbers from a scratch build of commit 85b90e8 (`git archive HEAD:website` in the scratchpad, served on :4322) against the working tree (:4321).

- perf (Chrome, home and the post "wann-sich-ein-professioneller-fahrradservice", 1440 and 390, median of 3): see d100. Font bytes 42,564 to 38,052. LCP unchanged within noise (hero poster / post image); at 390 the post's LCP element is its first paragraph now (text, LCP about 50 ms). CLS 0 in all 24 runs. One unthrottled "before" run in each of two cells shows 1576 ms (an outlier of the review server, not a font effect).
- CLS with all woff2 delayed 1.8 s (every page, 390 and 1440): before max 0.0008 (one view), after 0.024 (one view: the post "Sicherheit auf zwei Raedern" at 390, title wraps 5 lines instead of 4); first try had nine views shifting up to 0.029 before the `ch` and h1 changes. Not zero: an average width cannot fix a line within one percent of its box. Honest residual, in `docs/TODO.md`.
- size: passes; note lists `Ư (U+01AF)` and `₂ (U+2082)` as outside the subset (system font). Space Grotesk and Inter both map every German character the pages show (cmap read from the woff2). Red proof: an Inter 400 cut without U+00DF fails `size` with "inter-de-400... has no glyph for ß".
- design red proofs (real tree): the interim file back with the two properties fails; `font-family: 'Roboto'` in Footer.astro fails; a hand edit of `brand-fonts/fonts.css` and a stray `roboto-de-400.woff2` fail (all restored).
- Screenshots: 16 pages x 390/768/1440, bit-stable flags (`--disable-gpu --force-color-profile=srgb --font-render-hinting=none`; two runs of the new build: 48 of 48 identical). Side by side (left before, right after) in `website/review/stage8/` (git-ignored), made from scratchpad scripts. Looked at: home, service, ueber-uns, a post, termin-buchen, 404 at 390 and 1440.
- `ui` (white text on photos, focus rings, 44 px targets, no horizontal scroll), `hit`, `net`, `embeds` in Chrome and WebKit pass with no threshold touched.

## What changed visually (looked at)

Space Grotesk 700 headings are geometric and about 19% wider than Roboto Condensed: the hero headline reads as two calm lines (same width as before at 1440 because the cap dropped to 48 px, smaller on phones); h2 section titles and card names are wider and a little less dense; eyebrows keep their red uppercase and spacing and look squarer. Body text in Inter is wider (about 7% against the old Roboto: 106.3% of Arial against 99.1%), so paragraphs wrap earlier: full-page heights home 390 8,471 to 8,577 px, 768 5,471 to 5,623, 1440 5,235 to 5,286; the structure is unchanged. Buttons and the nav are wider ("Termin buchen" in the nav starts at x=803 instead of 865 at 1440). The BikeOne wordmark (a PNG) is unchanged. Brand names in the pills ("Cervélo", "Specialized") now Space Grotesk.

## Deviations from the brief

- The font files are German-only cuts (as asked) but `pyftsubset` came from an older scratchpad venv, not from a fresh install (no network). Recorded in the report.
- Weights 600 are in the design system but unused by the site: they sit in `src/assets/brand-fonts/` and `dist/_astro/` and are never requested (TODO).
- No latin-ext fonts: the two characters outside the German set fall back to Arial (Roboto had loaded a 15 KB latin-ext file on /datenschutz/ for the single `Ư`; Inter's is 35 KB).
- `design-system` 1.1.0 is a minor release although fonts are visible changes (the table in the README says major for fonts): the tokens were already Space Grotesk and Inter in 1.0.0, no name changed, and the website is the only consumer; noted in the CHANGELOG.
- h1 token changed (`--text-h1`), the one `--text-*` change the brief allowed for the layout; the 11-step scale is untouched.
- The 1c.4 "Chrome flags" screenshots: scripts live in the scratchpad (not in the repo), `npm run screens` is unchanged.

## Not checked

- Real devices (iOS Safari rendering of Space Grotesk and hyphenation, Android Chrome), Firefox, Windows (Arial/ClearType; the fallback faces assume Arial exists).
- `hyphens: auto` needs the browser's German dictionary; where it is missing `overflow-wrap: break-word` breaks the word at the box edge instead (checked in Chrome and WebKit as run by the checks, not on a device).
- The screenshots were taken with reduced motion (hero film paused): the film frames are covered by the `ui` check.
- legal-security-reviewer was not run (fonts, third-party dependency list: the OFL texts are shipped in the repo folder, not served on the site).
