# Changelog

Versioning: patch = invisible value change, minor = new token or output, major = a rename, a removal or a change visitors see.

## 1.0.0 (2026-11-30)

- First version, extracted from the website's `tokens.css` with no visual change: the generated `tokens.css` equals the old file apart from the header, the new font stacks and the added tokens.
- New tokens for values that were hard-coded in the website: `--header-line-strong`, `--focus-on-dark`, `--header-hover`, `--header-outline`, `--scrim-*`, `--radius-pill`, `--text-*`, `--z-*`, `--motion-slow`.
- Brand fonts `--font-display` (Space Grotesk) and `--font-body` (Inter); `--font-mono` (system stack, a slot) and `--font-numeric`. `--font-head` is renamed `--font-display`.
- Dark scheme defined (`tokens-dark.css`), contrast-checked, not enabled in any app.
- Outputs: CSS, JS module, Tailwind preset, fonts, specimen page, token reference.
