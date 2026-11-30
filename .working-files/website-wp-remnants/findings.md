# WordPress remnants audit of `website/` (2026-11-30, branch website-import, HEAD 20cd155)

Source: project-manager audit (read-only, no network). The agent could not write this file itself; this is the condensed report. The scratch script
`proposed-wp-assertions.mjs` in this folder reports 19 problems today (run from `website/` after a build).

## Cause of the WordPress favicon
`website/public/favicon.ico` IS the WordPress icon: an 80x80 RGBA PNG under an `.ico` name showing the white WordPress "W" in a grey circle
(SHA-256 `c965a500f698483526faf92ac286047cecd825608cd1d83276de392b30a13a83`, 3241 bytes, PNG text chunk `Software: Adobe ImageReady`).
It is byte-identical to `capture/assets/root-favicon.ico` of the deleted capture (`git show 3b4f544:capture/assets/root-favicon.ico`): the import
(commit `75f2669`) copied the WordPress root icon; the real BikeOne icon of the old site was never captured. `Base.astro:35` has one
`<link rel="icon" href="/favicon.ico" />` and nothing overrides it. `npm run verify` passed because `tools/checks/wp.mjs` only greps text files.
`apple-touch-icon.png` is fine (BikeOne, 180x180). Browser or Cloudflare caching is not the cause, it only delays the fix.

## Findings

| ID | Severity | Finding | Action |
|---|---|---|---|
| F-01 | visitors | `public/favicon.ico` is the WordPress "W" | replace with a real multi-size ICO from `src/assets/brand/icon.png` (512x512) |
| F-02 | visitors | icon set incomplete: PNG named .ico, 80 px, no sizes, no 32/192/512 | real ICO 16/32/48, `public/icon-192.png`, `icon-512.png`, link tags with sizes, cache rules, new file names (cache busting) |
| F-03 | visitors, crawlers | blog posts carry Austrian copy (Wien, "in Österreich", "€ 2.000") from the former Austrian agency | OWNER decision (text is never retyped): supply German figures, cut, or keep |
| F-04 | internal | `wp` check blind to binaries, icon content, file names, metadata, old staging hosts | add assertions (see below) |
| F-05 | visitors (shop) | `backend/apps/storefront/public/favicon.ico` is the Medusa starter triangle | separate shop task, owner decision |
| F-06 | internal | tracked history files name WordPress and staging hosts (`.conversion/state.json`, docs ledger, `test/dev-origin.test.mjs:13` fixture `bikeone.cvires.at`) | harmless history; optional one-line fixture swap to `https://example.org/` |
| F-07 | internal | untracked local ballast: `.conversion/media-cache` 1.1 GB, `review/` 305 MB, `.local/` 18 MB | owner decision, nothing deployed |
| F-08 | crawlers | `/wp-admin`, `/wp-login.php`, `/xmlrpc.php`, `/wp-json/*`, `/wp-content/*` return the native 404 | leave as 404; optional Cloudflare WAF rule at launch |

## Proposed new `wp` assertions (no allowlist)
1. `dist/favicon.ico` hash not in a denylist (`c965a500...` and WordPress `w-logo` hashes if known).
2. `dist/favicon.ico` starts with `00 00 01 00` and holds 16, 32 and 48 px images.
3. `dist/apple-touch-icon.png` is 180x180, `icon-192.png` and `icon-512.png` exist at the declared sizes.
4. No file name in `dist/` or `public/` matching `(^|[/_.-])(wp-|cropped-|elementor|woocommerce|placeholder|gravatar)`, `-scaled.`, or `-\d+x\d+.(jpe?g|png|webp|avif)`.
5. No binary in `dist/` (latin1) contains `wordpress|yoast|elementor|woocommerce|gravatar|adobe imageready|cvires|strato-hosting|la-studioweb`.
6. No text file in `dist/` contains `cvires.at`, `strato-hosting`, `la-studioweb`, `blackinc.cc`, `gmpg.org`, `api.w.org` or `<meta name="generator"`
   (the Impressum credit "Impressum Generator Deutschland von AdSimple" is not a meta tag).
7. Every page has `<link rel="icon" ... sizes=...>` and `<link rel="apple-touch-icon">`, each linked file exists.
8. Also scan `public/` text files, and `tools/` and `test/` except one named fixture.

## Checked, no finding
`dist/` text (dev and release): zero hits for wordpress, wp-, woocommerce, elementor, yoast, jquery, gravatar, xmlrpc, wlwmanifest, `?p=`, `api.w.org`,
`cvires`. Head tags native, RSS native without `<generator>`, Open Graph/JSON-LD on the build origin, images and hero films without WordPress
metadata (only encoder tags), alt texts German sentences, blog and legal bodies without shortcodes or block comments, CSS without WordPress selectors,
every file in `public/` referenced.

## Harmless history to leave alone
Redirect sources (`/wp-sitemap*.xml`, `/Marke/*/feed/`, `/comments/feed/`, `?p=` rows, `redirects.csv`, `docs/old-urls.json`), migration docs, `.working-files/*`,
the `https://bike-one.dev/*` rule in `_headers`, the Impressum generator credit, blog import timestamps, the `/feed/` path.

## Not checked
The deployed site (headers, Cloudflare cache, what browsers or Google show now), a browser run, exiftool metadata (identify/strings/ffprobe used),
the old `/wp-content/uploads/2026/02/favicon.png` (not in the inspected history), the shop beyond its favicon, legal wording (Impressum still cites the TMG).

## Note
`website/src/lib/site.mjs` was modified at 08:01 by someone else (formatting to double quotes and `TAGLINE` shortened to
"Erstklassige Bikes, Beratung & Service"). Not part of this audit; do not commit it unseen.
