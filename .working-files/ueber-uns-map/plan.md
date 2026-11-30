# Über uns: one map for both stores (Leaflet + OpenStreetMap)

Owner request (2026-11-30): on `/ueber-uns/` combine the two store maps into one map. Owner chose Leaflet; coordinates come from
one OSM Nominatim lookup of the two public store addresses (owner approved, 2 requests, then fixed in the data).

## Today
- `src/components/StoreCard.astro` renders, with `map`, one click-to-load Google Maps iframe per store
  (`https://www.google.com/maps?q=<mapQuery>&output=embed`, keyless, one marker only). Only `/ueber-uns/` passes `map`.
- `Embed.astro` is the click-to-load gate (consent text, button, optional plain link, iframe in a `<template>`).
- CSP `frame-src` allows `https://www.google.com/maps`; `docs/third-party.md` lists Google Maps; the `embeds` check activates every
  embed with click, Enter and Space, all foreign requests aborted.
- Store data (`src/content/stores/*.json`) has no coordinates.

## Target
- The store cards on `/ueber-uns/` lose their own map. Below the two cards: ONE map, full width of the section, showing both stores.
- The map is Leaflet (pinned npm dependency of `website/`, bundled and self-hosted by Vite, no CDN). Tiles from
  `https://tile.openstreetmap.org/{z}/{x}/{y}.png` with the visible attribution "© OpenStreetMap-Mitwirkende" (link to
  `https://www.openstreetmap.org/copyright`), as the OSM tile usage policy requires.
- Click-to-load stays: nothing (no Leaflet JS, no CSS, no tile) loads before the visitor clicks "Karte laden". The gate text names
  OpenStreetMap as provider (same wording pattern as `Embed`). Leaflet JS and CSS are a dynamic import on click, so the page's
  initial JS and CSS budgets (`size`) do not change.
- Markers: one per store, a brand `divIcon` (SVG/CSS with tokens, not Leaflet's default PNGs), keyboard focusable, with a popup:
  store name, address, "Route planen" (link to OpenStreetMap directions or a plain maps link) and "Termin buchen" (the store's
  booking page). The view fits both markers (`fitBounds` with padding); scroll-wheel zoom only after the map has focus or a click;
  no zoom animation with `prefers-reduced-motion`.
- Without JavaScript or before the click: each store card keeps a plain "In OpenStreetMap öffnen" link (nothing requested until
  followed).
- Google Maps is then used nowhere: remove `https://www.google.com/maps` from CSP `frame-src`, from `docs/third-party.md`, from the
  checks' host lists. CSP gets `img-src` for `https://tile.openstreetmap.org` only. Check `Referrer-Policy`: OSM requires a Referer
  on tile requests.
- Data: `lat`, `lng` added to both store JSON files and the collection schema (required). JSON-LD `BikeStore` gets `geo`
  (`GeoCoordinates`) from the same values (the `seo` check verifies it).

## Added by the owner (2026-11-30)
- Click on a marker zooms to that store (about zoom 16, popup open; no animation under reduced motion). A map control "Beide
  Standorte" fits both markers again.
- Click on a store card zooms the map to that store: a real button "Auf der Karte zeigen" per card, plus a pointer click on the
  card's non-interactive area (ignores clicks on links and buttons inside the card). If the map is not loaded yet, nothing loads
  silently: the button scrolls to the gate, focuses "Karte laden", and the map zooms to that store once the visitor loads it.
- Navigation: "Route mit Google Maps" (`https://www.google.com/maps/dir/?api=1&destination=<address>`) and "Route mit Apple Maps"
  (`https://maps.apple.com/?daddr=<address>`) in each card (plain links, work without JS) and in each popup. Both can open an app:
  tests never click them, they are only hit-tested and their href validated, like mailto:/tel:.

## Checks to adapt or add
- `embeds`: activates the map gate in Chrome and WebKit (click, Enter, Space); asserts no request to OSM and no Leaflet chunk before
  the click, after it the Leaflet chunk is local and every tile request goes to `tile.openstreetmap.org` only (aborted by the check).
- `net`: no OSM request and no Leaflet chunk on any page load; `headers`: the new CSP; `size`: initial budgets unchanged, the
  Leaflet chunk gets its own budget; `hit`: gate button top-most; `a11y`/`ui`: focus ring on the button, markers and popup links.
- Unit test for any pure helper (bounds, link builders).

## Legal (owner, not code)
- The Datenschutzerklärung names Google Maps for the store maps. After this change it must name the OpenStreetMap Foundation (tile
  server, IP address, UK, legitimate interest/consent by click). Legal text is never rewritten by us: add it to `docs/TODO.md`
  (Legal) for the lawyer. Same for removing the Google Maps paragraph.

## Out of scope
The booking embeds (etermin), the JobRad calculator, the storefront, a dark map style, self-hosted tiles.
