// Maps: the OpenStreetMap tile server of the store map (src/lib/stores-map.mjs, loaded on a click) and the plain links of the
// store cards and popups. A link requests nothing until it is followed (decision d102).
// OSM tile usage policy: visible attribution, a Referer on every tile request.
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const ATTRIBUTION = '<a href="https://www.openstreetmap.org/copyright">© OpenStreetMap-Mitwirkende</a>';

/** "Straße Nr, PLZ Ort": the destination the route links hand over. */
export const storeAddress = (d) => `${d.street}, ${d.postalCode} ${d.city}`;

/** The store on openstreetmap.org, with a marker. */
export const osmMapUrl = (lat, lng) => `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lng}#map=17/${lat}/${lng}`;

/** Route to the address in Google Maps (Maps URLs, no key); on a phone it may open the Google Maps app. */
export const googleRouteUrl = (address) => `https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(address)}`;

/** Route to the address in Apple Maps; on Apple devices it opens the Maps app. */
export const appleRouteUrl = (address) => `https://maps.apple.com/?daddr=${encodeURIComponent(address)}`;
