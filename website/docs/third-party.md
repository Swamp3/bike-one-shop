# Third-party services: BikeOne

The site calls nothing from a third party for its own rendering: fonts, images, styles and scripts are served from the site itself
(`default-src 'self'` in `public/_headers`, enforced by the `net` and `embeds` checks). Exactly three services can be reached, and only after
the visitor clicks "laden" on a placeholder (`src/components/Embed.astro`, the store map `src/components/StoresMap.astro`); before the click the page makes no request to them.

| Service | Provider | Where | URL | What happens on the click | Status |
| --- | --- | --- | --- | --- | --- |
| Appointment booking | eTermin (etermin.net) | `/termin-buchen-oldenburg/`, `/termin-buchen-osnabrueck/` | `https://www.etermin.net/bike-one`, `https://www.etermin.net/os1` | an iframe loads the booking page; the browser connects to eTermin and sends the visitor's IP address and browser data | click-to-load, CSP `frame-src` |
| Map tiles | OpenStreetMap Foundation (tile.openstreetmap.org, UK) | `/ueber-uns/` (one map with both stores, d102) | `https://tile.openstreetmap.org/{z}/{x}/{y}.png` | the map library (Leaflet, served by this site) loads and asks the tile server for the map images of the visible area; the browser sends the IP address, browser data (User-Agent) and the site's origin as Referer (the OSM tile policy requires it), no cookie | click-to-load, CSP `img-src` |
| Leasing example calculator | JobRad (www.jobrad.org; the old host bike-leasing-calculator.jobrad.org redirects there, found 2026-12-01) | `/service/` | `https://www.jobrad.org/fachhandel/jobrad-bewerben/werkzeugkasten/iframe1` | an iframe loads JobRad's calculator page; the browser connects to JobRad and the services that page loads (it includes JobRad's own consent manager, Usercentrics) and sends the IP address and browser data | click-to-load, CSP `frame-src` |

Plain links, nothing requested until the visitor follows one: in each store card and map popup "Route mit Google Maps" (`https://www.google.com/maps/dir/?api=1&destination=<address>`), "Route mit Apple Maps" (`https://maps.apple.com/?daddr=<address>`, opens the Maps app on Apple devices), in each store card "In OpenStreetMap öffnen" (`https://www.openstreetmap.org/?mlat=...`); followed, the address goes to that provider. The checks never follow the Google and Apple links (they can open an app).

Nothing else: no analytics, tag manager, chat, pixel, form service or font CDN. The home hero film (decision d83) is a file of this site (`/hero.webm`, `/hero.mp4`),
not a third-party video: nothing is embedded and no host is contacted. Each placeholder names its provider and says that the IP address is transferred; the Datenschutz does not name these three
services yet (`docs/TODO.md`, Legal), the lawyer's text has to.
