<!-- GENERATED from design-system v1.0.0 (tokens/tokens.json) by scripts/build.mjs. Do not edit: change the source, then run `npm run build` in design-system/ and `design:sync` in the app. -->
# Token reference (v1.0.0)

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

### font

| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--font-body` | `'Roboto', 'Roboto Fallback', system-ui, -apple-system, 'Segoe UI', Arial, sans-serif` | same |  |
| `--font-head` | `'Roboto Condensed', 'Roboto Condensed Fallback', 'Arial Narrow', Arial, sans-serif` | same |  |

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
| `--container` | `72rem` | same |  |
| `--header-h` | `4rem` | same |  |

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
| `#6b6b6b` on `--header-bg` | 3:1 | menu button border and ghost button border on dark | 3.52 | 3.52 |
