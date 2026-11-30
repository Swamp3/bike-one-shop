# Stage 1a notes (design system, website adopts the tokens, zero visual change)

Branch `website-import`, not pushed. Decisions d95 to d99 in `website/docs/plan.md` and `website/.conversion/state.json`.

## What was done

- `design-system/` (repository root): `tokens/tokens.json` (DTCG, dark values as `$extensions.mode.dark`), `pairs.json` (27 pairs, light and dark), `scripts/{lib,build,specimen,check,sync}.mjs`, committed `dist/`, README, CHANGELOG, 9 unit tests.
- Brand fonts (coordinator message mid-task): `@fontsource/space-grotesk` and `@fontsource/inter` 5.3.0 as devDependencies of `design-system/` only; woff2 (latin, Space Grotesk 600/700, Inter 400/600/700) copied to `dist/fonts/` with the OFL texts; `dist/fonts.css`; `dist/index.html` specimen renders with them (checked in Chrome from `file://`: all 5 faces load, 0 non-file requests).
- Website: literals and sizes replaced in 18 files (mechanical script, see git diff), `tokens.css` and `tokens.mjs` synced, `Base.astro` reads `theme-color` from `tokens.mjs`, new `design` check (twelfth), `a11y` reads `design-system/pairs.json`.
- The font clash: the generator emits the brand font tokens (`--font-display`, `--font-body`), `tokens.css` stays byte-equal to `dist/tokens.css`, and `website/src/styles/interim-fonts.css` (loaded after `tokens.css`, marker `interim until Stage 1c (d96): Roboto`) pins the two properties to today's Roboto stacks. The `design` check allows custom properties in exactly that file, only those two, and requires the marker. Stage 1c: delete the file and its import, `sync.mjs --app website --fonts`.

## Proof that tokens.css is the old file

First commit (Roboto tokens only): `diff <(git show eb043bc:website/src/styles/tokens.css) design-system/dist/tokens.css` differs only in lines 1 to 5 (the header comment); everything after the comment is byte-identical. Saved output: scratchpad `tokens-diff-commit1.txt`. The final diff (header, font stacks, new tokens) is the `tokens.css` change of commit "website: take colours ...".

## Deviations from the brief

- Names: `--font-head` is renamed `--font-display` (owner: `font.display`); the website's 10 uses changed with it.
- Text tokens: 11 numbered steps `--text-1..11` (values unchanged) plus `--text-base` (1rem, body and buttons) and `--text-h1`, `--text-h2` (the two clamps), because "no raw font size in website CSS" needs a token for those too.
- Scrim: a ladder `--scrim-12/20/31/40/70/73/85/90/94` (named by opacity in percent) instead of one `--scrim`; ten gradient and overlay stops use nine different alphas. `--header-hover` and `--header-outline` for the two white-alpha literals.
- `.nav-link.shop` got an explicit `color: var(--accent-ink)` in the 48rem+ rule (it was `#fff` for both layouts); same computed colour in light, correct in dark (dark `--accent-ink` is `#121212`, the narrow panel keeps `--header-text`).
- `tokens.css` byte-equality holds for the whole file (the interim block lives in its own file), not only for the non-font parts.
- `tokens-dark.css` also sets `color-scheme: dark`.
- No `index.html` swatches for scale tokens beyond tables; the plan's specimen with rendered buttons and cards is a minimal version (primary and ghost button, swatches, type, tables).
- Fonts in `dist/fonts/` are the full latin files, not the German-only cut the website uses for Roboto (d81); the cut belongs to Stage 1c.
- Commits: seven instead of four (design-system skeleton, brand fonts and tokens, `sync --fonts`, README and scrim-40, website adoption, check, docs), all `website-import`, nothing pushed.
- The commit for the website adoption was gated (build, `verify` 11 checks) with the check files stashed; the later commits with all twelve.

## Pixel compare

See the final report. The default screenshot runner (`npm run screens`, GPU raster) is not bit-stable: two runs of the same build differ by up to 145392 pixels (max channel delta 1, 12 on two 390 px pages), so before/after with it is inconclusive. The proof therefore uses the same script with Chrome flags `--disable-gpu --force-color-profile=srgb --font-render-hinting=none` (software raster), which is bit-stable (before vs before, after vs after: 0 pixels in 48 images).

## Follow-ups

All listed in `website/docs/TODO.md` under "Design system".
