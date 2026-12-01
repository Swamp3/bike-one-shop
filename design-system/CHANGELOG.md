# Changelog

Versioning: patch = invisible value change, minor = new token or output, major = a rename, a removal or a change visitors see.

## 1.3.0 (2026-12-01)

- New tokens `--button-bg` (`#c92a37`), `--button-bg-hover` (`#a8222d`) and `--button-ink` (`#ffffff`) for the primary button, the same value in both schemes (owner decision): the shop's dark scheme no longer turns the button pink with a dark label and a lighter hover, it looks like the website's. `--accent-strong`, `--accent-strong-hover` and `--accent-ink` keep their values; `--accent-strong` stays the link and eyebrow colour (lighter in dark, 4.5:1 as text).
- Both apps' `.btn` and `.btn:hover` use the new tokens (website: no visible change, it has only the light scheme).
- `pairs.json`: 4 pairs (the label on the fill and on the hover fill, the fill against `--bg` and `--header-bg`), checked in both schemes. The fill against `--surface-2` in dark is not a pair (below 3:1); a labelled button needs no fill contrast (WCAG 1.4.11), see the guidelines, section 6.

## 1.2.1 (2026-11-30)

- The font cuts keep the font's whole name table (`--name-IDs='*'` in `scripts/subset.mjs`): the OFL copyright (ID 0) and licence URL (ID 14) are in every woff2 again (pyftsubset drops IDs 7 and up by default, the 1.1.0 and 1.2.0 cuts lost ID 14). The glyphs, cmap and layout features are unchanged; the files are 4 to 60 bytes different in size. `npm run check` fails when a cut lacks ID 0 or ID 14. The `@fontsource` files carry no ID 13 (licence description), so none can be kept.

## 1.2.0 (2026-11-30)

- The shop (`backend/apps/storefront`) adopts the design system (Stage 2): `sync.mjs --app storefront [--fonts]` copies `tokens.css`, `tokens-dark.css`, `tailwind-preset.cjs` and the fonts into `src/styles/design-system/`. The shop enables the dark scheme (owner decision); the website does not.
- New tokens the shop needs: `--ink-faint` (`#666e76`, dark `#9aa1a8`; the shop's old `#868e96` failed 4.5:1 as text), `--header-surface-2` (`#222222`), `--header-accent` (`#ff6b78`, accent text on the dark chrome).
- `--ok` `#2b8a3e` to `#277c38` and `--wait` `#e67700` to `#a85700` (light scheme), so both pass 4.5:1 as text on every surface and on their `-bg`; the shop shows them as text. The website does not use either token, so it does not change; minor, not major, for that reason (as in 1.1.0).
- `pairs.json`: 20 pairs of the shop (ink-faint, ok, wait, labels on ok and ink fills, selected borders, the header-surface-2 and header-accent pairs), checked in both schemes like the rest.

## 1.1.0 (2026-11-30)

- The website switches to the brand fonts (visible change; the font tokens were already Space Grotesk and Inter in 1.0.0, the website pinned Roboto until now). Minor, not major: no token was renamed or removed, and the only app that used the old stacks is the website, which moves with this release.
- `--font-display` is `'Space Grotesk', 'Space Grotesk Fallback', Arial, sans-serif`, `--font-body` is `'Inter', 'Inter Fallback', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif`.
- `dist/fonts.css` now carries `unicode-range` (the German set) and the metric-matched fallback faces `Space Grotesk Fallback` and `Inter Fallback` (Arial with `size-adjust`, `ascent-override`, `descent-override`, `line-gap-override`; numbers from `scripts/fallback-metrics.mjs`).
- `dist/fonts/` holds the German-only cuts (`<family>-de-<weight>.woff2`, 8.3 to 15.1 KB instead of 12.8 to 24.5 KB) made by `npm run fonts` (`scripts/subset.mjs`, pyftsubset, a one-off tool); the full latin files are no longer shipped. `check` verifies that the cuts exist and are smaller than their source.
- `--font-numeric` is in use (opening hours); its description names times and hours.

## 1.0.0 (2026-11-30)

- First version, extracted from the website's `tokens.css` with no visual change: the generated `tokens.css` equals the old file apart from the header, the new font stacks and the added tokens.
- New tokens for values that were hard-coded in the website: `--header-line-strong`, `--focus-on-dark`, `--header-hover`, `--header-outline`, `--scrim-*`, `--radius-pill`, `--text-*`, `--z-*`, `--motion-slow`.
- Brand fonts `--font-display` (Space Grotesk) and `--font-body` (Inter); `--font-mono` (system stack, a slot) and `--font-numeric`. `--font-head` is renamed `--font-display`.
- Dark scheme defined (`tokens-dark.css`), contrast-checked, not enabled in any app.
- Outputs: CSS, JS module, Tailwind preset, fonts, specimen page, token reference.
