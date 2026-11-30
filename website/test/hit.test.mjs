import test from 'node:test';
import assert from 'node:assert/strict';
import { contactHrefProblem, notAborted, opensApp } from '../tools/lib/hit.mjs';

test('opensApp: mail, phone and other app schemes, not pages', () => {
  for (const h of ['mailto:a@b.de', 'tel:+4944198489483', 'TEL:+49', 'sms:+49', 'whatsapp://send']) assert.equal(opensApp(h), true, h);
  for (const h of ['/termin-buchen/', 'https://shop.bike-one.dev/', '#main', '', undefined]) assert.equal(opensApp(h), false, String(h));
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
