# BikeOne design system

One hand-edited source of design decisions (`tokens/tokens.json`), a small generator, and the generated files that each app copies in.
No framework, no runtime dependency; the only dev dependencies are the two font packages whose woff2 files are copied into `dist/fonts/`.
Why it is built this way: `.working-files/design-system/plan.md` (to be folded into `planning/` when done).

## Folder map

| Path | What |
| --- | --- |
| `tokens/tokens.json` | The source. W3C DTCG shape (`$value`, `$type`, `$description`); a dark value is `$extensions.mode.dark`; `$extensions.bikeone.css` is a comment written behind the CSS line; a group's `$extensions.bikeone.prefix` sets the CSS name prefix (`""` for none). `version` is the design system's version |
| `pairs.json` | The contrast pairs (foreground, background, minimum ratio, use). Every pair is checked in the light AND the dark scheme; the website's `a11y` check reads the same file |
| `scripts/build.mjs` | Writes `dist/` (and copies the woff2 files from `node_modules`) |
| `scripts/check.mjs` | `dist/` is up to date, every pair passes in both schemes, dark values are colours |
| `scripts/sync.mjs` | Copies generated files into an app |
| `dist/` | Generated and committed. Never edit by hand |
| `dist/tokens.css` | Light scheme custom properties (`:root`) |
| `dist/tokens-dark.css` | Dark scheme overrides, see below. No app imports it yet |
| `dist/tokens.mjs` | The same values as a JS module (`tokens`, `dark`, `version`) for checks, `<meta name="theme-color">` and tests |
| `dist/tailwind-preset.cjs`, `.mjs` | Tailwind preset, tokens only, every value a `var()`; keys carry a `bo` prefix so `extend` never overrides a Tailwind default. Used by no app yet (the shop adopts it in Stage 2) |
| `dist/fonts.css`, `dist/fonts/` | `@font-face` for Space Grotesk 600/700 and Inter 400/600/700 (latin subset) and the woff2 files, with the SIL OFL text of both families (`LICENSE-*.txt`) |
| `dist/index.html` | Specimen and token reference rendered with the real fonts and tokens (open it from disk; light, dark and system switch) |
| `dist/tokens.md` | Token and contrast reference as markdown |
| `test/` | Unit tests of the generator, the checks and the sync (`npm test`) |

## Commands (from `design-system/`, Node 22.23.4 or newer)

```
npm install                 # once: the two @fontsource packages (pinned, devDependencies)
npm run build               # tokens.json + pairs.json -> dist/
npm run check               # dist is current, every pair passes in light and dark
npm test
node scripts/sync.mjs --app website            # copy tokens.css and tokens.mjs into website/src/styles/
node scripts/sync.mjs --app website --check    # only compare
node scripts/sync.mjs --app website --fonts    # also fonts.css and fonts/ (not used yet, see Fonts)
```
The website runs the same thing as `npm run design:sync` and `npm run design` (`website/`).

## Changing a token

1. Edit `tokens/tokens.json` (and `pairs.json` if a colour pair is new). 2. `npm run build && npm run check`. 3. `design:sync` in every app and run its gate.
4. Commit all of it at once. A synced copy that differs from `dist/` fails the app's `design` check, so the apps cannot drift silently.

## Adopting it in an app

1. Add the app to `APPS` in `scripts/sync.mjs` (target directory, files, optional fonts directory).
2. Import the synced `tokens.css` before the app's own CSS; use `var(--...)` for colour, type, space, radius, z-index and motion.
3. Add a `design` check to the app's gate (the website's `tools/checks/design.mjs` is the model: byte-equal copies, no colour literal, no raw font size, every `var()` defined).
4. The app builds from its own copy and never from a path outside its folder (the website's Cloudflare Pages project builds from the `website/` root directory).
   The Pages build watch path must include `design-system/**` so a token change deploys the site (owner step, `website/docs/LAUNCH.md`).

## Versioning

`version` in `tokens/tokens.json` (mirrored in `package.json`) and `CHANGELOG.md`. Patch: a value change that passes all checks and is invisible.
Minor: a new token, output or recipe. Major: a rename, a removal, or a change visitors see (fonts, colours, radius). The version is written into the header of every generated file.

## Fonts (owner decision 2026-11-30)

Space Grotesk (display, `--font-display`) and Inter (body, `--font-body`) are the brand fonts: both stacks end in `sans-serif`; metric-matched fallbacks are added in Stage 1c.
Files come from `@fontsource/space-grotesk` and `@fontsource/inter` 5.3.0 (SIL OFL 1.1, text shipped next to the woff2 files), self-hosted, no CDN.
The shipped files are the full latin subset (about 13 to 24 KB each); an app may cut them to its own character set as the website did for Roboto (`website/docs/fonts.md`).

- The **website still ships Roboto** until Stage 1c (decision d96): it pins `--font-display` and `--font-body` to today's stacks in one marked file, `website/src/styles/interim-fonts.css`, loaded after `tokens.css`. Stage 1c deletes that file, runs `sync.mjs --app website --fonts` and wires `fonts.css`.
- The shop (Stage 2.3) keeps Inter; Oswald and JetBrains Mono go. It will use `--fonts` the same way.

### Mono slot and tabular numerals

`--font-mono` is a system stack (`ui-monospace, SFMono-Regular, Menlo, Consolas, monospace`), not loaded from any file and used nowhere yet: the slot is predefined so a mono face can be added without touching components.
`--font-numeric` is `tabular-nums`; the recipe for prices and tables is `font-variant-numeric: var(--font-numeric)` (Inter has tabular figures). Unused yet.

How to retrofit JetBrains Mono, if the owner ever wants it:
1. `npm install --save-dev --save-exact @fontsource/jetbrains-mono` in `design-system/` (OFL 1.1; copy its `LICENSE` like the other two).
2. Add `{ family: 'JetBrains Mono', pkg: 'jetbrains-mono', weights: [500] }` to `FONTS` in `scripts/specimen.mjs` (one weight; 400 only if the text needs it).
   Use the latin subset only (the `*-latin-*-normal.woff2` file, about 20 KB), cut it further to digits, letters and the few symbols if the app has a size budget.
3. Swap the token: `font.mono` becomes `'JetBrains Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace` (the system stack stays as the fallback).
4. `npm run build`, `npm run check`, `sync.mjs --app <app> --fonts`, import `fonts.css` in the app, preload at most one file, and check the app's font budget (the website's `size` check fails on any budget overrun and on any page character the subset does not cover).
5. Bump the minor version, note it in `CHANGELOG.md`. Prefer Inter's tabular numerals for prices; mono is for codes, order numbers and the like.

## Dark scheme

Defined, contrast-checked (every pair of `pairs.json` passes WCAG AA in both schemes), **not enabled in any app**: a scheme must not ship half way, and the website has not been reviewed in dark.
Values: the website's dark chrome (header, footer and hero stay dark in both schemes) and the shop's draft dark values (`backend/apps/storefront/src/styles/globals.css`), with a lighter `--accent-strong`/`--focus`
(`#ff6b78`) and a dark `--accent-ink` so links and buttons keep 4.5:1 on dark surfaces.
`dist/tokens-dark.css` has the two selectors an app needs: `:root[data-theme="dark"]` (explicit choice) and `@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) }` (system setting unless the visitor chose light), so an explicit toggle always wins over the system.

To switch it on in an app: add `tokens-dark.css` to the sync list in `sync.mjs`, import it right after `tokens.css`, add a theme toggle that sets `data-theme` on `<html>` (and remembers it), review every page in dark (photos, scrims, embeds, the `ui` text-on-photo measurement), add the dark pairs to the app's `a11y` check, and decide it in the decision ledger.
The `theme-color` meta tag needs a dark variant at the same time.
