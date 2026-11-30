# Open items

The owner's list of what is still open before and after launch. One line per item: who acts (owner, lawyer or engineer) and what blocks it.
Decisions that are taken live in `docs/plan.md`; why the site looks as it does is in `docs/redesign.md`.

## Legal

Nothing in the legal texts is edited by an engineer without the lawyer's text; the pages render `src/content/legal/*.md` as they are.

- [ ] Datenschutz names eTermin, the JobRad calculator and the OpenStreetMap tile server as embeds, each with provider, data (the visitor's IP address and browser data go to the provider once the visitor clicks "laden") and legal basis; owner and lawyer, blocked by the legal review.
- [ ] Datenschutz: the store map is no longer Google Maps (d102; `src/content/legal/datenschutz.md` names no map provider at all, checked 2026-11-30, so there is no Google Maps paragraph to remove). It must name the OpenStreetMap Foundation (UK, a third country: the lawyer checks the basis of the transfer) as the provider of the map tiles on Ueber uns: after the click on "Karte laden" the browser sends the IP address, browser data and the site's origin (Referer) to tile.openstreetmap.org; legal basis consent by the click or legitimate interest, the lawyer decides. Whether the plain route links to Google Maps and Apple Maps (nothing is sent before they are followed) need a sentence; owner and lawyer, blocked by the legal review. Engineers do not edit the legal text.
- [ ] Datenschutz drops the shop-only items about payment and shipping that this site does not have (they belong to the shop's own policy); owner and lawyer.
- [ ] Datenschutz typos "ZugriƯ" and "IPAdresse" (and the URL cut by a line break) are fixed in `src/content/legal/datenschutz.md`; engineer, as soon as the lawyer's final text exists.
- [ ] Impressum cites the TMG and must cite the DDG (Digitale-Dienste-Gesetz, in force since May 2024), and must name both stores and the legal entity details (today it names only the Oldenburg address); owner and lawyer.
- [x] Licence notices of the legal-security review (2026-11-30): the Leaflet chunk carries the BSD-2-Clause text (`astro.config.mjs` postBanner, asserted by `size`), and the font cuts keep the OFL name records (design-system 1.2.1, asserted by `size` and the design system's `check`); engineer. The lawyer items stay open.
- [ ] Run the project's `legal-security-reviewer` agent (`.claude/agents/legal-security-reviewer.md` in the bike-one-shop repository) on the CSP, the click-to-load text, the fonts and the legal pages, then a lawyer; engineer starts it, the lawyer's sign-off blocks launch.
- [ ] Cookie and consent handling stays click-to-load (no cookies, no analytics, no third-party request before a click); revisit only if analytics or another embed is ever added; owner decision, nothing blocks it.

## Content and claims to confirm

All are verbatim from the old site; the owner decides what stays. Engineer changes the text once the answer is in.

- [ ] "bis zu 40 %" (home, service) and "bis zu 30 %" (blog post): savings claims in copy and snippets; owner, blocked by proof of the figures.
- [ ] Canyon Collect & Ride and "authorised service partner": still true, and at which store; owner.
- [ ] Austria and Vienna in two blog posts ("Allein in Österreich ...", "in Städten wie Wien", "Österreich wurde 2024 fast jedes zweite ...") on a site for Oldenburg and Osnabrück: keep, rewrite or cut; owner.
- [ ] Author of the blog posts: today the Article data names the organisation; owner names a person or confirms the organisation.
- [ ] Rights for the `DAY2_*` studio photos used in two posts (and the descriptions of them); owner, blocked by the photographer's licence.
- [ ] Partner logos for Dienstradleasing (JobRad, BusinessBike, Mein-Dienstrad.de, ...): exact names and alt texts before they return to the site; owner.
- [ ] Jobs page: are the openings current, the currency of the list, and how people apply (no contact is stated); owner.
- [ ] Keywords "E-Bike", "Rennrad", "Gravelbike", "Trek Händler Oldenburg" in titles and descriptions only if the shops really sell and are dealers of them; owner, then engineer.
- [ ] Per-store services (which store does fitting, workshop, leasing, Canyon service), so pages and structured data can name a city per service; owner.

## Hero video

The home hero plays an 8 s showroom loop behind the headline; its first frame is the poster (decision d83, how it is made: `docs/hero-video.md`).

- [ ] The visible SCOTT lettering on the bike in the trainer shot (Scott is not one of the seven brands on the site) is accepted for now; owner decides whether a different shot or a re-cut should replace it (brand consistency); engineer re-cuts with `docs/hero-video.md`.
- [ ] Cloudflare's terms for serving video from Pages (about 1.2 MiB for the two files, 0.5 MiB per visit): owner confirms it is permitted on the plan in use.
- [x] Image rights and consent of the people in the film: the owner confirmed they are cleared (2026-11-27).
- [ ] Real Safari (macOS, iOS, Low Power Mode) and Android Chrome: does the film start, does the poster stay when autoplay is refused, does the H.264 fallback look right; owner or engineer with the devices. In Chrome on macOS the H.264 fallback (hardware decode) shows the first frame about 7.7 of 255 brighter than the poster (AV1 2.8); only browsers without AV1 use it.
- The original film is `website/.conversion/video-download/VidOne.mp4` (HEVC, 27.8 MB, untracked and git-ignored, only on this machine: keep a copy). `website/.local/hero.mp4` (the old 17.67 MiB encode) is no longer needed.
- Rollback: `git revert` of the hero commit (hash in `.working-files/website-performance/notes-implementation.md`) restores the photo-only hero and the "no video" assertions.

## Icons and leftovers of the old site (audit `.working-files/website-wp-remnants/findings.md`, 2026-11-30)

- [ ] Optional: a designer-made mark for the small sizes. `public/favicon.ico` shows the red 1 of `src/assets/brand/icon.png` on black (the full wordmark is mush at 16 px, decision d86); a purpose-drawn 16/32/48 px mark may replace it, rebuilt with ImageMagick into a 16/32/48 ICO; designer.
- [ ] After the deploy, purge `/favicon.ico` and `/apple-touch-icon.png` (and the HTML) in Cloudflare: browsers and Google keep a favicon for days. Check in a private window; the head links `/favicon.ico?v=2`, bump the number when the file changes again; owner or engineer with dashboard access.
- [ ] The shop's own favicon (`backend/apps/storefront/public/favicon.ico`) is the Medusa starter triangle: a separate task in the shop, owner decides the mark (F-05).
- [ ] Blog copy from the former Austrian agency (Wien, "in Österreich", the "€ 2.000" figure): see the Austria item under Content and claims (F-03); owner supplies German figures, cuts or keeps.
- [ ] Local ballast that is git-ignored and never deployed: `.conversion/media-cache` (1.1 GB), `review/` (305 MB, regenerated by `npm run screens`), `.local/` (18 MB, holds the only copy of the hero source); owner may delete what is not needed (F-07).

## Business data (`../business-data/`, decision d103)

- [ ] Cloudflare Pages: add `business-data/**` to the build watch paths too (store, company and special-hours changes live there; the store files and `src/lib/business.mjs` are copies of its `dist/website`); owner, dashboard.
- [ ] Optional, owner: a Cloudflare Pages deploy hook called once a night (cron) so a special-hours entry appears and expires without a push; without it an entry shows after the next build and the small script hides it after its last day (d103).
- [ ] Legal texts and the data spell the same facts differently (owner and lawyer decide, the check never rewrites): the Impressum writes "Rheinstrasse 16" and "26135 Oldenburg(Oldb)", the Datenschutz "Rheinstr. 16" and the phone "0441 984 89483" (the data: "Rheinstraße 16", per store "0441 984 894 83" and "0541 440 952 84"; there is no company phone).

## Design system (`../design-system/`, plan `.working-files/design-system/plan.md`; decisions d95 to d101)

- [ ] Cloudflare Pages: add `design-system/**` to the build watch paths of the website project (next to `website/*`), and to the production project when it is created; without it a token change does not deploy the site; owner, dashboard.
- [ ] Brand-book pass: vector logo (no vector master or brand book exists, only `src/assets/brand/logo-white.png`, `icon.png` and the shop's two traced SVGs), clear space and minimum size (proposed in the plan: the height of the 1, wordmark 20 px high; pending a designer); owner or designer, then engineer.
- [ ] Stage 1b (optional, visible at pixel level): consolidate the 11 `--text-*` sizes to about 7 steps and rename them; engineer, owner looks at the screenshots.
- [ ] Owner look at the Stage 1c screenshots (`review/stage8/`, side by side before and after, 16 pages x 390, 768, 1440, made from a scratch build of the commit before) and a check on a real iPhone and an Android phone: Space Grotesk and Inter render, headings hyphenate (`hyphens: auto` needs `lang="de"`, set), nothing wraps badly; the Datenschutz typo character `Ư` (U+01AF, a broken "ff" in the legal text) and the `₂` of CO2 fall back to Arial (`docs/fonts.md`), the lawyer's text replaces the first; owner, engineer fixes what is found.
- [ ] `size-adjust` of the font fallbacks (`docs/fonts.md`): one post title at 390 still wraps a line differently when every font file arrives 1.8 s late (CLS 0.024 in that stress test, 0 on a normal connection); re-run `design-system/scripts/fallback-metrics.mjs` when the copy changes a lot; engineer, low priority.
- [ ] The 600 files (`space-grotesk-de-600`, `inter-de-600`, 23.7 KB together) are in `src/assets/brand-fonts/` and in `dist/_astro/` but no rule uses weight 600 and no page requests them; the shop will use them. Drop them from `design-system/scripts/specimen.mjs` (`FONTS`) if the shop does not; engineer, with Stage 2.3.
- [ ] Dark scheme in the website (defined and contrast-checked, not enabled, d97): import `tokens-dark.css`, a theme toggle with `data-theme`, a dark `theme-color`, review every page and the text-on-photo measurement in dark, dark pairs in `a11y`; engineer, owner decides when.
- [ ] `--ok` on `--ok-bg` is 4.07:1 and `--wait` on `--wait-bg` 2.69:1 in the light scheme: no page uses them as text; if one ever does, change the tokens first (no pair guards them today).
- [ ] The `design` check could also enforce radius, z-index and the three breakpoints (plan section 5, 2c); engineer, low priority.
- [ ] Storefront (Stage 2: sync tokens and preset, fix its three failing colours, Inter stays, Oswald and JetBrains Mono go) and a "superseded by design-system/" note in `wireframes/`; separate tasks.

## Product and information architecture

- [ ] Brand landing pages (Trek, Specialized, Cervélo, Pinarello, Ridley, Wilier, Factor) or keep redirecting every `/Marke/<brand>/` to the shop home: local landing pages need new copy from the owner; owner decides, then engineer.
- [ ] Shop deep-link URL scheme: all old shop URLs (`/product/...`, `/shop/`, `/ebikes/` and so on) redirect to the shop home because the shop's URLs for brands, categories and products are not known; engineer, blocked until the shop has stable handles (then refine `tools/redirect-map.mjs`).
- [ ] Google Business Profile per store, so the local pack works and `geo` and `sameAs` can enter the BikeStore data; owner, blocked by the profiles.

## Hosting and launch

- [ ] `Strict-Transport-Security` is a Cloudflare zone setting (Edge Certificates), not a `_headers` rule, and `includeSubDomains` also covers `shop.bike-one.org`; owner decides jointly for site and shop.
- [ ] The `public/_headers` rules (CSP, nosniff, Referrer-Policy, Permissions-Policy, `Speculation-Rules`, the `Content-Type: application/speculationrules+json` rule for `/speculation-rules.json`, the one-day cache of the icons and the film files, noindex on `bike-one.dev` and `*.pages.dev`) are checked locally only; engineer verifies the live response headers after the first Cloudflare Pages deployment (and that Pages lets a `_headers` rule set the `Content-Type` of that file).
- [ ] Only checkable after the first Cloudflare Pages deployment (`curl -sI`, then a run of `npm run perf` against the preview URL): brotli on HTML and CSS, HTTP/2 and HTTP/3, Early Hints (whether the `<link rel=preload>` tags are used), `Accept-Ranges` and edge caching of `/hero.webm` and `/hero.mp4` (the local review server answers ranges, Pages is unverified), the 25 MiB file limit (the largest file is 0.69 MiB, `dist/` about 14 MB), and that serving the film is within Cloudflare's terms (see Hero video); engineer, owner for the terms.
- [ ] Create the 20 Cloudflare Single Redirects of the `?p=` shortlinks from `cloudflare-query-redirects.csv` (a `_redirects` file cannot match a query string); owner or engineer with dashboard access, blocked by the zone.
- [ ] Search Console export (queries, pages, indexed URLs) to check that no old URL with traffic is missing from `docs/old-urls.json`; owner, blocked by Search Console access.
- [ ] Custom domain `bike-one.dev` on the Cloudflare Pages project for development, `bike-one.org` at launch (see `docs/LAUNCH.md`); owner, blocked by the Pages project.
- [ ] `gh auth login` and `npx wrangler login` on the machine that deploys; owner.

## Testing gaps

- [ ] Real Safari and real iOS touch: the `hit` check taps in Playwright's WebKit with a touch context (`hasTouch`, `isMobile`), which is not Safari on a phone; tap the hero "Termin buchen" and "Zum Shop", the menu and the footer links once on a real iPhone and on Android; owner with a phone, or engineer.
- [ ] The feed's built-in XML viewer (`/feed/` opened in a browser) logs Content-Security-Policy console errors; cosmetic (no visitor opens the feed in a tab, readers fetch it), left as it is; engineer, only if wanted.
- [ ] The console message `Prefetch request denied: URL must be secure` appears only on `http://localhost` (the speculation rules need https) and not in production; no action.
- [ ] Real Safari and iOS autoplay of the hero film: see Hero video.
- [ ] Firefox: Playwright's Firefox does not start on this machine (`Could not find profile folder`); run the site once in real Firefox on macOS or Windows; engineer.
- [ ] Android Chrome (Save-Data, cellular behaviour, touch targets on a real device); engineer or owner with a phone.
- [ ] The menu button's `aria-expanded` in Safari (native for popover invokers in Chrome, unverified in Safari); a three-line script would set it everywhere if wanted; engineer.
- [ ] The store map with real tiles (d102): tested only with every request to tile.openstreetmap.org aborted, so the tile images, the Referer the server receives and the attribution over real tiles are unseen; load the map once on the deployed site (Chrome, Safari, a phone); engineer, after the first deploy.
- [ ] The route links "Route mit Google Maps" and "Route mit Apple Maps" (d102) are never followed by any check (they can open an app): follow each once by hand on a desktop and on a phone and confirm the destination is the store; owner or engineer.

## Repository

- [x] The 26.5 MiB HEVC `public/VidOne.mp4` and the 17.7 MiB `public/hero.mp4` were removed from the whole history (2026-11-26, `git filter-repo`; the commit hashes changed). The only copies are `.local/hero.mp4` and `.conversion/video-download/VidOne.mp4`. A backup of the history as it was is the bundle `bike-one-shop-website-before-filter.bundle` next to the repository (outside it).
- [x] `website/` merged into the bike-one-shop repository with its history (see the merge commit on the import branch).

## Reviewer notes (legal-security-reviewer, 2026-11-27; verdict: merge pass, dev deploy pass with conditions, launch blocked by the legal items above)

- [ ] Embed iframe: add `sandbox="allow-scripts allow-same-origin allow-forms allow-popups"` and `referrerpolicy="strict-origin-when-cross-origin"` in `src/components/Embed.astro`, then test eTermin and the JobRad calculator (needs the live hosts, so after the first deploy); engineer.
- [ ] Review server: reject a non-localhost `Host` header and compare `realpathSync` with `dist/` (local tool, optional); engineer.
- [ ] Run `npm audit` in `website/`; engineer.
- [ ] Check that the commit author address in the history is the intended one before the repository becomes public; owner.
- [ ] Datenschutz: also name Cloudflare Pages (server logs, IP, third-country transfer, processing agreement) and the data typed into the eTermin form; Impressum: second quick contact (phone), VAT ID instead of the tax number, drop the discontinued ODR text (all with the lawyer); owner.
- [ ] Claims: also "bis zu 70 %" (helmet post); PAngV/financing notes for leasing; written consent of the people in the film kept on file (§ 26 BDSG); owner.
- [ ] Confirm the German accessibility statement (BFSG) is not required; owner.
