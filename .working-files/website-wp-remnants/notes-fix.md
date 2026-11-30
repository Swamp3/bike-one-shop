# WordPress remnants: fix notes (2026-11-30, branch website-import)

## Commits (not pushed; `website/src/lib/site.mjs` untouched, still the owner's uncommitted edit)
- 5baa458 fix: BikeOne icon set instead of the WordPress favicon (F-01, F-02; d86)
- 4b76dae test: wp check reads binaries, icons, file names and the sources outside src (F-04, F-06 fixture; d87)
- f7d8739 docs: icon files, the wider wp check and the open icon items

## Icons
- `public/favicon.ico`: real ICO (00 00 01 00, 16/32/48 px, 7.4 KB). `icon-192.png`, `icon-512.png`: full wordmark on opaque black, square, no alpha.
  `apple-touch-icon.png` (180x180, BikeOne) kept: the new wordmark icon is the same artwork.
- Small-size mark chosen: the red "1" alone on black, tight crop of `src/assets/brand/icon.png`, white sliver of the N masked out (pixel mask
  r-g), 76 % of the height, Lanczos down to 16/32/48. Compared (`icons/candidates-enlarged-A-C-B-D.png`, rows top to bottom): A full wordmark
  (unreadable at 16, small at 32), C crop of "ON1E" (mush at 16), B the 1 with the N sliver (the white fragment reads as noise), D the pure 1
  (clean at all three sizes). A designer may later supply a better mark (docs/TODO.md).
- Views: `icons/ico-enlarged.png` (the three ICO frames, 16 x16, 32 x8, 48 x5 nearest-neighbour), `icons/icons-1x.png` (16/32/48 and the 192 at 1x),
  `icons/cD_{16,32,48}.png`.
- Head (Base.astro): `<link rel="icon" href="/favicon.ico?v=2" sizes="48x48">`, `<link rel="icon" href="/icon-192.png" type="image/png" sizes="192x192">`,
  the apple-touch-icon. Cache busting: the ICO keeps its path (clients that ask `/favicon.ico` without a head still get BikeOne) but is linked with `?v=2`
  (browsers key their favicon cache on the full URL); the PNG is a new name. A `{/* */}` comment, so no bytes shipped. icon-32 skipped (the ICO has 32).
- `_headers`: one-day cache for `/icon-192.png` and `/icon-512.png`; `headers` check asserts them (proved red by deleting the 192 rule).

## New `wp` assertions (tools/checks/wp.mjs, pure readers in tools/lib/icons.mjs, tests in test/icons.test.mjs)
favicon SHA-256 denylist; favicon.ico real ICO with 16/32/48; apple-touch 180x180, icon-192/512 exist at size; WordPress style file names in dist/ and public/;
platform/agency/staging strings in every dist file incl. binaries (latin1); `<meta name="generator">`; every page icon link with sizes and an apple-touch
link, files exist; text of public/, tools/, test/ scanned (only tools/checks/wp.mjs exempt, it names the strings). Run time 0.2 s.
RED once by hand, each on dist/ or a stray file, then restored: WordPress favicon restored (3 findings: Adobe ImageReady, hash, not an ICO); `dist/x-cropped-1.jpg`;
ICO without 48 px; apple-touch-icon replaced by the 192 px file; icon-512 removed; "Adobe ImageReady" appended to a PNG; `<meta name=generator>` in dist/index.html;
page icon link without `sizes`; link to a missing `/icon-193.png`; `public/x.txt` with a platform name; `public/x-gravatar.png`; `tools/x.mjs` with the staging host.
(The first generator attempt did not match because dist HTML is minified: `<meta charset="utf-8">`; the second proved it red.)
Remaining wp findings: none (`wp: ok (289 files scanned)`, release 291).
F-06: only the fixture of test/dev-origin.test.mjs became `https://example.org/`; docs and state history untouched.

## Verification
- Fetched from the review server (localhost only): `/favicon.ico?v=2` ICO [16, 32, 48], 200 image/x-icon; icon-192 192x192, icon-512 512x512, apple-touch 180x180.
  All 16 pages of dist carry the new link tags (grep: 16 of 16, 0 missing). The review server does not apply `_headers` cache rules (not asserted there).
- `npm run verify` (dev): `verify: all 10 checks passed` (wp: ok (289 files scanned), headers: ok (11 header rules, ...), links: ok (16 native pages, 16 stylesheets),
  size: ok (home: HTML 27.9 KB (gzip 6.6 KB) ...), net ok, embeds ok).
- `npm test`: `# tests 22 / # pass 22 / # fail 0`.
- `PUBLIC_INDEXABLE=true npm run build` + `npm run verify:release`: `verify: all 10 checks passed` (wp: ok (291 files scanned)).
- dist/ is the dev build again, the review server (pid 32432, :4321) was started by me and is still running.
- Gate timing: the full gates ran after commit 1 (before wp changes) and again at HEAD f7d8739; commit 2 alone was checked with `wp`, headers and unit tests, not a separate full verify.

## Decisions
d86 (icon set), d87 (wp check), both in docs/plan.md and .conversion/state.json (via scripts/state.mjs).

## Deviations
- Only one exemption in the scan: tools/checks/wp.mjs itself (it must name the strings); tools/ and test/ are scanned with the name list only, not the old
  PATTERNS (tools/redirect-map.mjs legitimately names old /wp-* URLs).
- No home-page screenshot: a tab cannot be rendered; byte and size checks instead.
- The Austrian blog copy (F-03) already had a TODO item; the new section points to it instead of repeating it.

## Not checked / risk
- How real browsers render the favicon (Chrome tab, Safari, Firefox, iOS home screen) and whether the red 1 reads well at 16 px on a light tab bar (black square, so it should).
- Cloudflare caching, the live headers, Google's favicon cache: purge `/favicon.ico` and `/apple-touch-icon.png` after the deploy (docs/TODO.md).
- The shop favicon (Medusa triangle, F-05) is untouched.
- `/favicon.ico?v=2` and `/favicon.ico` both resolve to the same file on Pages; the Chrome pick between the 48x48 ICO and the 192 PNG is its own business.
