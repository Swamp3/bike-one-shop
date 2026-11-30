import test from 'node:test';
import assert from 'node:assert/strict';
import { contactHrefProblem, notAborted, opensApp } from '../tools/lib/hit.mjs';

test('opensApp: mail, phone and other app schemes, not pages', () => {
  for (const h of ['mailto:a@b.de', 'tel:+4944198489483', 'TEL:+49', 'sms:+49', 'whatsapp://send']) assert.equal(opensApp(h), true, h);
  for (const h of ['/termin-buchen/', 'https://shop.bike-one.dev/', '#main', '', undefined]) assert.equal(opensApp(h), false, String(h));
});

test('opensApp: the maps hosts that can open a maps app are never clicked either', () => {
  for (const h of ['https://maps.apple.com/?daddr=x', 'https://www.google.com/maps/dir/?api=1&destination=x', 'https://google.com/maps', 'https://maps.google.de/?q=x', 'https://maps.app.goo.gl/abc', 'maps:?daddr=x', 'comgooglemaps://?daddr=x']) assert.equal(opensApp(h), true, h);
  for (const h of ['https://www.openstreetmap.org/?mlat=1&mlon=2', 'https://www.google.com/search?q=maps', 'https://tile.openstreetmap.org/1/0/0.png']) assert.equal(opensApp(h), false, h);
});

test('contactHrefProblem: route links of the agreed shape pass, others are named', () => {
  assert.equal(contactHrefProblem('https://www.google.com/maps/dir/?api=1&destination=Rheinstra%C3%9Fe%2016%2C%2026135%20Oldenburg'), null);
  assert.equal(contactHrefProblem('https://maps.apple.com/?daddr=Lengericher%20Landstra%C3%9Fe%2030%2C%2049078%20Osnabr%C3%BCck'), null);
  for (const h of [
    'https://www.google.com/maps/dir/?api=1&destination=Rheinstra%C3%9Fe%2016%2C%2026135%20Oldenburg&travelmode=driving', // an extra parameter
    'https://www.google.com/maps/dir/?api=1&destination=Rheinstra%C3%9Fe%2016',      // no postcode and town
    'https://maps.apple.com/?daddr=Rheinstraße 16, 26135 Oldenburg',                  // not encoded
    'https://maps.apple.com/?q=Oldenburg',                                             // a search, not a route
    'https://www.google.com/maps?q=Oldenburg&output=embed',                            // the old embed
  ]) assert.match(contactHrefProblem(h) ?? '', /malformed|not a route link/, h);
});

test('contactHrefProblem: valid mailto and tel pass, broken ones are named', () => {
  assert.equal(contactHrefProblem('mailto:OL@bike-one.de'), null);
  assert.equal(contactHrefProblem('tel:+4944198489483'), null);
  assert.equal(contactHrefProblem('/service/'), null);
  for (const h of ['mailto:', 'mailto:ol@bike-one', 'mailto:a b@c.de', 'mailto:a@c.de?subject=x', 'tel:0441 98489483', 'tel:0441984894', 'tel:+49 441', 'tel:']) assert.match(contactHrefProblem(h) ?? '', /malformed/, h);
});

test('notAborted: every foreign request needs its own abort', () => {
  const shop = 'https://shop.bike-one.dev/';
  assert.deepEqual(notAborted([], []), []);
  assert.deepEqual(notAborted([shop], [shop]), []);
  assert.deepEqual(notAborted([shop, shop], [shop]), [shop]);
  assert.deepEqual(notAborted([shop, 'https://x.example/'], [shop]), ['https://x.example/']);
});
