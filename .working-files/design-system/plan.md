# Design system for BikeOne: extract from the website, apply to the other apps

Status (updated 2026-11-30): Stage 1a (design-system/, tokens, sync, `design` check) DONE, notes `notes-stage1a.md`, decisions d95 to d99. Stage 1c (brand fonts on the website) DONE, notes `notes-stage1c.md`, decisions d100, d101, design-system 1.1.0. Stage 2 (storefront) DONE except 2.4 (type scale and radius), notes `notes-stage2.md`, design-system 1.2.0, owner look at the screenshots pending. Stage 1b (11 to 7 font sizes), 2.4, Stage 3 (admin), the guidelines document: open. Below is the original plan as written, kept for the reasoning; where it disagrees with the notes, the notes and the code win.
Original header: written 2026-11-30 as a plan only; website/, backend/, wireframes/ were not modified then.
No network access was used; every claim about libraries below is from memory unless it says "measured" or "read".

## 0. Summary and recommendation

- The website already holds a small, good, checked token set (`website/src/styles/tokens.css`, 35 colour/space/font tokens, every colour pair contrast-checked by `a11y`). The storefront holds a second, older copy of the same idea (`--bo-*` ported from the wireframes) that has drifted: different fonts, three colours that fail WCAG, a different breakpoint system, ~300 arbitrary pixel values.
- Recommendation (one line): a folder `design-system/` at the repo root with ONE hand-edited `tokens.json` (W3C DTCG shape) + a ~100-line dependency-free generator that writes `tokens.css`, a Tailwind preset, a flat `tokens.mjs` and a token reference page; the outputs are committed and COPIED ("synced") into each app by a script; a `design` check in each app's gate fails when a copy differs from the source or when a CSS/TSX file uses a hard-coded colour. Components stay CSS-first (shared base CSS + documented markup recipes), not shared framework components.
- Why not a workspace package: `website/` is a standalone npm project (Node 22.23+, Cloudflare Pages, zero third parties), `backend/` is a turborepo whose hoisting is documented as fragile (`CLAUDE.md`: `@medusajs/framework` and `@medusajs/medusa` must stay in the root `node_modules`; `next` is pinned nested by overrides). Adding a workspace package or a `file:` dependency would touch exactly that. A synced copy touches nothing.
- Order: website first with zero visual change (about 14 h), documentation in parallel (about 8 h), storefront second (about 28 h, visible changes, owner review), admin: leave on Medusa UI.
- Fonts decided by the owner (2026-11-30, section 0.1): Space Grotesk (display) + Inter (body), replacing Roboto and Roboto Condensed on the website. The website changes visibly, so it gets its own Stage 1c after the zero-change token extraction.
- Total effort: about 50 to 58 h for website + docs + storefront; about 3 h per additional project afterwards.

## 0.1 Owner decision, 2026-11-30: the brand fonts are Space Grotesk and Inter

Owner spec (pasted): display = Space Grotesk 500/600/700 (`@fontsource/space-grotesk`, variable: `@fontsource-variable/space-grotesk`), body = Inter 400/500/600/700 (`@fontsource/inter`, variable: `@fontsource-variable/inter`), both with a `sans-serif` fallback. This answers open question 1 and replaces the default "Roboto family everywhere". It also supersedes the website's decision d36 (Roboto + Roboto Condensed). The mono face is not in the spec, so JetBrains Mono is dropped (question 2 follows: prices and labels in Inter with tabular numerals).

What follows from it:
- **The website changes visibly.** Stage 1 as written (zero visual change, Roboto kept) stays valid as Stage 1a, because it proves the token extraction without noise. The font switch becomes Stage 1c, a separate commit with before/after screenshots and the owner's eye. Never mix the two in one commit.
- **No condensed face.** Roboto Condensed 700 sets the h1/h2 today (hero headline, section titles). Space Grotesk is wider, so headings wrap earlier: the hero copy, the 390 px headings, the nav and the Beiträge cards must be re-checked at 390/768/1440 (`ui` text-on-photo measurement, `hit`, `size`).
- **Weights actually needed.** The website uses 400 and 700 today. Start with Inter 400, 600, 700 and Space Grotesk 600, 700 (5 files), add 500 only where a token uses it. Each file must stay inside the `size` check's font budget; the one above-the-fold preload moves to the Space Grotesk 700 file.
- **Self-hosting stays.** `@fontsource` pinned versions, woff2 via Vite, German-only (latin) subset, no googleapis/gstatic. Prefer the static per-weight packages over the variable ones (smaller for 2 to 3 weights, no axis ranges to ship); switch to the variable packages only if more than 3 weights per family end up in use.
- **Layout shift.** The metric-matched fallbacks (`size-adjust`, ascent/descent overrides, `fonts.css`) must be rebuilt for both new families and checked with `npm run perf` (CLS 0 on home at 390 and 1440).
- **The storefront gets closer, not further.** It already runs Inter; only Oswald (headings) becomes Space Grotesk and JetBrains Mono goes. Stage 2.3 shrinks from 5 h to about 3 h. The wireframes' Oswald headings are superseded by the "superseded by design-system/" note.
- **Licences.** Both families are SIL OFL 1.1 (Google Fonts, `@fontsource`); to be confirmed from `node_modules` when installed, and the licence text ships next to the font files, as planned for Roboto.
- **To verify when building, not assumed:** that Space Grotesk's Latin subset covers every German character on the site (the `size` check already fails on any page character that falls back), and its OpenType tabular figures (`tnum`); prices use Inter, which has `tnum`.

New stage (insert after Stage 1b):

| # | Task | Acceptance | h |
|---|---|---|---|
| 1c.1 (done) | Install Space Grotesk and Inter (`@fontsource`, pinned), build the German subsets, new `fonts.css`, token values `font.display`, `font.body`, rebuilt fallback metrics, one new preload, `docs/fonts.md` and decision row (supersedes d36) | no request to a third party; `size` and `net` green; font bytes within budget | 3 |
| 1c.2 (done) | Type scale re-tuned for the wider display face (h1, h2, h3, hero clamp, nav, buttons, cards) | no overflow or clipped heading at 390/768/1440; `ui`, `hit`, `a11y` green | 3 |
| 1c.3 (done, owner look pending) | Screenshot review 16 pages x 3 widths, owner look; `npm run perf` before/after (LCP, CLS) | LCP not worse than today (about the same transferred font bytes), CLS 0 | 3 |

Effort delta: about +9 h for 1c, -2 h in Stage 2.3, so the total moves to about 59 to 65 h.

## 0.2 Owner answers, 2026-11-30

| # | Question | Answer |
|---|---|---|
| 1 | Brand fonts | Space Grotesk + Inter (section 0.1) |
| 4 | Logo vectors, brand book | none; the files in the project are all there is; no brand book |
| 5 | Tone in the shop | "du" for now |
| 8 | Home of the design system | folder `design-system/` in this repository |

Still open (defaults stand until answered): 2 (mono face, drop), 3 (dark scheme, none), 6 (photo style owner and the `DAY2_*` rights, technical rules only), 7 (fix the shop's failing colours, yes). Nothing blocks Stage 1a.

## 1. Inventory

### 1.1 Where the decisions live today

| Area | Website (production, source of truth today) | Wireframes (`wireframes/*.html`, Sep 2026, reference) | Storefront (`backend/apps/storefront`) | Admin / tricon-mock |
|---|---|---|---|---|
| Colour tokens | `src/styles/tokens.css`: bg, surface, surface-2, line, line-strong, ink, ink-muted, accent, accent-strong, accent-strong-hover, accent-ink, ok(+bg), wait(+bg), focus, header-bg/surface/line/text/muted | Same names without accent-strong; adds ink-faint, header-surface-2, hero-ink, hero-muted, hatch; full dark scheme (3 copies of the dark block per file) | `src/styles/globals.css` `--bo-*` (copy of the wireframes, no accent-strong, no hero tokens), light + `prefers-color-scheme` dark + `data-theme` + print; `tailwind.config.js` maps them to `bo.*` classes; Medusa ui-preset greys still present (167 class uses of `grey/zinc/ui` tokens) | Admin: Medusa UI defaults (`@medusajs/ui` in the 3 admin files). tricon-mock `src/ui.ts`: own inline CSS, 15 hex values, system mono font |
| Type | `fonts.css`, `tokens.css`: Roboto 400/700 body, Roboto Condensed 700 headings, German-only subsets, metric-matched fallbacks; `base.css`: h1/h2 clamp, h3 1.35rem, body 1rem/1.6 | Inter body, Oswald headings, JetBrains Mono for numbers/labels (about 70 uses), loaded from googleapis in the mockups | `next/font/google`: Inter, Oswald, JetBrains Mono (Next self-hosts at build, but different family from the website) | tricon-mock: system fonts |
| Type scale | None. 11 distinct ad-hoc font sizes in component CSS (0.85, 0.9, 0.95, 1.05, 1.075, 1.1, 1.15, 1.25, 1.35, 1.5, 1.6 rem) plus 2 clamps | px based | Tailwind arbitrary px: 10 distinct `text-[Npx]` values, 300+ uses (13, 13.5, 12.5, 14, 12, 15, 14.5, 11, 11.5, 10 ...) | |
| Spacing | `--space-1..8` (0.25 to 4.5 rem) plus raw values in buttons and pills (0.55, 0.6, 0.7, 1.1, 1.4 rem) | px | Tailwind default scale + arbitrary px | |
| Radius | `--radius` 0.5rem, `--radius-lg` 1rem, `999px` literal (2x) | not tokenised | Tailwind preset 2/4/8/16/9999, but components use `rounded-xl` 28x, `rounded-lg` 24x, `rounded-[10px]` 21x, `[7px]` 17x, `[9px]` 6x | |
| Shadow | none (two inset bars for the current page in the menu) | 4 literal shadows (drawer, sticky bar, overlay, focus glow) | few | |
| Breakpoints | 40, 48, 64 rem, plus `max-width: 47.99rem` and `(pointer: coarse)` for 44 px targets; only in `@media`, no tokens (CSS variables cannot be used there) | 640, 720, 900, 1180 px | Medusa preset screens 320/512/1024/1280/1440/1680/1920 (extend merges with Tailwind defaults) | |
| Motion | `prefers-reduced-motion` rule in base.css; one 0.6 s opacity fade (hero film); smooth scroll | 6 reduced-motion blocks | Tailwind transitions | |
| Focus | `:focus-visible` 3 px solid `--focus` (#e63946), offset 3, white on `.dark`; checked by `ui` | Focus glow `box-shadow 0 0 0 3px color-mix(accent 18%)` on inputs | 27 `focus*` uses, mixed (`focus-visible:outline-2 ...`) | |
| Buttons | `.btn`, `.btn--ghost`, `.dark .btn--ghost` in base.css (accent-strong fill, 3 rem min height, 0.5 rem radius) | many variants, accent fill | per-component Tailwind classes, e.g. `bg-bo-ink text-bo-bg` (newsletter, onboarding) and `bg-bo-accent` with `text-bo-accent-ink` | |
| Cards | per component CSS: `PostCard`, `ServiceBlock`, `StoreCard` (border `--line`, radius-lg, `--bg`/`--surface`) | | `bikeone-product-card` (`rounded-xl border border-bo-line`) | |
| Forms | none on the website (booking is an embed) | defined in wireframes (checkout, account) | exist, Medusa starter + `bo-*` mix | |
| Header / footer | `Header.astro`, `Footer.astro`: `#121212` bar, 4 rem, logo 28 px high, popover menu below 48 rem, "Shop" as accent button | dark chrome | React nav/footer with search and cart, uses the white SVG logo | |
| Imagery | `astro:assets`, AVIF + WebP, aspect ratios 3:2 (post cards), 4:3 (services), 16:9 (post cover, embeds), hero cover with scrim, white text over photos measured by `ui` | Gemini-generated placeholder JPGs | `public/images/hero-autumn-ride.jpg`, product photos from Medusa | |
| Logo | `src/assets/brand/logo-white.png` (1683x269 raster, white letters, red "1"), `icon.png` 512 (the red 1), `og-default.png`; `public/favicon.ico` (red 1 on black, 16/32/48), `icon-192/512`, `apple-touch-icon` | text logo "BIKE" + dot | `public/images/logo/bikeone-logo.svg` (black) and `-white.svg` (42 KB each, traced paths, red 1 as gradient `#b90000` to `#b20000`); favicon is still the Medusa triangle | |
| Tone of voice | German, "du" (about 38 hits in pages and components; one "Sie" in the blog lead), plain short sentences, label "Beiträge" instead of Blog (`BLOG_LABEL`), "Termin buchen" as primary CTA, Cervélo with accent, texts "never retyped" | German | German | German admin strings in `i18n/` |
| Dark / light surfaces | light page, dark header, footer, hero (`.dark` class); no dark scheme (d35) | full dark scheme | ships a dark scheme and print rules | |
| Icon set | one inline hamburger SVG; PNG/ICO icons | inline SVG | `@medusajs/icons` (9 files) + inline SVG (38 files) | Medusa icons |

### 1.2 Inconsistencies and hard-coded values found

Website (grep over `website/src`, measured):
1. Hard-coded colours outside `tokens.css`: `#121212` (HeroVideo, Base `theme-color` meta, 8 gradient stops with alpha in `index.astro` and `ueber-uns.astro`), `#fff` 11x where `--header-text` or `--accent-ink` is meant, `#6b6b6b` 2x (Header menu button, `.dark .btn--ghost` in base.css; also hard-coded in the `a11y` check pair list), `#ffffff1a`, `#ffffff80`. A change of `--header-bg` would leave the hero and meta tag behind.
2. `999px` pill radius 2x with no token; no shadow or motion tokens.
3. Type: 11 ad-hoc sizes, no scale; line-heights only inside `font:` shorthands.
4. Breakpoints are literals in 5 files; the `max-width: 47.99rem` form depends on the 48 rem constant.
5. Token documentation contradicts itself: `tokens.css` says `#e63946` on white is 4.0:1, `redesign.md` and decision d35 say 4.2:1; measured 4.17:1. The point stands (fails 4.5), the text should say 4.17.
6. `a11y` check keeps its own hand-written PAIRS list that names token ids; a new token is not tested until someone adds a pair.

Across apps (measured with the repo's `tools/lib/contrast.mjs`):
7. Fonts: Roboto family (website) vs Inter + Oswald + JetBrains Mono (wireframes and storefront). Biggest visible gap between site and shop.
8. `--line-strong`: website `#7b848c` (3.80:1 on white, passes the 3:1 non-text rule), wireframes and storefront `#adb5bd` (2.07:1 on white, fails).
9. `--header-muted`: website `#c2c2c2`, wireframes and storefront `#888888` (5.28:1 on `#121212`, passes, but a different grey).
10. Accent as button/text colour: storefront uses `bg-bo-accent` with white ink (4.17:1, fails 4.5 for small text); the website introduced `--accent-strong` `#c92a37` (5.43:1) for exactly this.
11. `--ink-faint` `#868e96` exists in the wireframes/storefront only; 3.32:1 on white, fails as text. Check each use.
12. Three reds: logo "1" (gradient `#b90000` to `#b20000`), accent `#e63946`, accent-strong `#c92a37`. Not wrong, but unwritten. Note the logo red on `#121212` is 2.73:1: logotypes are exempt from WCAG contrast, but this should be written down so nobody "fixes" it.
13. Breakpoints: three different systems (above).
14. Radius: storefront has its own 7/9/10 px radii next to the preset's 8/16.
15. Focus: website 3 px solid ring; wireframes a soft 18 % glow; storefront mixed. The glow alone would fail the 3:1 focus rule.
16. Dark mode: wireframes and storefront have it, website explicitly does not. Decision needed (section 8, Q3).
17. Favicon: storefront still the Medusa triangle (known, website TODO F-05).
18. The logo exists as a raster (website) and as two traced SVGs (storefront). Which file is the master is not recorded.
19. Wireframes are superseded where they disagree with the website's checked values; today nothing says so.

## 2. Format of the single source of truth

### Options

| Option | How apps consume it | Pro | Con | Fit |
|---|---|---|---|---|
| A. CSS variables only: `tokens.css` is the source, apps copy or import it | Astro `@import`, Next `globals.css`, Tailwind maps names by hand | Zero tooling; it is what the website has; the `a11y` check already parses it by regex | The Tailwind preset and the docs table must be hand-kept in sync (that is how the storefront drifted); no place for metadata (contrast pairs, status, dark mode, descriptions) | Good for 1 consumer, weak for 2 |
| B. DTCG JSON + Style Dictionary (or Tokens Studio sync) | build step writes CSS, Tailwind, TS | Industry standard, designer tooling can import/export | New dependency tree in a repo whose website has 5 dev dependencies and a "no surprises" gate; build step inside each app or a separate package; config learning curve for ~60 tokens | Overbuilt now |
| C. (Recommended) DTCG-shaped `tokens.json` + own 100-line generator, outputs committed, synced by copy | Each app has a copy of `tokens.css` (and the Tailwind preset in the storefront); `npm run design:check` proves the copy equals the source | One source, several outputs, metadata, no dependency, no change to app builds; the format stays Style Dictionary / Tokens Studio compatible so B is a drop-in later | A small custom script to maintain; copies exist (guarded by a byte-compare check) | Best fit |
| D. Workspace package `packages/design-tokens` in `backend/` | `import` from `@bikeone/design-tokens` | The "normal" monorepo answer | `backend/` workspaces are `apps/**` only; the website is outside the workspace; hoisting is fragile (see `CLAUDE.md`); Node versions differ (website 22.23+, backend 20.19+); would need a registry or `file:` link for the website | No |
| E. Separate repo + private npm package | semver install in each project | Cleanest for many repos and teams | Registry auth, release ritual, a one-person project; the two apps live in one repo today | Not yet; revisit at the third repo |

Format of `tokens.json` (DTCG: `$value`, `$type`, `$description`), with a `modes` key for dark:

```
color.bg            { $value: "#f8f9fa", dark: "#121212", status: "stable" | "draft" }
color.accent-strong { $value: "#c92a37", $description: "text and button fill; --accent fails 4.5:1 as text" }
font.head           { $value: ["Roboto Condensed", "Roboto Condensed Fallback", "Arial Narrow", "Arial", "sans-serif"] }
space.1 .. 8, radius.sm/lg/pill, container, header-h
type.step.*         { size, line-height, weight, family }     (the scale, see 1.2 item 3)
motion.fast/slow    { duration, easing }
z.header / z.skip / z.under   (the three layers already used)
breakpoint.sm/md/lg { 40rem, 48rem, 64rem }                      (emitted as comments + Tailwind screens, not CSS variables)
scrim.*             { rgb 18 18 18, alphas }                      (hero shade)
pairs.json          [fg, bg, min ratio, use]                      (moved out of the website's a11y check)
```

Generator outputs (committed under `design-system/dist/`): `tokens.css` (light `:root`; `tokens-dark.css` separate and optional), `tailwind-preset.cjs`, `tokens.mjs` (flat map for the checks and tests), `tokens.md` (the table for the docs), `index.html` (static token and type specimen page).

Naming: keep the website's unprefixed names (`--ink`, `--accent-strong`), because the website is in production and the storefront's components use Tailwind class names (`bg-bo-ink`), so a rename of the variables only touches `globals.css` and `tailwind.config.js` there (2 files) against 18 files in the website. The Tailwind preset keeps the `bo.*` colour keys so storefront components do not change. Re-evaluate a prefix only if a collision with Medusa UI variables shows up in Stage 2.

Consumption:
- Website (Astro): `npm run design:sync` copies `design-system/dist/tokens.css` to `website/src/styles/tokens.css` (same path as today, so no import changes), and base CSS to `base.css`. Header comment "GENERATED from design-system vX.Y.Z, do not edit". The `design` check in `tools/checks/` compares bytes. No Vite `fs.allow`, no change to the CSP, the Pages root directory or the build.
- Storefront (Next + Tailwind 3): `design:sync` copies `tokens.css` to `src/styles/design-tokens.css` (imported at the top of `globals.css`, replacing the hand-written `:root` blocks) and `tailwind-preset.cjs` to the app root; `tailwind.config.js` adds it with `presets: [require('@medusajs/ui-preset'), require('./design-preset.cjs')]`. Tailwind 4 would read the same CSS variables via `@theme`.
- Future projects (second Pages project, others): same copy step; if a project lives in its own repo, publish `design-system/` as a private package then (option E), the folder is already shaped like one (`package.json`, semver, CHANGELOG).
- Where `sync` runs from: a root `Makefile` target `design-sync` and `design-check` (the root has a Makefile, no root `package.json`), plus an npm script in each app that calls the same node script.

## 3. Component layer

Rule: share what is CSS, document what is markup, share no framework component.

Share (as CSS in `design-system/base/`, synced like tokens):
- Base: reset, body/heading type, link colours, `:focus-visible` rule incl. the `.dark` variant, `prefers-reduced-motion`, `.container`, `.section`, `.eyebrow`, `.visually-hidden`, `.skip-link`, `.tap` (44 px target rule), `.btn` / `.btn--ghost` incl. the dark-surface variants. These are the website's `base.css` as is. In the storefront they sit beside Tailwind (Tailwind preflight is already imported in `globals.css`; load order must be checked in Stage 2) and are used for the shared primitives; Tailwind classes remain for layout.
- Documented recipes (markup + token use, no code shared): card (border `--line`, radius-lg, 1.5 rem padding), pill/chip (brands list), dark chrome bar (header/footer: `--header-*`, 4 rem, logo 28 px), form field (to be written, derived from the wireframes with the website's focus and 3:1 border rules), status badges (`ok`, `wait`), notice/consent box (the `Embed` gate pattern).

Astro-only, not shared: `Header`, `Footer` (store data, popover menu, content collections), `Embed` (CSP and click-to-load, website specific), `HeroVideo`, `HeroPoster`, `SEO`, `Breadcrumbs`, `PostCard`, `StoreCard`, `ServiceBlock` (bound to content collections and `astro:assets`).
Storefront-only: its React modules (product card, gallery, cart, checkout).

Options for sharing components between Astro and React, and why not:
- Framework components (React library + Astro islands): ships a React runtime to a static site with a 10 KB JS budget and 1.4 KB actual; the opposite of the website's goals. No.
- Web components: framework-neutral, but need JavaScript, shadow DOM styling and form participation are awkward, SSR needs declarative shadow DOM. Overkill for two consumers. No.
- CSS-first + tokens + recipes: works in both, costs 0 KB JS, keeps the `hit`/`ui` checks valid. Yes.
- Revisit only if a third React consumer needs the same component (not the case: admin uses `@medusajs/ui` on purpose).

Cross-app pieces that are content, not design, and worth one shared definition later (optional, low priority): the two base URLs (`SHOP_URL` already in `website/src/lib/site.mjs`), the main nav labels (Termin buchen, Service, Beiträge, Über uns, Shop), the legal name and tagline.

Out: Medusa admin and tricon-mock (see 6).

## 4. Documentation of the guidelines

One living document, `design-system/docs/guidelines.md` (German content rules in German examples, the rest in English like the repo docs), plus generated pages. Sections:
1. Principles (5 lines, from `redesign.md` goals): fast, accessible, honest (no invented claims), calm and direct, no third parties while rendering.
2. Colour: the generated token table (name, light, dark, use, contrast pairs and ratios); the rule "`--accent` for focus ring and bars, `--accent-strong` for text and buttons"; the logo red is a separate, fixed value, never a UI token.
3. Type: families, scale steps with use ("eyebrow", "lead", "h1..h3", "caption"), German-only subset note, tabular numerals for prices.
4. Spacing, radius, elevation, motion, breakpoints, z layers.
5. Components and recipes with dos and don'ts (3 to 5 each): button, link, card, chip, form field, dark chrome, consent box, status badge.
6. Accessibility rules (already enforced, listed so designers know): text 4.5:1, controls and focus 3:1, 44 px targets on touch, visible 3 px focus ring, reduced motion, white text on photos only with a scrim and measured, no layer above a control.
7. Content and tone (German): "du" form on website, short sentences, "Termin buchen" as the primary call to action, "Beiträge" not "Blog", brand spelling Cervélo, prices `1.299,00 €`, dates `30.11.2026`, opening hours `Mo bis Fr 10 bis 18 Uhr`, no savings or superlative claims without proof (the open claims in `website/docs/TODO.md`), legal texts only from the lawyer. The current text is observed behaviour; the rule "du everywhere including the shop" needs the owner (Q5).
8. Logo: versions (white on dark, black on light, red 1 alone as icon), clear space (proposal: the height of the "1" cap on all sides), minimum size (proposal: wordmark 20 px high on screen, below that use the red 1 alone, which is what the favicon does, decision d86), never recolour the 1, stretch, outline or put on photos without a scrim, the 1's red is the logo red not the UI accent. All numbers marked "proposed, pending designer".
9. Imagery: AVIF/WebP via the framework's image pipeline, width and height set, aspect ratios 3:2 / 4:3 / 16:9, hero crops per breakpoint, scrim rules, alt text rules (never a file name), people only with consent on file, no generated placeholder images in production (the wireframe JPGs are Gemini output and stay in `wireframes/`). The photo style itself (light, locations, retouching) cannot be derived from code; left for the owner or a designer (Q6).
10. Icons: today one inline SVG on the website and Medusa icons in the shop. Rule for now: inline SVG, `currentColor`, 2 px stroke, 20 px (the hamburger's spec); no icon font; pick one open set only when a third icon is needed.
11. Changelog and how to upgrade (section 5).

Where it lives: markdown in the repo (`design-system/docs/`), tables generated into it by the build (so the numbers cannot rot); a generated static `design-system/dist/index.html` (swatches with ratios, type specimen, buttons and cards rendered with the real CSS) that can be opened from disk. Publishing it as a page (a third Cloudflare Pages project, e.g. `design.bike-one.dev`, noindex) is optional and cheap later; not in the plan.

Not needed: Storybook (no shared React components), a Figma library or Tokens Studio plan (no designer in the loop yet; the JSON format keeps the door open), multi-brand or theme switching, a primitive/semantic/component token tier model (about 60 tokens do not need three layers), a registry, visual-regression SaaS, translations of the guideline.

## 5. Enforcement, versioning, upgrades

Checks (all dependency-free node scripts, same style as `website/tools/checks/`):
1. `design-system` `npm run check`: JSON valid (hex, units), every token in a pair list or marked `decorative`, all pairs meet their minimum (moved from website `a11y`, so a new token cannot ship untested), generated `dist/` and `tokens.md` are up to date (rebuild and diff).
2. Website `design` check, added to `tools/verify.mjs` (pure node, seconds, no browser): (a) synced files byte-equal to `design-system/dist`; (b) no colour literal (`#hex`, `rgb(`, `hsl(`) in `src/**/*.{css,astro}` outside the generated token file, no allowlist (same stance as the other checks); (c) `border-radius`, `font-size`, `z-index` take a token, `@media` uses only the three breakpoints and the touch rule; (d) `a11y` reads pairs from the synced file instead of its own PAIRS list.
3. Storefront `design` script run by `lint` (declare it in `turbo.json` as a task with outputs, per `AGENTS.md`): bans `bg-[#...]`, `text-[#...]`, raw hex in TSX outside the synced file, `zinc/gray/grey/ui` Medusa starter colour classes in new code. Because the storefront has about 300 arbitrary pixel sizes and 167 starter-colour uses, use a ratchet: a committed baseline count per rule, the check fails when a count goes up and tells you to lower the baseline when it goes down. No ESLint plugin (a new dependency, needs approval); a 40-line script is enough.
4. Visual: the website's `npm run screens` already takes full-page screenshots at 390/768/1440; add a baseline compare using `pngjs` (already a dev dependency) for the Stage 1 proof only (zero differing pixels), kept as an optional `screens --compare` afterwards. Storefront: Playwright screenshots of about 10 routes before and after Stage 2 for the owner's review (needs backend, Postgres and Redis running, so not part of any automatic gate).
5. No CI exists in the repo (`.github/` holds only agent files), so gates are local (`npm run verify`, `npm test`, `make design-check`). A GitHub Actions workflow running `make design-check` is the first thing to add if CI is introduced; not in this plan.

Versioning: semver in `design-system/package.json` and a `CHANGELOG.md`. Patch: value change that passes all checks and is invisible; minor: new token, recipe or output; major: rename, removal, or a change visitors will see (fonts, colours, radius). The version is written into the header of each generated file and printed by the check. Because the apps live in the same repo, "upgrade" is: change `tokens.json`, run `make design-sync`, run each app's gate, commit once. A token change therefore always ships with both apps in sync or fails the check, which is the main drift guard. For a future project in another repo: copy, record the version, `design:check --against <version>`.

## 6. Migration order, proofs, parallelism

### Stage 0: decisions and owner answers (about 2 h of engineer time, owner time separate)
Answer Q1 to Q4 below. Blocks Stage 2 only; Stage 1 does not depend on them.

### Stage 1: website, zero visual change (about 14 h)
| # | Task | Touches | Acceptance | h |
|---|---|---|---|---|
| 1.1 | Create `design-system/` skeleton: `package.json`, `tokens/tokens.json` reproducing today's `tokens.css` exactly, `scripts/build.mjs`, `scripts/check.mjs`, `pairs.json` moved from the a11y check | new folder only | generated `tokens.css` equals the current file except the header comment; `check` green | 4 |
| 1.2 | Add tokens for the hard-coded values and the type steps: `--header-line-strong` (`#6b6b6b`), `--focus-on-dark`, `--radius-pill`, `--scrim` (rgb 18 18 18 with exact alphas: write `0.702` where the file has `b3`, since 0.702 x 255 rounds to 179 so output is identical), `--motion-slow`, `--z-*`, one `--text-*` token per existing size (11 values, values unchanged) | tokens.json, then website `src/**/*.astro` and `base.css` (about 14 files, mechanical) | no colour literal and no raw font-size left in website CSS; computed styles unchanged | 4 |
| 1.3 | Sync script and the website `design` check in `tools/verify.mjs`, `a11y` reads shared pairs, unit test for the check (`test/`) | `website/tools`, `website/test`, `website/package.json` scripts | a deliberate edit of the synced file, or a new `#fff` in a component, makes `npm run design` fail; both fixed, green | 3 |
| 1.4 | Proof run | none | before/after screenshots (pre-change build from a scratch copy of the current commit): 16 pages x 390/768/1440 in Chrome, zero differing pixels (hero film paused or reduced-motion context); `npm run build`, `npm run verify` (all 11 checks plus `design`), `npm test` green; `size` shows CSS growth under 1 KB gzip | 3 |
Out of scope: fonts, base.css extraction to the shared folder (kept in the website until Stage 2 needs it, then moved with the same byte-equal method), any visible change, the type scale consolidation.

Optional 1b (2 h plus owner look): consolidate the 11 font sizes to about 7 steps. Moves sizes by at most 0.05 rem (under 1 px); intentionally visible at the pixel level, so it is separate from Stage 1 and needs an eye on the screenshots.

### Docs (about 8 h, in parallel with Stage 1, from 1.1 on)
`guidelines.md` sections 1 to 7 from facts already in the repo (3 h), generated `tokens.md` and `dist/index.html` specimen (3 h), logo, imagery, tone sections as "observed, proposed" (2 h). Delete `.working-files/design-system/` and fold lasting decisions into `planning/3-Architecture_Tech_Stack/decisions.md` when done, per the root `CLAUDE.md`.

### Stage 2: storefront (about 28 h, visible, owner review)
| # | Task | Acceptance | h |
|---|---|---|---|
| 2.1 | Wire tokens: sync into `src/styles/`, replace the `--bo-*` blocks in `globals.css`, add the Tailwind preset after `@medusajs/ui-preset`, keep `bo.*` class names, keep print rules and the dark block (from `tokens-dark.css`, status draft until Q3) | `tsc`, `lint`, `next build` green (backend must be running for prerender, `CLAUDE.md`), no class renamed in components | 4 |
| 2.2 | Fix the three AA failures: `line-strong` to `#7b848c`, text and buttons that use `bo-accent` on white to `accent-strong`, `ink-faint` used as text; add `hero-*`, `accent-strong*` tokens | the shared pair list passes for every token pair the shop uses; list of changed components in the PR | 4 |
| 2.3 | Fonts (after Q1): `next/font/local` pointing at the synced woff2 files (or keep `next/font/google` if the owner keeps Inter and Oswald), tabular numerals instead of JetBrains Mono for prices (after Q2); remove unused families | one font set across site and shop; no layout shift regression | 5 |
| 2.4 | Type scale and radius: map the 10 arbitrary pixel sizes to the steps in `tailwind-preset` (`text-bo-sm` etc.), map 7/9/10 px radii to `soft/base/rounded/large`; do it for header, footer, product card, cart, checkout first, the rest by ratchet | the baseline counts drop by at least half for those modules; owner screenshot review | 8 |
| 2.5 | Logo and icons: SVG master from the design-system assets (decide Q4), replace the favicon (the Medusa triangle), `theme-color`, OG image | favicon and OG match the website | 2 |
| 2.6 | Storefront `design` script + baseline file + turbo task | `npm run lint` fails on a new `bg-[#...]` | 3 |
| 2.7 | Proof: Playwright screenshots of about 10 routes (home, PLP, PDP, cart, 4 checkout steps, account, order) before and after, owner review; Lighthouse accessibility score not lower than before | owner sign-off | 2 |
Sequence: 2.1 and 2.2 first (no look change except the fixes), 2.3 and 2.5 together (the visible brand moment), 2.4 and 2.6 any time after. Checkout, account and anything touching payment, auth or personal-data forms goes to `legal-security-reviewer` only if a flow changes; pure styling does not need it, but confirm per PR.

### Stage 3: admin and tricon-mock (0 to 2 h)
Recommendation: leave the Medusa admin on `@medusajs/ui` (the tricon route and widget already use it; Medusa's theming surface for the admin is narrow and I did not verify it offline) and the tricon-mock UI as a developer tool. If the owner wants the brand there, limit it to logo and favicon (about 2 h, verify the Medusa extension point first).

### Stage 4: further projects (about 3 h each)
Second Pages project for bike-one.org: same `design:sync` and check as the website, nothing else. A project in another repo: convert `design-system/` to a private package at that point (option E).

### What can run in parallel
- Stage 0 decisions, docs, and Stage 1 (after 1.1 the docs generator and the website work are independent).
- Logo master clean-up (owner or designer) with everything.
- Stage 2 can start once Stage 1.4 proves the generator; tasks 2.4 and 2.6 are independent of 2.3 and 2.5.
- Sub-workers must not run two tasks on the same files at once: 1.2 and 1.3 both touch `website/`, run them one after the other.

### Effort summary
| Part | Hours |
|---|---|
| Stage 0 engineering | 2 |
| Stage 1 website | 14 (+2 optional consolidation) |
| Docs | 8 |
| Stage 2 storefront | 28 |
| Stage 3 admin | 0 to 2 |
| Stage 4 per extra project | 3 |
| Stage 1c font switch (new, section 0.1) | 9 |
| Stage 2.3 shrinks by | -2 |
| Total (stages 0 to 3 incl. docs, with 1c) | about 59 to 65 |

## 7. Risks

- The storefront will look different (fonts, small colour shifts); conversion or taste concerns need the owner's eye on the screenshots. Mitigation: Stage 2 splits "fixes" from "brand moment", each its own PR.
- The wireframes still say Inter/Oswald and the old greys; people (or agents) may copy from them. Mitigation: a one-line "superseded by design-system/" note in `wireframes/` (a doc edit, not code) once Stage 1 lands.
- A hand-written generator is code we own (about 100 lines plus its test). Mitigation: DTCG-shaped JSON so Style Dictionary replaces it without touching the tokens.
- Copies can be edited by hand. Mitigation: "GENERATED" header, byte-compare check in each gate.
- `backend/` hoisting fragility is avoided by not touching workspaces; if someone later makes `design-system` a workspace, re-check `@medusajs/framework` and `@medusajs/medusa` stay in the root `node_modules` (`CLAUDE.md`).
- Tailwind arbitrary values: ratchet could be gamed by moving values to `style={}`; add inline `style` colours to the lint.
- Subsetting fonts is a modification under the OFL; shop data (customer names, product names) can contain characters outside the German subset. The website's `unicode-range` plus latin-ext fallback covers it, but the shop needs the same `size`-style check for page characters, or it ships the full latin file.
- Licences: `@fontsource/roboto` and `roboto-condensed` 5.3.0 declare OFL-1.1 (read from `node_modules`, LICENSE files present, no "Reserved Font Name" declaration in the copyright lines). The licence text and copyright line should ship next to the woff2 files in `design-system/fonts/`. Not legal advice; the `legal-security-reviewer` pass (third-party dependencies, fonts) listed in the website TODO covers this.
- Logo rights: the master files and who owns them are not recorded; the raster has a soft edge from a trace/upscale (the SVGs are traced, 42 KB each). A designer-supplied vector master would remove an unknown.
- The website `ui`, `hit` and `net` checks need the review server and Playwright from an external path (`CLAUDE.md`); the Stage 1 proof depends on that setup working on the machine.

## 8. Open questions for the owner (max 8, each with a default)

1. ANSWERED by the owner (2026-11-30): Space Grotesk (display, 500/600/700) + Inter (body, 400/500/600/700), self-hosted via `@fontsource`. See section 0.1.
2. JetBrains Mono for prices and labels in the shop: keep as a third "data" face or drop? The owner's spec names two fonts only. Default: drop, use Inter tabular numerals (one less font file, one brand voice).
3. Dark mode: does BikeOne want a dark scheme at all (shop ships one now, website decided "not yet")? Default: no dark scheme for the website; keep the shop's dark values in `tokens-dark.css` as "draft", contrast-checked, until you decide; never ship it half-way on one app only without your yes.
4. ANSWERED by the owner (2026-11-30): there are no vector originals and no brand book; the files in this project are all there is (`website/src/assets/brand/logo-white.png`, `icon.png`, the storefront's two traced SVGs). The traced SVGs are the working vector master. Clear space (height of the 1) and minimum size (20 px wordmark, red 1 alone below that) stay marked "proposed" in the guideline until a designer confirms. A short brand-book pass (logo redraw as vector, colour, clear space) stays on `website/docs/TODO.md` as an owner item.
5. ANSWERED by the owner (2026-11-30): "du" in the shop for now. Website and shop both "du"; legal texts only from the lawyer. Revisit "Sie" in checkout and account later (open item, not blocking).
6. Photo style: who decides and where are the originals (studio photos `DAY2_*` have an open rights item)? Default: the guideline describes only what is technically required (formats, ratios, scrim, alt text, consent) and leaves "style" as a short owner-written paragraph.
7. Fix the shop's failing colours (`#adb5bd` borders, white on `#e63946`, `#868e96` text) even though they are visible changes? Default: yes, they fail WCAG 2.2 AA; the website already made the same decision (d35).
8. ANSWERED by the owner (2026-11-30): `design-system/` lives as a folder in this repository (repo root). Still to do in Cloudflare Pages: add `design-system/**` to the build watch paths of the website project, so a token change deploys the website (a dashboard step for the owner).

## 9. What was not checked

- Nothing was built or run (no `npm run build`, no checks, no servers); contrast ratios were computed with the repo's own `tools/lib/contrast.mjs`; counts are from `grep` and may be off by a few.
- I did not open wireframe HTML in a browser, so wireframe component specifics (button variants, forms) come from the CSS text only.
- Style Dictionary, Tokens Studio, Tailwind 4 and Medusa admin theming statements are from memory, no network.
- The storefront's runtime look and the admin's theming extension points were not inspected.
