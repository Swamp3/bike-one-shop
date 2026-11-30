# Notes: one store map on /ueber-uns/ (decision d102)

## Coordinates (Nominatim, 2026-11-30 14:17 UTC)
One request per store, `https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=1&q=<address>`,
User-Agent `bikeone-site-build/1.0`, no other data. Both results have the store's street, house number and postcode.

| Store | Query | display_name | lat, lng returned | written (5 decimals) |
| --- | --- | --- | --- | --- |
| Oldenburg | Rheinstraße 16, 26135 Oldenburg | 16, Rheinstraße, Osternburg, 4. Bezirk, Oldenburg, Niedersachsen, 26135, Deutschland (node 12191995770, type house) | 53.1390281, 8.2298483 | 53.13903, 8.22985 |
| Osnabrück | Lengericher Landstraße 30, 49078 Osnabrück | 30, Lengericher Landstraße, Hellern, Osnabrück, Niedersachsen, 49078, Deutschland (way 217302289, building) | 52.2563219, 7.9928864 | 52.25632, 7.99289 |

## What changed in the plan while building
- Owner additions (same day): marker click zooms to the store, "Reset" control (first "Beide Standorte"), card button
  "Auf der Karte zeigen" plus click on the card's free area, route links to Google Maps and Apple Maps in cards and popups.
  The OSM "Route planen" link was dropped as redundant; "In OpenStreetMap öffnen" stays in each card (the one OSM link).
- The plan assumed the Datenschutz names Google Maps. It names no map provider at all (`src/content/legal/datenschutz.md`).
  `docs/TODO.md` (Legal) now asks the lawyer to name the OpenStreetMap Foundation.
- The route links and "In OpenStreetMap öffnen" sit on every store card (home, /termin-buchen/, /ueber-uns/); the
  "Auf der Karte zeigen" button and the card click only where the map is (`onMap`).

## Pitfalls found
- A plain `import 'leaflet/dist/leaflet.css'` inside the dynamically imported module makes Astro link the CSS on the page
  before the click. `?url` and a `<link>` appended by the module keep it lazy.
- `aspect-ratio` with `min-height` and an auto width widens the box (626 px at 390): `width: 100%`.
- Leaflet adds markers to the DOM only once the map has a view: key listeners must be attached after the first `fitBounds`.
- Popup `autoPan` moves the map after the zoom, the store is then off centre. Popups open without autoPan; the map is
  36rem high at least so a popup fits above the centred store at 390.
- An animated `setView` across both towns (store to store at zoom 16) ends off centre: animate only when the store is in view.
- Leaflet always puts `leaflet-zoom-animated` on tile containers; the reliable sign of zoom animation is `.leaflet-proxy`.
- Leaflet's CSS references `images/layers*.png` and `marker-icon.png`: Vite emits them to `_astro/` (no inlining, d31), nothing
  requests them (the check asserts no marker image request).

## Red proofs (2026-11-30, by hand on the real tree, every file restored and compared byte for byte afterwards)
| Mutation | Went red |
| --- | --- |
| Leaflet imported statically in the gate script | `size`: /ueber-uns/ JS is 150.3 KB (budget 10.0 KB); `embeds`: no lazily loaded JS, "the Leaflet JS and CSS did not come from /_astro/" |
| BikeStore geo with lat and lng swapped (schema.ts) | `seo`: 8 problems, "BikeStore geo {...8.22985, 53.13903} is not 53.13903, 8.22985 of its store file" |
| `https://www.google.com/maps` back in frame-src | `headers`: "CSP frame-src is ... want exactly https://www.etermin.net https://bike-leasing-calculator.jobrad.org" |
| `&travelmode=driving` added to the Google route link | `npm test` (route links test), `hit` 6 problems ("a maps link that is not a route link of the agreed shape"), `embeds` popup |
| `<img src="https://tile.openstreetmap.org/0/0/0.png">` on /ueber-uns/ | `links` ("img to https://tile.openstreetmap.org/0/0/0.png (a third-party request)"), `net` (chrome 1440, webkit 1440 and 390), `embeds` (non-local request before the activation) |
| The card loads the map itself (`load.click()` instead of focus) | `embeds`: "loaded the map without the click on Karte laden", lazy files and tiles requested before it, focus not on Karte laden (both browsers, 1440 and 390) |
| The owner's bug: popup autoPan on with the 22rem map | `embeds` 28 problems: centre 53.140245,8.229854 instead of 53.13903,8.22985, marker 0,94 px from the centre (390, with and without reduced motion; the Chrome lines were read, 28 problems in total) |
| (found while building) animated pan from one store to the other at zoom 16 | `embeds`: "Auf der Karte zeigen" centre 52.260273,8.004756, marker -553,301 px off; fixed by animating only when the store is in view |
| (found while building) Enter and Space on a marker | `embeds`: nothing happened (listener attached before Leaflet added the markers); fixed |
| (found while building) reduced motion | first version of the assertion read `leaflet-zoom-animated`, which Leaflet always sets; now `.leaflet-proxy` |
