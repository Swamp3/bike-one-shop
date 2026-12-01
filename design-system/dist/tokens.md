<!-- GENERATED from design-system v1.3.0 (tokens/tokens.json) by scripts/build.mjs. Do not edit: change the source, then run `npm run build` in design-system/ and `design:sync` in the app. -->
# Token reference (v1.3.0)

### color

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--bg` | `#f8f9fa` | `#121212` | page background |
| `--surface` | `#ffffff` | `#1e1e1e` | cards, panels, the alternate section background |
| `--surface-2` | `#f1f3f5` | `#2c2c2c` | recessed areas, hover fill |
| `--line` | `#dee2e6` | `#3d3d3d` | hairlines and card borders (decorative, no contrast rule) |
| `--line-strong` | `#7b848c` | `#7b848c` | border of a control (ghost button): 3:1 against the surfaces |
| `--ink` | `#212529` | `#f8f9fa` | body text |
| `--ink-muted` | `#495057` | `#ced4da` | lead text, dates, breadcrumbs |
| `--ink-faint` | `#666e76` | `#9aa1a8` | the shop's third text level (hints, counts, small labels): 4.5:1 on every surface; the shop's old #868e96 was 3.32:1 |
| `--accent` | `#e63946` | `#e63946` | focus ring and the current-page bar; as text on white it is only 4.17:1, so text and buttons use accent-strong |
| `--accent-strong` | `#c92a37` | `#ff6b78` | links, eyebrows and small red fills (badges); dark: lighter, so it reads as text on dark surfaces. The primary button fill is button-bg |
| `--accent-strong-hover` | `#a8222d` | `#ff8a94` | hover of accent-strong |
| `--accent-ink` | `#ffffff` | `#121212` | label on an accent-strong fill (badges) |
| `--button-bg` | `#c92a37` | `#c92a37` | fill and border of the primary button, the same in both schemes like on the website: only link text (accent-strong) gets lighter in dark, the fill does not need to because its label carries the contrast |
| `--button-bg-hover` | `#a8222d` | `#a8222d` | hover of button-bg (darker in both schemes) |
| `--button-ink` | `#ffffff` | `#ffffff` | label on a button-bg fill, the same in both schemes |
| `--ok` | `#277c38` | `#51cf66` | status "available": text, icon and fill (label on it: surface); 4.5:1 on the surfaces and on ok-bg (was #2b8a3e, 4.07:1 on ok-bg) |
| `--ok-bg` | `#ebfbee` | `#193420` | background of the ok status |
| `--wait` | `#a85700` | `#fcc419` | status "wait": text, icon and border; 4.5:1 on the surfaces and on wait-bg (was #e67700, 2.69:1 on wait-bg) |
| `--wait-bg` | `#fff3bf` | `#3b2d0d` | background of the wait status |
| `--focus` | `#e63946` | `#ff6b78` | focus ring on the surfaces |
| `--header-bg` | `#121212` | same | header, footer and hero: always dark chrome, in both schemes |
| `--header-surface` | `#1e1e1e` | same | menu panel |
| `--header-surface-2` | `#222222` | same | search field and hover fill inside the menu panel (shop) |
| `--header-line` | `#333333` | same | hairlines on the dark chrome |
| `--header-text` | `#ffffff` | same | text on the dark chrome |
| `--header-muted` | `#c2c2c2` | same | secondary text on the dark chrome |
| `--header-line-strong` | `#6b6b6b` | same | border of a control on the dark chrome (menu button, ghost button): 3:1 against header-bg |
| `--header-accent` | `#ff6b78` | same | accent text and icons on the dark chrome and over the hero photo (accent-strong is too dark there): 4.5:1 on header-bg, header-surface and header-surface-2 |
| `--focus-on-dark` | `#ffffff` | same | focus ring on the dark chrome and the hero |
| `--header-hover` | `rgb(255 255 255 / 0.102)` | same | hover fill of a ghost button on the dark chrome (white at 10 %) |
| `--header-outline` | `rgb(255 255 255 / 0.502)` | same | outline of a control over a photo (white at 50 %) |

### font

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--font-display` | `'Space Grotesk', 'Space Grotesk Fallback', Arial, sans-serif` | same | headings, eyebrows, nav (Space Grotesk 600 and 700); the Fallback face is Arial scaled to the font's metrics (fonts.css), so the swap moves nothing |
| `--font-body` | `'Inter', 'Inter Fallback', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif` | same | running text, buttons, forms (Inter 400, 600 and 700); the Fallback face is Arial scaled to the font's metrics (fonts.css) |
| `--font-mono` | `ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` | same | a slot, not a loaded face: system monospace, used nowhere yet (how to retrofit JetBrains Mono: README) |
| `--font-numeric` | `tabular-nums` | same | font-variant-numeric for prices, times and opening hours, where numbers must line up: font-variant-numeric: var(--font-numeric); both brand fonts have tabular figures |

### size

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--space-1` | `0.25rem` | same |  |
| `--space-2` | `0.5rem` | same |  |
| `--space-3` | `0.75rem` | same |  |
| `--space-4` | `1rem` | same |  |
| `--space-5` | `1.5rem` | same |  |
| `--space-6` | `2rem` | same |  |
| `--space-7` | `3rem` | same |  |
| `--space-8` | `4.5rem` | same |  |
| `--radius` | `0.5rem` | same |  |
| `--radius-lg` | `1rem` | same |  |
| `--radius-pill` | `999px` | same | pills (brand list, round buttons) |
| `--container` | `72rem` | same |  |
| `--header-h` | `4rem` | same |  |

### scrim

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--scrim-12` | `rgb(18 18 18 / 0.122)` | same | shade over a photo (header-bg colour): the ladder is named by opacity in percent; the alphas are the old hex alphas written with 3 decimals, so the 8-bit value is unchanged |
| `--scrim-20` | `rgb(18 18 18 / 0.2)` | same |  |
| `--scrim-31` | `rgb(18 18 18 / 0.314)` | same |  |
| `--scrim-40` | `rgb(18 18 18 / 0.4)` | same |  |
| `--scrim-70` | `rgb(18 18 18 / 0.702)` | same |  |
| `--scrim-73` | `rgb(18 18 18 / 0.733)` | same |  |
| `--scrim-85` | `rgb(18 18 18 / 0.851)` | same |  |
| `--scrim-90` | `rgb(18 18 18 / 0.902)` | same |  |
| `--scrim-94` | `rgb(18 18 18 / 0.941)` | same |  |

### text

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--text-1` | `0.85rem` | same | one step per font size the website uses today; Stage 1b consolidates them |
| `--text-2` | `0.9rem` | same |  |
| `--text-3` | `0.95rem` | same |  |
| `--text-4` | `1.05rem` | same |  |
| `--text-5` | `1.075rem` | same |  |
| `--text-6` | `1.1rem` | same |  |
| `--text-7` | `1.15rem` | same |  |
| `--text-8` | `1.25rem` | same |  |
| `--text-9` | `1.35rem` | same |  |
| `--text-10` | `1.5rem` | same |  |
| `--text-11` | `1.6rem` | same |  |
| `--text-base` | `1rem` | same | body size |
| `--text-h1` | `clamp(1.75rem, 1rem + 4vw, 3rem)` | same | h1: Space Grotesk is about 19 % wider than the condensed face it replaced, so the size is smaller (31.6 px at 390, was 33.2; 46.7 px at 768, was 46.8; 48 px from 800 px, was 56) and every line keeps the old footprint; the longest German heading words (Datenschutzerklärung) fit a 390 px phone |
| `--text-h2` | `clamp(1.6rem, 1.1rem + 2vw, 2.4rem)` | same | h2 |

### z

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--z-under` | `-2` | same | photo and film behind the copy |
| `--z-shade` | `-1` | same | scrim between photo and copy |
| `--z-raised` | `2` | same | a control on top of the hero (pause button) |
| `--z-header` | `50` | same | sticky header |
| `--z-skip` | `100` | same | skip link |

### motion

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--motion-slow` | `0.6s` | same | fade of the hero film |

## Contrast pairs (pairs.json, checked in both schemes)

| Pair | Minimum | Use | Light | Dark |
| --- | --- | --- | --- | --- |
| `--ink` on `--bg` | 4.5:1 | body text | 14.63 | 17.77 |
| `--ink-muted` on `--bg` | 4.5:1 | lead text, dates, breadcrumbs | 7.76 | 12.54 |
| `--accent-strong` on `--bg` | 4.5:1 | links and eyebrows | 5.15 | 6.80 |
| `--accent-strong-hover` on `--bg` | 4.5:1 | link hover | 6.80 | 8.31 |
| `--focus` on `--bg` | 3:1 | focus ring on light surfaces | 3.95 | 6.80 |
| `--line-strong` on `--bg` | 3:1 | ghost button border | 3.61 | 4.93 |
| `--ink` on `--surface` | 4.5:1 | body text | 15.43 | 15.82 |
| `--ink-muted` on `--surface` | 4.5:1 | lead text, dates, breadcrumbs | 8.18 | 11.16 |
| `--accent-strong` on `--surface` | 4.5:1 | links and eyebrows | 5.43 | 6.05 |
| `--accent-strong-hover` on `--surface` | 4.5:1 | link hover | 7.16 | 7.39 |
| `--focus` on `--surface` | 3:1 | focus ring on light surfaces | 4.17 | 6.05 |
| `--line-strong` on `--surface` | 3:1 | ghost button border | 3.80 | 4.38 |
| `--ink` on `--surface-2` | 4.5:1 | body text | 13.87 | 13.25 |
| `--ink-muted` on `--surface-2` | 4.5:1 | lead text, dates, breadcrumbs | 7.35 | 9.35 |
| `--accent-strong` on `--surface-2` | 4.5:1 | links and eyebrows | 4.88 | 5.07 |
| `--accent-strong-hover` on `--surface-2` | 4.5:1 | link hover | 6.44 | 6.19 |
| `--focus` on `--surface-2` | 3:1 | focus ring on light surfaces | 3.75 | 5.07 |
| `--line-strong` on `--surface-2` | 3:1 | ghost button border | 3.42 | 3.67 |
| `--accent-ink` on `--accent-strong` | 4.5:1 | button label | 5.43 | 6.80 |
| `--accent-ink` on `--accent-strong-hover` | 4.5:1 | button label on hover | 7.16 | 8.31 |
| `--button-ink` on `--button-bg` | 4.5:1 | primary button label | 5.43 | 5.43 |
| `--button-ink` on `--button-bg-hover` | 4.5:1 | primary button label on hover | 7.16 | 7.16 |
| `--button-bg` on `--bg` | 3:1 | primary button fill against the page | 5.15 | 3.45 |
| `--button-bg` on `--header-bg` | 3:1 | primary button fill on the dark chrome | 3.45 | 3.45 |
| `--header-text` on `--header-bg` | 4.5:1 | header and footer text | 18.73 | 18.73 |
| `--header-text` on `--header-surface` | 4.5:1 | menu panel | 16.67 | 16.67 |
| `--header-muted` on `--header-bg` | 4.5:1 | footer secondary text | 10.52 | 10.52 |
| `--header-muted` on `--header-surface` | 4.5:1 | menu hover | 9.36 | 9.36 |
| `--header-text` on `--header-bg` | 3:1 | focus ring on dark surfaces (white) | 18.73 | 18.73 |
| `--accent` on `--header-bg` | 3:1 | current page bar in the menu | 4.49 | 4.49 |
| `--header-line-strong` on `--header-bg` | 3:1 | menu button border and ghost button border on dark | 3.52 | 3.52 |
| `--ink-faint` on `--bg` | 4.5:1 | shop: hints, counts, small labels | 4.91 | 7.17 |
| `--ink-faint` on `--surface` | 4.5:1 | shop: hints, counts, small labels | 5.18 | 6.38 |
| `--ink-faint` on `--surface-2` | 4.5:1 | shop: hints, counts, small labels | 4.65 | 5.34 |
| `--ok` on `--bg` | 4.5:1 | shop: status text "available" | 4.95 | 9.34 |
| `--ok` on `--surface` | 4.5:1 | shop: status text "available" | 5.22 | 8.31 |
| `--ok` on `--surface-2` | 4.5:1 | shop: status text "available" | 4.69 | 6.96 |
| `--ok` on `--ok-bg` | 4.5:1 | shop: status text "available" | 4.86 | 6.74 |
| `--wait` on `--bg` | 4.5:1 | shop: status text "wait" | 4.95 | 11.64 |
| `--wait` on `--surface` | 4.5:1 | shop: status text "wait" | 5.21 | 10.36 |
| `--wait` on `--surface-2` | 4.5:1 | shop: status text "wait" | 4.69 | 8.68 |
| `--wait` on `--wait-bg` | 4.5:1 | shop: status text "wait" | 4.67 | 8.33 |
| `--surface` on `--ok` | 4.5:1 | shop: label on an ok fill (checkout steps, order timeline) | 5.22 | 8.31 |
| `--bg` on `--ink` | 4.5:1 | shop: label of the dark primary button and the toast | 14.63 | 17.77 |
| `--accent` on `--surface` | 3:1 | shop: border of a selected option, focus outline | 4.17 | 4.00 |
| `--accent` on `--surface-2` | 3:1 | shop: border of a selected option, focus outline | 3.75 | 3.35 |
| `--header-text` on `--header-surface-2` | 4.5:1 | shop: search field and menu hover on the dark chrome | 15.91 | 15.91 |
| `--header-muted` on `--header-surface-2` | 4.5:1 | shop: placeholder in the search field | 8.93 | 8.93 |
| `--header-accent` on `--header-bg` | 4.5:1 | shop: accent text on the dark chrome (store picker, hero eyebrow) | 6.80 | 6.80 |
| `--header-accent` on `--header-surface` | 4.5:1 | shop: accent text on the dark chrome (store picker, hero eyebrow) | 6.05 | 6.05 |
| `--header-accent` on `--header-surface-2` | 4.5:1 | shop: accent text on the dark chrome (store picker, hero eyebrow) | 5.78 | 5.78 |
