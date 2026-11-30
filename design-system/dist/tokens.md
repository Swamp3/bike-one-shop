<!-- GENERATED from design-system v1.1.0 (tokens/tokens.json) by scripts/build.mjs. Do not edit: change the source, then run `npm run build` in design-system/ and `design:sync` in the app. -->
# Token reference (v1.1.0)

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
| `--accent` | `#e63946` | `#e63946` | focus ring and the current-page bar; as text on white it is only 4.17:1, so text and buttons use accent-strong |
| `--accent-strong` | `#c92a37` | `#ff6b78` | links, eyebrows and the fill of a button; dark: lighter, so it reads as text on dark surfaces |
| `--accent-strong-hover` | `#a8222d` | `#ff8a94` | hover of accent-strong |
| `--accent-ink` | `#ffffff` | `#121212` | label on an accent-strong button |
| `--ok` | `#2b8a3e` | `#51cf66` | status "available"; 4.07:1 on ok-bg in light, so not for small text there |
| `--ok-bg` | `#ebfbee` | `#193420` | background of the ok status |
| `--wait` | `#e67700` | `#fcc419` | status "wait"; 2.69:1 on wait-bg in light, an icon or border colour, not text |
| `--wait-bg` | `#fff3bf` | `#3b2d0d` | background of the wait status |
| `--focus` | `#e63946` | `#ff6b78` | focus ring on the surfaces |
| `--header-bg` | `#121212` | same | header, footer and hero: always dark chrome, in both schemes |
| `--header-surface` | `#1e1e1e` | same | menu panel |
| `--header-line` | `#333333` | same | hairlines on the dark chrome |
| `--header-text` | `#ffffff` | same | text on the dark chrome |
| `--header-muted` | `#c2c2c2` | same | secondary text on the dark chrome |
| `--header-line-strong` | `#6b6b6b` | same | border of a control on the dark chrome (menu button, ghost button): 3:1 against header-bg |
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
| `--header-text` on `--header-bg` | 4.5:1 | header and footer text | 18.73 | 18.73 |
| `--header-text` on `--header-surface` | 4.5:1 | menu panel | 16.67 | 16.67 |
| `--header-muted` on `--header-bg` | 4.5:1 | footer secondary text | 10.52 | 10.52 |
| `--header-muted` on `--header-surface` | 4.5:1 | menu hover | 9.36 | 9.36 |
| `--header-text` on `--header-bg` | 3:1 | focus ring on dark surfaces (white) | 18.73 | 18.73 |
| `--accent` on `--header-bg` | 3:1 | current page bar in the menu | 4.49 | 4.49 |
| `--header-line-strong` on `--header-bg` | 3:1 | menu button border and ghost button border on dark | 3.52 | 3.52 |
