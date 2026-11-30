# Launch: BikeOne

The site is static: `npm run build` writes `dist/`, Cloudflare Pages serves it. The site lives in the `website/` folder of the bike-one-shop repository; every `npm` command runs from `website/`. What is still
open before launch (accounts, legal sign-off, DNS) is listed in [`TODO.md`](TODO.md); this file is the procedure.

## Cloudflare Pages project

| Setting | Value |
| --- | --- |
| Root directory | `website` (the repository also holds the Medusa backend and storefront; set the build watch paths to `website/*`, `design-system/**` and `business-data/**`: a change to the backend or storefront does not start a build, a change to the design tokens or to the company, store and opening-hours facts does, because `src/styles/tokens.css` is a copy of `design-system/dist` and `src/content/stores/*.json` and `src/lib/business.mjs` are copies of `business-data/dist`; dashboard step for the owner, in the development project now and in the production project at launch. The build itself reads only `website/`) |
| Framework preset | none (Astro, static output) |
| Build command | `npm run build` |
| Build output directory | `dist` |
| Node version | 22 (`NODE_VERSION=22.23.4`, same as `.nvmrc`) |
| Production branch | `main`. This Pages project is the development site: its "production" is `https://bike-one.dev` (never indexed). The `dev` branch is its preview deployment. The real production site (`bike-one.org`) will be a second, separate Pages project, set up at launch |
| Environment variables | `SITE_ORIGIN` (optional, default `https://bike-one.dev`); `PUBLIC_INDEXABLE=true` only for the launch build, see below |

- `npm run build` runs `astro build` and then writes `dist/_redirects`, the sitemap (release build only) and the origin safety net.
- `public/_headers` is copied to `dist/_headers` and applies security headers, the CSP (no third party; `frame-src` only the three embed hosts)
  and `X-Robots-Tag: noindex` for `https://bike-one.dev/*` and `https://*.pages.dev/*`. Whether Pages applies them as written is not verified
  yet (`TODO.md`, Hosting): check the response headers of the first deployment.
- `dist/_redirects` holds 141 rules (23 dynamic; the Pages limits are 2000 static and 100 dynamic): the old URLs, each in one hop to a built
  page or to the shop. It is generated from `docs/old-urls.json`, `tools/redirect-map.mjs` and `redirects.csv`; never edit it by hand.

## Domains and DNS

- Development: custom domain `bike-one.dev` on the development Pages project, whose production branch is `main` (custom domains attach to the production branch only; Cloudflare adds the DNS record when the domain is in the same account).
  Every build is `noindex` and `robots.txt` disallows everything. Never set `PUBLIC_INDEXABLE` for it.
- The shop is separate: `shop.bike-one.dev` in development, `shop.bike-one.org` in production (`SHOP_URL`, a dev build links to the dev shop).
- Launch: create the second Pages project for production (same repository, root directory `website`, same build settings) and add `bike-one.org` as its custom domain, then point DNS at it (the records Pages shows); decide where `www` goes
  (a redirect to the apex is the usual choice). Keep the record of `shop` untouched.
- `Strict-Transport-Security` is a zone setting (SSL/TLS, Edge Certificates), not a `_headers` rule; `includeSubDomains` also covers the shop.

## The launch build

1. `PUBLIC_INDEXABLE=true npm run build`: canonical, Open Graph, JSON-LD, sitemap and feed name `https://bike-one.org`, the shop link and the
   `_redirects` targets name `shop.bike-one.org`, pages are indexable, `robots.txt` allows and names `https://bike-one.org/sitemap-index.xml`.
2. `PUBLIC_INDEXABLE=true npm run verify:release` (review server running) must pass.
3. Set `PUBLIC_INDEXABLE=true` as a production build variable of the new production Pages project only, never of the development project (its
   `main` branch serves `bike-one.dev`), or deploy the local build to the production project: `npx wrangler pages deploy dist --branch main`.
   The development project and its previews are built with a plain `npm run build`.
4. Create the 20 Single Redirects of the `?p=` shortlinks from `cloudflare-query-redirects.csv` (Rules, Redirect Rules; one rule per row,
   a rule on `http.request.uri.query`, 301): `_redirects` cannot match a query string.
5. Search Console: add the property, submit `https://bike-one.org/sitemap-index.xml`, watch Coverage for the old URLs (the list is
   `docs/old-urls.json`; an export of the queries and pages before the switch shows whether a URL is missing).
6. Keep the old host running, untouched, until the 30-day watch is done.

## After launch

- Day 1: open every row of `docs/old-urls.json` against `https://bike-one.org` (status and `Location`), check the 404 log for missed URLs and add
  them to `tools/redirect-map.mjs`, then `npm run redirects:build`, `npm run build`, `npm run verify` and redeploy.
- Day 7 and 30: Search Console coverage and crawl errors; compare organic traffic with the period before.

## Rollback

- Pages keeps every deployment: in the dashboard (Deployments) promote the previous one, or `npx wrangler pages deployment list` and redeploy.
- A bad redirect row: fix `tools/redirect-map.mjs`, `npm run redirects:build`, rebuild, deploy.
- Launch itself: point the DNS record back at the old host (it is untouched, see step 6).

## Restoring the old pages, the capture and the baseline

The old site's markup, the crawl (`capture/`), the parity baseline (`baseline/`), the old scripts and the media plan were deleted from the tree in
commit `5a84a3b` ("refactor: delete the WordPress sources, the capture and the parity pipeline"); the commit before it, `eeaf13b`, still has them.
Restore a folder without touching the rest:

    git archive eeaf13b capture baseline | tar -x -C website    # into website/; or name other paths: scripts src/content/pages tools/extract.mjs ...
    # eeaf13b is a commit of the imported history, whose tree has the site at its root, hence git archive and not git checkout

The hero film is back in the tree since decision d83 (`docs/hero-video.md`); to take it out again, revert the commit named there. The 1.1 GB of
original uploads were never committed; on the machine of the conversion they are in `.conversion/media-cache/` (git-ignored).
