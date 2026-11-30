# Changelog

Versioning: patch = invisible value change, minor = new token or output, major = a rename, a removal or a change visitors see.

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
