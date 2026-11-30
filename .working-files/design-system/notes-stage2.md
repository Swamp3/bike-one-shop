# Stage 2 notes (design system, the shop adopts it)

Branch `website-import`, not pushed. Commits 82fe9ec (2.1, 2.2), 8ce880f (2.3, 2.5), 7ae56c7 (2.6), then the docs commit. design-system 1.2.0. Task 2.4 (type scale, radius) done with the owner's alignment decisions: `notes-stage2-align.md`.

## What was done

- `sync.mjs --app storefront [--fonts]` copies `tokens.css`, `tokens-dark.css`, `tailwind-preset.cjs`, `fonts.css` and `fonts/` into `backend/apps/storefront/src/styles/design-system/` (one folder of copies; `fonts.css` is copied but not imported). `npm run design:sync` in the storefront, `make design-sync` does website and shop.
- `globals.css`: imports `tokens.css` and `tokens-dark.css` with the media `screen` (print stays light without extra rules), the 20 `--bo-*` names are aliases (`--bo-bg: var(--bg)` ...), print block overrides the base tokens. `tailwind.config.js`: preset after `@medusajs/ui-preset`; only `bo.header` stays local (older key for header-bg). No Medusa variable collides with the unprefixed token names (checked against `@medusajs/ui-preset` dist).
- Dark scheme: the shop's mechanism kept (system setting, `data-theme` on `<html>` wins); values now from `tokens-dark.css`.
- Fonts: `next/font/local` (Space Grotesk 600/700 as `--font-brand-display`, Inter 400/600/700 as `--font-brand-body`), display swap, default `adjustFontFallback` (Arial scaled by Next from the font metrics, not the website's measured numbers). Tailwind `font-sans` / `font-heading` = the next/font variable followed by the token stack. h1 to h3 take `font-heading` in the base layer. Medusa's `txt-*` classes (they name "Inter" literally) take `font-sans`. `font-mono` (51 uses) became `tabular-nums`; the price components (line item, unit price, product price) got `tabular-nums` too. Google: no import left, `.next/static/media` holds only the 5 cut files; home, a PDP and the login page each fetch the 5 files, 61,768 bytes, no non-local request (before: not measured, the old build is gone).
- Icons: website `favicon.ico`, `icon-192.png`, `icon-512.png`, `apple-touch-icon.png` in `public/`, linked like the website (ico 48, png 192, apple); `viewport.themeColor` `#121212`. Default share image: `src/app/opengraph-image.png` and `twitter-image.png` = website `og-default.png` (replaces the photo card of ef19aa5). PDP share images unchanged (their own route).
- Logos: white SVG only on the dark chrome (header, checkout header, mobile menu), black SVG only in the print letterhead: both render correctly on their background (rendered on #121212 and #f8f9fa).
- `scripts/design.mjs` + `check-design.mjs` (self-check), `design-baseline.json` (hex 70, rgb/hsl 4, arbitrary colour classes 11); `npm run lint` runs it first; `npm run design`; `make shop-design`.

## Colours (2.2)

Tokens added: `ink-faint` #666e76 / dark #9aa1a8, `header-surface-2` #222222, `header-accent` #ff6b78. Changed (light): `ok` #2b8a3e to #277c38, `wait` #e67700 to #a85700 (the website uses neither). 20 shop pairs in `pairs.json`, all pass in light and dark.

| Pair | before | after |
| --- | --- | --- |
| line-strong on white (control border, 3:1) | #adb5bd 2.07 | #7b848c 3.80 |
| white on accent fill (button label) | #e63946 4.17 | #c92a37 5.43 |
| accent text on white / bg | 4.17 / 3.95 | 5.43 / 5.15 |
| ink-faint text on white / bg / surface-2 | 3.32 / 3.15 / 2.99 | 5.18 / 4.91 / 4.65 |
| ok text on white / ok-bg | 4.37 / 4.07 | 5.22 / 4.86 |
| wait text on wait-bg | 2.69 | 4.67 |
| red on the dark store picker (header-surface) | #e63946 4.00 | #ff6b78 6.05 |
| dark: ink-faint on surface-2 | #868e96 4.21 | #9aa1a8 5.34 |
| dark: line-strong on surface | #606060 2.65 | #7b848c 4.38 |

Component changes: `text-bo-accent` and `bg-bo-accent` (with their border and hover) to `accent-strong` everywhere (selected borders, focus outlines, checkbox accent and tints stay `accent`, 3:1 is enough); the store picker's red to `header-accent`; Medusa's blue `text-ui-fg-interactive` (404 link, sale prices) to `accent-strong`; gallery counter `bg-bo-ink/70` (Tailwind 3 emits nothing for an opacity modifier on a `var()` colour, so the counter was white on light grey) to a `color-mix`; step-nav `text-white` on ok to `text-bo-surface` (white on the dark-scheme ok #51cf66 was 2.01:1); the two dimmed "Click & Collect bald verfuegbar" blocks lose `opacity-60` (text 2.97:1) for a dashed border and ink-muted; the 404 pages' `text-ui-fg-base` (fixed dark grey, 1.05:1 in dark) to `text-bo-ink`. 73 files under `src/app` and `src/modules`, every change a class string (checked by grepping the diff).

## Proof (2.7)

- Screenshots: 10 views (home, PLP `/de/categories/rennraeder`, PDP `cervelo-r5`, standorte, account login, 404, cart, checkout address, delivery, payment) at 390 and 1440, before = a `next build` of d54dd90 (clean tree), after = HEAD, plus dark (system setting emulated). Side by side in `backend/apps/storefront/review/design-stage2/side-by-side/` and `light-vs-dark/`, raw files in `raw/` (git-ignored). Chrome software raster, reduced motion, every non-local request aborted (only js.stripe.com was attempted, on the checkout).
- axe-core (installed in `backend/node_modules` through eslint-plugin-jsx-a11y; WCAG 2.0 to 2.2 A/AA tags), 20 views: before 204 colour-contrast nodes + 12 nested-interactive; after 0 contrast in light and 0 in dark, the same 12 nested-interactive (headless popover button in the header at 390, not colour).
- Red proofs (real tree, restored): `bg-[#ff0000]` in trust-strip fails `npm run lint` (hex 71 > 70, arbitrary 12 > 11); a line appended to the synced `tokens.css` fails; a stray `fonts/jetbrains-mono.woff2` and a `next/font/google` import fail.

## What changed visually (looked at)

Headings and product names: Space Grotesk instead of Oswald (wider, rounder; longer names wrap one line more at 390, e.g. "Specialized Tarmac SL9"); nav category labels Space Grotesk uppercase. Labels, counts and prices that were JetBrains Mono are Inter with tabular figures (brand eyebrows on cards, footer column titles, "8 Produkte", order totals, coupon field). Red text and the primary hero button are the darker accent-strong. Grey hint text is darker; control borders darker. Medusa-blue 404 link is red. Dark scheme works on every view; the product photos keep their white background in dark (they are photos).

## Deviations and open points

- `ok` and `wait` changed value (not in the brief's three failures, found by axe and the pairs); the hero eyebrow keeps `text-bo-accent`: it sits on the fog of the photo (lightest pixel #b4a693) where neither red passes (1.75 / 1.16) and even the white h1 is 2.38; needs a scrim (website rule), open.
- Fonts: Next's computed fallback, not the website's measured `size-adjust`; CLS not measured. `font-medium` (500) on Inter now renders 400 (no 500 file).
- `next lint` was already red at d54dd90: 11 errors in 4 files this work did not touch (cart.ts, global-error.tsx, ...); unchanged.
- The `before` build fetched Inter, Oswald, JetBrains Mono from Google Fonts at build time (what d54dd90 does); the after build makes no such request.
- `website/` gates ran with the review server on :4322 (`REVIEW_URL`), because another session's `astro dev` held :4321.

## Licences (legal-security review findings, 2026-11-30)

**Leaflet (BSD-2-Clause).** The built chunk `dist/_astro/stores-map.*.js` had no copyright notice: the bundler's minifier drops Leaflet's `/* @preserve */` header (Vite sets legal comments to none). `website/astro.config.mjs` now adds Leaflet's own `LICENSE` file (copyright lines, the two conditions, the disclaimer; read from `node_modules/leaflet/LICENSE` so it follows the pinned version) as `build.rolldownOptions.output.postBanner` of the chunk whose modules include `node_modules/leaflet/`. It has to be `postBanner`: `banner` is added before minification and the comment is stripped again (tried). Chunk 151,143 to 152,590 bytes (budget 160 KiB). `size` asserts every lazily loaded JS file holds "Agafonkin", "BSD 2-Clause", the "Redistribution and use in source and binary forms" sentence and the disclaimer's first sentence. The LICENSE spells the first name "Volodymyr", Leaflet's old header "Vladimir"; the assertion uses the surname.
Red proof: `postBanner` renamed (no effect), rebuilt: `size` FAIL (4), one line per missing text; restored, green.

**SIL OFL fonts.** The cuts lost every name record above ID 6 (pyftsubset default), so ID 14 (licence URL) was gone from all five woff2 and ID 0 only survived as the copyright line. `subset.mjs` now passes `--name-IDs=*` (design-system 1.2.1); the `@fontsource` sources have IDs 0 to 6 and 14 but no ID 13 (licence description), so ID 13 cannot be kept and is not asserted. The OFL allows the notices "in the appropriate machine-readable metadata fields within ... binary files", which is what these are; the `LICENSE-*.txt` files stay in the synced source folders only (Astro and Next do not emit them). Glyph set (cmap) and GSUB features of every new file equal the old (compared with fontTools).

| File | before | after |
| --- | --- | --- |
| space-grotesk-de-600 | 8,624 | 8,684 |
| space-grotesk-de-700 | 8,316 | 8,300 |
| inter-de-400 | 14,644 | 14,640 |
| inter-de-600 | 15,092 | 15,140 |
| inter-de-700 | 15,092 | 15,016 |

Checks: `design-system/scripts/woff2-name.mjs` (dependency-free name-table reader, `licenceProblems`) is called by `npm run check` (IDs 0 "Copyright" and 14 /OFL|openfontlicense/); the website `size` check reads the same IDs from the built subset files (`woff2Names` in `tools/lib/woff2-cmap.mjs`); unit tests in both. Red proof: the old `inter-de-400.woff2` put into `design-system/dist/fonts/`: `check` FAILED (1), "name ID 14 (licence URL, the OFL) is missing"; the same file put into `website/dist/_astro/`: `size` FAIL (1), "lacks its OFL name records"; both restored. Synced to the website (`design:sync`) and the shop (`sync.mjs --app storefront --fonts`).
