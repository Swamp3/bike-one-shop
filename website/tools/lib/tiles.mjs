// The slippy-map tile (z/x/y, Web Mercator, as tile.openstreetmap.org and Leaflet number them) that holds a point: the `embeds` check
// proves "the map zoomed to this store" by the tile it asked for (decision d102). Pure, tested in test/maps.test.mjs.
export function tileOf(lat, lng, z) {
  const n = 2 ** z;
  const rad = (lat * Math.PI) / 180;
  return { z, x: Math.floor(((lng + 180) / 360) * n), y: Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n) };
}
