# Working in this repository

The static Astro site of BikeOne, a bike retailer with two stores (Oldenburg, Osnabrück): https://bike-one.dev while in development,
https://bike-one.org in production. Native Astro: `.astro` components, content collections, one small hand-written stylesheet set,
self-hosted fonts, and no request to any third party while a page renders. The shop is a separate site (`https://shop.bike-one.dev` in
development, `https://shop.bike-one.org` in production, `SHOP_URL` in `src/lib/site.mjs`).
Start with `README.md` (commands), `docs/redesign.md` (why the site is built this way, the IA table), `docs/TODO.md` (what is open) and
`docs/plan.md` (how it is built, and the ledger of every decision). Plan and stage notes of the redesign are in the parent repository under
`.working-files/astro-native-redesign/`.

## Branch
- Work on a feature branch, merge into `dev` (the Cloudflare Pages preview). `main` is the production branch of the development Pages project, so a merge into `main` deploys `https://bike-one.dev` (never indexed). `bike-one.org` will be a separate Pages project at launch.
- Never commit to `main` directly. Never force-push, never push without the owner's go-ahead (history still holds big video files, see `docs/TODO.md`).

## How the site is built
- Every page is native Astro on `src/layouts/Base.astro` (head via `components/SEO.astro`, `Header`, `Footer`): `index`, `ueber-uns`,
  `service`, `stellenangebote`, `termin-buchen`, `blog`, `404`, `[legal]` (Impressum, Datenschutz), `[post]` (blog posts), `[booking]` (the two
  booking pages), `feed/index.xml.js` (RSS), `robots.txt.js`. Tokens, base styles and fonts: `src/styles/` and `src/assets/brand-fonts/` (`tokens.css`, `tokens.mjs`, `fonts.css` and the font files there are synced copies of the design system, see below). Photos: `src/assets/photos/`
  (`astro:assets`, AVIF and WebP).
- Content collections (`src/content.config.ts`): `stores` (a synced copy of `business-data/`, see below), `brands`, `legal` (Impressum and Datenschutz, the old site's text unchanged), `blog` (five posts).
- Third-party content (etermin.net booking, the JobRad calculator) only loads behind the click-to-load `components/Embed.astro`; the one store map on Ueber uns
  (`components/StoresMap.astro`, d102) loads Leaflet (pinned npm dependency, bundled, a dynamic import) and the OpenStreetMap tiles only after its own "Karte laden" click.
  Store cards link Google Maps and Apple Maps routes and OpenStreetMap as plain links.
- The home hero plays a short silent film (decision d83, `docs/hero-video.md`): its poster is the film's first frame (`HeroPoster.astro`, a portrait crop
  below 48rem), `HeroVideo.astro` sets the `src` and plays only after the load event and an idle moment, with the hero in view, on a screen of at least
  48rem with a mouse, without reduced motion, Save-Data or a metered or slow connection; a pause button stays. Files: `public/hero.webm` (AV1) and
  `public/hero.mp4` (H.264), each at most 1.0 MiB.
- Text is never retyped or paraphrased. Legal text is not rewritten without the lawyer's text (`docs/TODO.md`, Legal).
- Fonts: Space Grotesk (headings, `--font-display`) and Inter (text, `--font-body`), self-hosted woff2, German-only subsets, from `@fontsource` through the design system (d100; the one source is `design-system/`, the site holds a synced copy in `src/assets/brand-fonts/`, `docs/fonts.md`). Nothing loads from googleapis or gstatic.
- Design system: `../design-system/` (repository root) holds the tokens (`tokens/tokens.json`), the contrast pairs (`pairs.json`) and the generator. `src/styles/tokens.css`, `tokens.mjs` and `src/assets/brand-fonts/` (fonts.css, the woff2 files and their OFL texts) are COPIES, written by `npm run design:sync`; never edit them, change the source and sync (`design-system/README.md`). The site builds from its own copy and never reads a path outside `website/` (Cloudflare Pages builds from this root directory; its watch paths must include `design-system/**`, `docs/LAUNCH.md`). Colours, font sizes, font families, z-index and motion in `src/` take tokens (`var(--...)`): no colour literal, no raw font size, no font name. The dark scheme exists in the design system and is not enabled here (d97).
- Company and store facts: `../business-data/` (repository root) is the one source of the company data (legal name, e-mail, register, VAT ID), the two stores (address, phone, e-mail, coordinates, regular hours) and the special hours (holidays, closures: `data/special-hours.json`, shown from the build day up to 60 days ahead, each with its dates, hidden by `public/hide-special.js` once its last day has passed; d103), and of the one formatter of every German hours label. `src/content/stores/*.json` and `src/lib/business.mjs` are COPIES, written by `npm run data:sync` (`make data-sync` at the root builds first); never edit them, change `business-data/data/` and sync. `site.mjs` takes `LEGAL_NAME`, `INFO_EMAIL`, `ORIGIN` and the shop origins from the copy (the `PUBLIC_INDEXABLE` switch stays there). Tests read the expected store facts from the copy. The site never reads outside `website/`; the Pages watch paths must include `business-data/**`.
- Shell scripts that stay: `scripts/review-serve.mjs` (serves `dist/` on :4321 with `dist/_redirects` applied; the checks `net`, `ui`, `embeds`,
  `perf` and `screens` need it), `scripts/state.mjs` (adds decisions to `.conversion/state.json`), `scripts/build-redirects.mjs` (compiles
  `redirects.csv` to `_redirects`) and `scripts/lib/{node-version,redirects-csv,review-routes}.mjs`.

## Gates on every commit
```
npm run build
npm run verify        # dev build; needs the review server on :4321 (node scripts/review-serve.mjs --background)
npm test
```
- `npm run verify` runs `redirects`, `links`, `seo`, `wp`, `headers`, `size`, `a11y`, `ui`, `net`, `embeds`, `hit`, `design`, `business` (thirteen checks, `tools/checks/`, each also runs
  alone: `npm run seo`), all with no allowlist, about 3 minutes.
  - `redirects`: every URL of `docs/old-urls.json` resolves in at most one hop to a built page or the shop, no built page sits at a redirect
    source, `redirects.csv` is what the generator writes, the frozen list agrees with `tools/redirect-map.mjs`.
  - `links`: every internal link and asset reference resolves to a built file. `seo`: titles, descriptions, claims, JSON-LD types and facts,
    breadcrumbs, Open Graph, link text, inbound links, sitemap, RSS. `a11y`: HTML rules and the contrast of every colour pair of `design-system/pairs.json` against this site's tokens (the dark scheme is checked by `design-system`'s `npm run check`).
  - `ui` (Chrome; the focus walk and Enter on the hero button also in WebKit with Option+Tab, d93): focus rings, 44 px targets at 390, menu with the keyboard, reduced motion, the hero film's pause button with the keyboard, the
    poster against the film's first frame (at most 6 of 255), white text on the photos (pixel measurement of the hero poster, frames of the film
    and the Ueber uns banner), no horizontal scrolling.
  - `size`: budgets (the lazily loaded Leaflet JS and CSS of the store map have their own, outside every page's), image, preload (one per AVIF `<source>`) and font rules (and that no page character falls back from the German font subset: every character of its range is mapped by each subset file, read from the woff2) on
    every page; video: only the home hero's, each file at most 1.0 MiB, the mp4 H.264 faststart without audio, no audio anywhere.
  - `headers`: `_headers`, `_redirects` limits, mixed content. `wp`: no trace of the old site's platform or agency in `dist/` (every file, binaries and icons included, no WordPress style file name, no generator meta, `favicon.ico` a real 16/32/48 ICO that is no known WordPress icon, the PNG icons at their size, every page linking its icons), `src/`, and the text of `public/`, `tools/`, `test/` (only `tools/checks/wp.mjs` is exempt; no allowlist; redirect
    sources and `docs/` are not scanned).
  - `net` loads every page in Chrome and WebKit at 1440 and 390 wide against the review server, applies the CSP of `dist/_headers`, fails on any
    non-local request, any lazily loaded file (the Leaflet chunk), any static file fetched twice, any console or page error, any video request outside the home hero's rules (none before
    the load event, none at 390, with reduced motion, a touch screen, Save-Data, cellular, 3g or 2g; exactly one, at most 1 MiB, otherwise), and that
    Chrome parses the speculation rules and prefetches a menu link on pointer down.
  - `embeds` clicks, Enter-presses and Space-presses every click-to-load embed under the CSP with every foreign request aborted (never register a
    route after `abortForeign`: Playwright asks the newest route first); the store map also by tap at 390, with reduced motion and from the store cards
    (no request before "Karte laden", markers, popups, centring, "Reset"; tiles aborted). Never contact an embed host, tile.openstreetmap.org or the old site from a script or a browser.
  - `design` (pure node, about 1 s, no build needed; d99, d100): `src/styles/tokens.css` and `tokens.mjs`, `src/assets/brand-fonts/fonts.css` and every file of `brand-fonts/fonts/` byte-equal to `design-system/dist` (no other file there), no colour literal (`#hex`, `rgb()`, `hsl()`, named colour), no raw `font-size` or `font` size and no font family that is not a font token in `src/**/*.{astro,css,ts}` outside the synced files, every `var(--x)` is a token, no custom property defined anywhere outside `tokens.css`. No allowlist; the helpers are in `tools/lib/design.mjs` (`test/design.test.mjs`).
  - `business` (pure node, about 0.1 s, no build needed; d103): `src/lib/business.mjs` and every file of `src/content/stores/` byte-equal to `business-data/dist/website` (no other file there), and the legal texts carry the company facts of `business-data/data/company.json` (Impressum: register court and number, VAT ID, managing director, e-mail; Datenschutz: company name, managing director, e-mail). It only reports: the lawyer's text is never rewritten, so a changed fact is changed there by hand. No allowlist (`test/business.test.mjs`).
  - `hit` (Chrome and WebKit, 1440 and 390, about 25 s): every visible link, button, summary and form control of the 16 pages is the top-most element at the
    centre of its first box (`elementFromPoint`; the menu opened at 390, the hero film playing once), and the primary calls to action (home hero, header and
    footer "Termin buchen" and "Shop") really navigate when clicked (1440) or tapped (390). A photo or shade on top of a control passes every other check, since
    Tab, Enter and `focus()` ignore it, and fails here (d91). `mailto:`, `tel:` and the Google Maps and Apple Maps route links are only hit-tested and their href validated, **never clicked** (they
    open a mail client, the phone or a maps app); the shop link is asserted as one navigation request to `SHOP_URL`, aborted by the check, as is every other non-local request.
- Playwright is not an npm dependency: the checks import it from `PLAYWRIGHT_MODULE` or `/Users/timo.alts/dev/astro-conversion-kit/node_modules/playwright`
  (system Chrome and WebKit).
- Measuring, not gating: `npm run perf` (LCP element and time, CLS, requests, bytes; `--throttle fast4g|slow4g`, `--browsers chrome,webkit`) and
  `npm run screens` (full-page screenshots at 390, 768, 1440 into `review/`, git-ignored). Never request `//` from the review server (it crashes).
- The release build is `PUBLIC_INDEXABLE=true npm run build` followed by `npm run verify:release`. Rebuild with a plain `npm run build` afterwards so
  `dist/` is the dev build again.

## Redirects
- `docs/old-urls.json` is the frozen list of every old URL (status, fate, hop). `tools/redirect-map.mjs` is the IA table as data;
  `npm run redirects:build` writes `redirects.csv` and `cloudflare-query-redirects.csv` (the `?p=` Single Redirects). `npm run build` writes
  `dist/_redirects` for the build (dev shop or production shop, `{SHOP_URL}` in the csv). Never hand-edit these files.
- The old pages, the crawl and the baseline are in git history, not in the tree: `docs/LAUNCH.md` says how to restore them.

## Indexing switch
- Every build is `noindex, nofollow` with a blocking robots.txt and no sitemap unless `PUBLIC_INDEXABLE=true`.
- Only the launch build sets it. Never set it in a preview deployment or commit it to a config file.
- Canonical, Open Graph, JSON-LD and sitemap URLs use the build origin: `https://bike-one.dev` (or `SITE_ORIGIN`), `https://bike-one.org` in the release build.

## Hosting
- Target: Cloudflare Pages, static output. Headers in `public/_headers` (one `/*` rule: security headers, a CSP without third parties, `frame-src`
  only the two embed hosts, `img-src` adds tile.openstreetmap.org, and the `Speculation-Rules` header that names `/speculation-rules.json`; cache rules for `/_astro/*`, the icons (`favicon.ico`, `apple-touch-icon.png`, `icon-192.png`, `icon-512.png`), the film files and the rules
  file). Launch steps: `docs/LAUNCH.md`.

## Files
- `docs/plan.md`: how the site is built and the decision ledger (one row per behaviour change; also in `.conversion/state.json`, added with
  `node scripts/state.mjs --dir . decision '{...}'`). `docs/redesign.md`: IA, design decisions, structure. `docs/third-party.md`: the embeds.
  `docs/LAUNCH.md`: launch. `docs/TODO.md`: open items. `docs/old-urls.json`: the frozen old URLs.

## Secrets
- No keys, tokens or real email addresses in the repo. Use `.env` (ignored) and `.env.example`.
