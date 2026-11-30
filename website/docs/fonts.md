# Fonts

Space Grotesk 700 (and 600) for headings, eyebrows and the navigation (`--font-display`), Inter 400, 600 and 700 for running text, buttons and
forms (`--font-body`). Self-hosted woff2, German-only subsets, no request to a third party (decision d100; it supersedes d36, d68 and d81, the
decisions of the first font set). The brand fonts are the owner's decision of 2026-11-30 (d96).

The font files have ONE source: `design-system/` (`scripts/subset.mjs` writes `design-system/dist/fonts/`). The site holds a self-contained copy,
written by `npm run design:sync` (`design-system/scripts/sync.mjs --app website --fonts`) into `src/assets/brand-fonts/` (`fonts.css`, `fonts/`) and
committed, so the Cloudflare Pages build runs from `website/` alone. Never edit those files; the `design` check fails on any difference, and on any
file there that the design system does not have. `Base.astro` imports `brand-fonts/fonts.css` and preloads the one above-the-fold file.

| File (`src/assets/brand-fonts/fonts/`) | Used for | Bytes | The `latin` file it was cut from |
| --- | --- | --- | --- |
| `space-grotesk-de-700.woff2` | every heading, eyebrow, nav link, brand list (preloaded) | 8,300 | 12,840 |
| `inter-de-400.woff2` | running text | 14,640 | 23,664 |
| `inter-de-700.woff2` | buttons, `<strong>`, hours labels | 15,016 | 24,356 |
| `space-grotesk-de-600.woff2`, `inter-de-600.woff2` | not used by any rule today (the shop will); in `dist/` but never requested | 8,684, 15,140 | 13,284, 24,452 |
| `LICENSE-space-grotesk.txt`, `LICENSE-inter.txt` | the SIL OFL 1.1 texts of `@fontsource` (copied from the packages; source only, Astro does not emit them into `dist/`) | | |

Licence notices (design-system 1.2.1): the OFL lets the copyright and the licence travel as machine-readable metadata inside the font file, so the cut keeps the whole name table
(`pyftsubset --name-IDs=*`): ID 0 (copyright) and ID 14 (licence URL) are in every woff2 (the `@fontsource` files have no ID 13). `size` reads them from the built files.

Home page, Chrome: Space Grotesk 700, Inter 400 and Inter 700 are the three files fetched, 38.1 KB (the three files of the first font set were 42.6 KB).
There is no latin-ext file: the Datenschutz text holds one typo character (`Ư`, U+01AF, a broken "ff") and the blog one `₂` (U+2082, in "CO₂"); both
fall back to Arial for that glyph,, as `₂` already did before. `size` names them in its note on every run.

The subset keeps U+0020 to U+007E, no-break space, section and copyright signs, guillemets, degree and middle dot, the umlauts, ss and e-acute
(Cervélo), en and em dash, the typographic quotes (single and double, low and high), bullet, ellipsis, the single right guillemet of the breadcrumbs
(a CSS `content`), euro, trademark and the minus sign (`GERMAN` in `design-system/scripts/specimen.mjs`). `fonts.css` names exactly this range in
`unicode-range`. The `size` check fails when a page shows a character that a full latin file covers and the subset does not, and (since d100)
when a character of the range is not mapped by a subset file: it reads the `cmap` of each woff2 (`tools/lib/woff2-cmap.mjs`).

## Fallbacks and layout shift

`fonts.css` also defines `Space Grotesk Fallback` and `Inter Fallback`: local Arial (Arial Bold from weight 600) scaled to the web font, so the swap
moves no line and no box. `size-adjust` is the width of the text in the web font divided by its width in Arial, measured in Chrome (canvas
`measureText`, kerning included) over every text node of the 16 pages (display: the h1 to h3 text, the only display text that wraps; body: Inter in
the weight each node uses); the three overrides are the font file's hhea ascent, descent and line gap divided by `unitsPerEm` and by `size-adjust`.
The tool is `design-system/scripts/fallback-metrics.mjs` (needs the site served on :4321, Playwright and Arial). Re-run it when a font, a weight or the
site's copy changes a lot, and paste the numbers into `FONTS` in `design-system/scripts/specimen.mjs`.

| Face | size-adjust | ascent-override | descent-override | line-gap-override | hhea (ascent, descent, gap of unitsPerEm) |
| --- | --- | --- | --- | --- | --- |
| Space Grotesk Fallback 700 (Arial Bold) | 100.13% | 98.27% | 29.16% | 0% | 984, -292, 0 of 1000 |
| Inter Fallback 400 (Arial) | 106.26% | 91.17% | 22.70% | 0% | 1984, -494, 0 of 2048 |
| Inter Fallback 700 (Arial Bold) | 102.55% | 94.47% | 23.52% | 0% | same |

(600, unused today, measured on the 700 text in its own weight: Space Grotesk 100.05, 98.35, 29.19; Inter 101.29, 95.64, 23.81.) Arial exists on
macOS, Windows, iOS and, as Liberation Sans, on most Linux and Android systems; where it does not, the next family of the stack is used.

What the swap still moves: an average width cannot fix a line that is within a percent of the box width. With all font files delayed by 1.8 s (every
page at 390 and 1440, Chrome, after the swap) one post title at 390 wraps one line differently (CLS 0.024; the first font set: 0.0008 at worst), the
other 31 views shift nothing; with the preload and a normal connection the headline font is there at the first paint and CLS stays 0 (`npm run perf`).
Two rules keep the rest stable: no `ch` unit anywhere (it follows the font: Inter's zero is 0.631 em, the scaled Arial's 0.591 em, so a `62ch` box would change width at the swap;
the `design` check bans it, use `em` or `rem`), and headings may hyphenate (`hyphens: auto` in `base.css`, so a long German word such as
Ermüdungserscheinungen never pushes the page sideways at 390).

## Tabular numerals

Opening hours (store cards, the two booking pages, the footer) use `font-variant-numeric: var(--font-numeric)` (`tabular-nums`; both fonts have
`tnum`, the subset keeps every layout feature). The site shows no prices; the shop uses the same token for them.

## Re-making the files

`pyftsubset` (fontTools) and `brotli` are a one-off tool, not a dependency of the repository (the design system's `package.json` holds only the two
font packages). In `design-system/`, with a throwaway venv that has `fonttools` and `brotli`:

```
npm install                                   # the two @fontsource packages (pinned)
PYFTSUBSET=/path/to/venv/bin/pyftsubset npm run fonts
npm run build && npm run check && node scripts/sync.mjs --app website --fonts
```

`npm run fonts` runs `pyftsubset <latin file> --unicodes=<GERMAN> --flavor=woff2 --layout-features='*'` for every weight, so kerning and every
other layout feature stay and only glyphs go. Measured with fontTools 4.60.2.
