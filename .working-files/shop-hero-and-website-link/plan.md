# Shop: hero like the website, and a way back to the website

Owner requests (2026-11-30): "adapt the hero image in the shop so it matches the website" and "the BikeOne logo at the top or another element
should link back to the website; plan a link from the shop to the website".

## 1. Hero (`backend/apps/storefront/src/modules/home/components/hero/index.tsx`)

Today: `public/images/hero-autumn-ride.jpg` (1376x768, a misty landscape from the wireframes, very likely a generated placeholder: the
guidelines forbid generated placeholder images in production, section 7), its own hard-coded gradient (`#121210`, `rgba(18,16,14,…)`), red
eyebrow on the photo (fails contrast, known open point of Stage 2), square buttons with a full stop in the label.

Target, matching the website home hero (`website/src/pages/index.astro`, `HeroPoster.astro`):
- Image: the website's poster, the film's first frame: `website/src/assets/photos/hero-poster.jpg` (1920x1080) and below 48rem the portrait crop
  `hero-poster-portrait.jpg` (864x1080). Copied once into `public/images/` (no build reads outside the app), served through `next/image`
  (AVIF/WebP, `priority`, `sizes="100vw"`), art direction by `<picture>`/two images with media queries, `alt` as on the website. The old
  `hero-autumn-ride.jpg` is deleted if nothing else uses it. No film in the shop (budget; the website keeps it).
- Scrim: the website's two gradients from the scrim tokens (`--scrim-31/73/94` on phone; `--scrim-90/70/20` plus `--scrim-20/12/85` from
  48rem), no colour literal.
- Text on the photo like the website: eyebrow Space Grotesk 700 uppercase in `--header-text` (white), h1 Display 700 with the website's
  `--text-h1`, lead in `--header-muted`; the shop keeps its own words (no retyping of website text), but button labels lose the full stop
  ("Bikes entdecken", "Beratungstermin buchen").
- Buttons: the guidelines' recipe (radius `--radius`, 48px high, Inter 700, primary `--accent-strong`, ghost 2px `--header-line-strong`, hover
  as on the website).
- Content aligned with the shop's container; height similar to today (the website hero is taller; keep products visible above the fold at 1440).
- Proof: the website's rule "white text on the photo has 4.5:1 against the lightest pixel behind it (3:1 for the h1)" measured once on the shop
  hero at 1440 and 390 (pixel measurement like the website `ui` check), side-by-side screenshot with the website hero.

## 2. Link from the shop to the website

Recommendation: the logo stays the link to the shop home (what shoppers expect in every shop; a logo that leaves the shop loses carts and
breaks the back button habit). A separate, visible link goes to the website, mirroring the website's red "Shop" button in its header:
- Header, desktop: a text link that says what the website offers, **"Service & Termine"** (not just "Website"), left of the search field, in the dark chrome
  (`--header-text`, hover underline), 44px target. Opens in the same tab (the website links the shop the same way).
- Mobile menu: the same entry at the top of the side menu.
- Footer: a link "bike-one.org" (the website's origin from business-data, dev: bike-one.dev) in the bottom row next to the copyright, and the
  existing legal links stay.
- URL from `SITES.website` from the shop's own `NEXT_PUBLIC_BASE_URL` (the production shop origin picks the production website; `NEXT_PUBLIC_SITE_ENV` was dropped after the legal-security review): dev shop links `https://bike-one.dev/`, production
  `https://bike-one.org/`.
- Checks: a unit or render test that the header and footer link equal the configured website origin; the storefront design check rejects a
  hard-coded `bike-one.org`/`bike-one.dev` in `src/` outside the generated module.

Owner choice: if the owner prefers the logo to go to the website, it is a one-line change; the recommendation above stands until then.
