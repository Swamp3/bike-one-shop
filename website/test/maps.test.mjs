// The map links of the store cards and popups, the store coordinates, and the tile helper of the embeds check (decision d102).
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { appleRouteUrl, googleRouteUrl, osmMapUrl, storeAddress, TILE_URL } from '../src/lib/maps.mjs';
import { tileOf } from '../tools/lib/tiles.mjs';
import { ROOT } from '../tools/lib/dist.mjs';

const dir = path.join(ROOT, 'src/content/stores');
const stores = fs.readdirSync(dir).filter((f) => f.endsWith('.json')).map((f) => JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')));

test('route links: the exact Google Maps and Apple Maps URL shapes with the encoded address', () => {
  const address = storeAddress({ street: 'Rheinstraße 16', postalCode: '26135', city: 'Oldenburg' });
  assert.equal(address, 'Rheinstraße 16, 26135 Oldenburg');
  assert.equal(googleRouteUrl(address), 'https://www.google.com/maps/dir/?api=1&destination=Rheinstra%C3%9Fe%2016%2C%2026135%20Oldenburg');
  assert.equal(appleRouteUrl(address), 'https://maps.apple.com/?daddr=Rheinstra%C3%9Fe%2016%2C%2026135%20Oldenburg');
  // nothing in an address can add a parameter
  assert.equal(appleRouteUrl('A & B 1, 12345 C?x=1#y'), 'https://maps.apple.com/?daddr=A%20%26%20B%201%2C%2012345%20C%3Fx%3D1%23y');
});

test('OpenStreetMap: the store link with a marker, the tile server', () => {
  assert.equal(osmMapUrl(53.13903, 8.22985), 'https://www.openstreetmap.org/?mlat=53.13903&mlon=8.22985#map=17/53.13903/8.22985');
  assert.equal(TILE_URL, 'https://tile.openstreetmap.org/{z}/{x}/{y}.png');
});

test('store coordinates: 5 decimals, in Lower Saxony, latitude and longitude not swapped', () => {
  assert.equal(stores.length, 2);
  for (const s of stores) {
    for (const v of [s.lat, s.lng]) assert.match(String(v), /^\d+\.\d{1,5}$/, `${s.name}: ${v}`);
    assert.ok(s.lat > 51.2 && s.lat < 54.0 && s.lng > 6.6 && s.lng < 11.7, `${s.name}: ${s.lat}, ${s.lng} is not in Lower Saxony`);
  }
});

test('tileOf: slippy-map tile numbers as Leaflet and tile.openstreetmap.org use them', () => {
  assert.deepEqual(tileOf(0, 0, 0), { z: 0, x: 0, y: 0 });
  assert.deepEqual(tileOf(0.1, 0.1, 1), { z: 1, x: 1, y: 0 });
  assert.deepEqual(tileOf(-0.1, -0.1, 1), { z: 1, x: 0, y: 1 });
  // the Oldenburg store at zoom 16: the tile Leaflet asked for in the embeds check
  assert.deepEqual(tileOf(53.13903, 8.22985, 16), { z: 16, x: 34266, y: 21306 });
});
