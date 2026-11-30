// The store map, imported only by the click on "Karte laden" (components/StoresMap.astro): Leaflet and its stylesheet are a
// separate chunk, the tiles come from tile.openstreetmap.org. Nothing of it is requested before the click (decision d102).
import { control, divIcon, DomEvent, latLng, latLngBounds, map as leafletMap, marker, popup, tileLayer } from 'leaflet';
// ?url, not a plain CSS import: Astro would put an imported stylesheet into the page's own CSS, loaded before the click
import leafletCss from 'leaflet/dist/leaflet.css?url';
import { ATTRIBUTION, TILE_URL } from './maps.mjs';

const STORE_ZOOM = 16;
const PADDING = [48, 48];

const stylesheet = () => new Promise((resolve, reject) => {
  const link = Object.assign(document.createElement('link'), { rel: 'stylesheet', href: leafletCss, onload: resolve, onerror: reject });
  document.head.append(link);
});

/** Builds the map in `box` (the [data-map] element), one marker per store template, both in view; returns { show(storeId) }. */
export async function mountStoresMap(box) {
  await stylesheet();
  const canvas = box.querySelector('[data-map-canvas]');
  const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const map = leafletMap(canvas, {
    scrollWheelZoom: false,
    zoomControl: false,
    zoomAnimation: !still,
    fadeAnimation: !still,
    markerZoomAnimation: !still,
    inertia: !still,
  });
  map.attributionControl.setPrefix(false);
  tileLayer(TILE_URL, { maxZoom: 19, attribution: ATTRIBUTION }).addTo(map);
  // Leaflet's own labels are English
  control.zoom({ zoomInTitle: 'Vergrößern', zoomOutTitle: 'Verkleinern' }).addTo(map);
  map.on('popupopen', (e) => e.popup.getElement()?.querySelector('.leaflet-popup-close-button')?.setAttribute('aria-label', 'Schließen'));

  // a 44 px target around the visible pin; the pin itself is drawn by StoresMap.astro's CSS with tokens (no marker image)
  const icon = divIcon({ className: 'store-pin', html: '', iconSize: [44, 44], iconAnchor: [22, 22] });
  const stores = new Map();
  for (const tpl of box.querySelectorAll('template[data-store]')) {
    const at = latLng(Number(tpl.dataset.lat), Number(tpl.dataset.lng));
    const pin = marker(at, { icon, title: tpl.dataset.title }).addTo(map);
    // no autoPan: the store stays in the centre; the map is tall enough for the popup above it (StoresMap.astro)
    const card = popup({ offset: [0, -6], autoPan: false }).setLatLng(at).setContent(tpl.content.firstElementChild.cloneNode(true));
    stores.set(tpl.dataset.store, { at, pin, card });
  }
  const bounds = latLngBounds([...stores.values()].map((s) => s.at));

  /** Zoom to one store, centred, and open its popup once the view has settled. */
  const show = (id) => {
    const s = stores.get(id);
    if (!s) return;
    map.closePopup();
    map.once('moveend', () => s.card.openOn(map));
    // animated only from a view that holds the store: an animated pan across both towns (store to store at zoom 16) ends off centre
    map.setView(s.at, STORE_ZOOM, { animate: !still && map.getBounds().contains(s.at) });
    s.pin.getElement()?.focus({ preventScroll: true });
  };

  // "Reset": back to the view with every store (the accessible name starts with the visible text)
  const all = control({ position: 'topright' });
  all.onAdd = () => {
    const button = Object.assign(document.createElement('button'), { type: 'button', className: 'btn btn--ghost map-all', textContent: 'Reset' });
    button.setAttribute('aria-label', 'Reset: beide Standorte zeigen');
    DomEvent.disableClickPropagation(button);
    button.addEventListener('click', () => { map.closePopup(); map.fitBounds(bounds, { padding: PADDING, animate: !still }); });
    return button;
  };
  all.addTo(map);
  // the settled view, readable from the page (the embeds check compares it with the store's coordinates)
  map.on('moveend', () => { const c = map.getCenter(); canvas.dataset.view = `${c.lat.toFixed(6)},${c.lng.toFixed(6)},${map.getZoom()}`; });
  map.fitBounds(bounds, { padding: PADDING, animate: false });
  // after the first view: Leaflet adds the markers to the page only then
  for (const [id, s] of stores) {
    s.pin.on('click', () => show(id));
    // the pin is a role=button element: Enter and Space work like on a button
    s.pin.getElement().addEventListener('keydown', (event) => { if (event.key === 'Enter' || event.key === ' ') { event.preventDefault(); show(id); } });
  }

  // the page scrolls past the map until the visitor works with it (focus by click, tap or Tab)
  canvas.addEventListener('focusin', () => map.scrollWheelZoom.enable());
  canvas.addEventListener('focusout', (event) => { if (!canvas.contains(event.relatedTarget)) map.scrollWheelZoom.disable(); });
  box.querySelector('.gate')?.remove();
  box.setAttribute('data-loaded', '');
  canvas.focus(); // the button that had the focus is gone
  return { show };
}
