// The checks, the build and the sync: each rule fails with a message the owner can act on; the committed data and dist/ are valid.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { render, source } from '../scripts/build.mjs';
import { distProblems, problemsOf } from '../scripts/check.mjs';
import { sync } from '../scripts/sync.mjs';

const { data, version } = source();
const TODAY = '2026-12-01';
const withSpecial = (...special) => ({ ...data, special });
const only = (d) => problemsOf(d, TODAY);
const clone = () => structuredClone(data);

test('the committed data is valid and dist/ is what it builds', () => {
  assert.deepEqual(problemsOf(data, TODAY), []);
  assert.deepEqual(distProblems(data, version), []);
  assert.equal(data.stores.length, 2);
});

test('the two stores keep their streets and the Oldenburg street its spelling (owner, 2026-11-30)', () => {
  assert.deepEqual(data.stores.map((s) => s.street), ['Rheinstraße 16', 'Lengericher Landstraße 30']);
  assert.equal(data.company.street, 'Rheinstraße 16');
});

test('a store sits at the company address (its phone goes into the legal texts)', () => {
  const d = clone();
  d.company.street = 'Rheinstrasse 16';
  assert.match(only(d).join('\n'), /no store in stores.json has the company's street and postal code/);
});

test('special hours: the owner examples are valid', () => {
  const ok = [
    { stores: ['oldenburg', 'osnabrueck'], from: '2026-12-24', to: '2026-12-26', closed: true, note: 'Weihnachten' },
    { stores: ['osnabrueck'], date: '2026-12-31', opens: '10:00', closes: '13:00', note: 'Silvester' },
  ];
  assert.deepEqual(only(withSpecial(...ok)), []);
});

test('special hours: every mistake is named', () => {
  const bad = (entry, re) => assert.match(only(withSpecial(entry)).join('\n'), re);
  bad({ stores: ['bremen'], date: '2026-12-24', closed: true }, /unknown store "bremen"/);
  bad({ stores: [], date: '2026-12-24', closed: true }, /at least one store/);
  bad({ stores: ['oldenburg'], from: '2026-12-26', to: '2026-12-24', closed: true }, /"to" 2026-12-24 is before "from"/);
  bad({ stores: ['oldenburg'], date: '2026-12-24', from: '2026-12-24', to: '2026-12-25', closed: true }, /either "date" or both/);
  bad({ stores: ['oldenburg'], from: '2026-12-24', closed: true }, /either "date" or both/);
  bad({ stores: ['oldenburg'], date: '2026-02-30', closed: true }, /real days/);
  bad({ stores: ['oldenburg'], date: '28.12.2026', closed: true }, /real days/);
  bad({ stores: ['oldenburg'], date: '2028-12-24', closed: true }, /more than 18 months ahead/);
  bad({ stores: ['oldenburg'], date: '2026-12-24' }, /"closed": true, or "opens" and "closes"/);
  bad({ stores: ['oldenburg'], date: '2026-12-24', closed: true, opens: '10:00', closes: '12:00' }, /closed day has no/);
  bad({ stores: ['oldenburg'], date: '2026-12-24', opens: '13:00', closes: '10:00' }, /not before "closes"/);
  bad({ stores: ['oldenburg'], date: '2026-12-24', closed: false, opens: '10:00', closes: '12:00' }, /either true or left out/);
  bad({ stores: ['oldenburg'], date: '2026-12-24', closed: true, nots: 'x' }, /unknown field "nots"/);
  bad({ stores: ['oldenburg'], date: '2026-12-24', closed: true, note: 'x'.repeat(61) }, /short text/);
});

test('special hours: entries of one store may not overlap, entries of two stores may', () => {
  const a = { stores: ['oldenburg'], from: '2026-12-24', to: '2026-12-26', closed: true };
  assert.match(only(withSpecial(a, { stores: ['oldenburg', 'osnabrueck'], date: '2026-12-26', closed: true })).join('\n'), /overlaps entry 1 for oldenburg/);
  assert.deepEqual(only(withSpecial(a, { stores: ['osnabrueck'], date: '2026-12-26', closed: true })), []);
});

test('store and company mistakes are named', () => {
  const change = (fn, re) => { const d = clone(); fn(d); assert.match(only(d).join('\n'), re); };
  change((d) => { d.stores[0].hours = []; }, /"hours" is empty/);
  change((d) => { d.stores[0].hours[0].days = ['Mo', 'Tu']; }, /"Tu" is not a day/);
  change((d) => { d.stores[0].hours[1].days = ['Mo']; }, /Mo is listed twice/);
  change((d) => { d.stores[0].hours[0].closes = '9:00'; }, /times such as 10:00/);
  change((d) => { d.stores[0].hours[0].closes = '09:00'; }, /not before "closes"/);
  change((d) => { d.stores[0].phoneTel = '+4944198489484'; }, /"phoneTel" must be \+4944198489483/);
  change((d) => { d.stores[0].lat = 0; }, /inside Germany/);
  change((d) => { d.stores[1].id = 'oldenburg'; }, /"id" oldenburg is used twice/);
  change((d) => { d.stores[1].bookingPath = d.stores[0].bookingPath; }, /bookingPath.*used twice/);
  change((d) => { d.company.vatId = 'DE123'; }, /"vatId"/);
  change((d) => { d.sites.shop.prod = 'https://shop.bike-one.org/'; }, /trailing slash/);
});

test('render is deterministic and the website store files carry labels, derived closed days and special entries', () => {
  const special = [{ stores: ['osnabrueck'], date: '2026-12-31', opens: '10:00', closes: '13:00', note: 'Silvester' }];
  const files = render({ ...data, special }, version);
  assert.deepEqual(render({ ...data, special }, version), files);
  assert.deepEqual(Object.keys(files).sort(), ['backend/business.generated.ts', 'storefront/business.generated.ts', 'website/business.mjs', 'website/stores/oldenburg.json', 'website/stores/osnabrueck.json']);
  const os = JSON.parse(files['website/stores/osnabrueck.json']);
  assert.equal(os.closed, 'Montag und Sonntag');
  assert.deepEqual(os.special, [{ from: '2026-12-31', to: '2026-12-31', closed: false, opens: '10:00', closes: '13:00', note: 'Silvester' }]);
  assert.deepEqual(JSON.parse(files['website/stores/oldenburg.json']).special, []);
  assert.match(files['website/business.mjs'], /export const COMPANY = /);
  assert.doesNotMatch(files['website/business.mjs'], /: string|interface /, 'the types are stripped');
  assert.equal(files['storefront/business.generated.ts'], files['backend/business.generated.ts']);
});

test('sync writes the website, shop and backend files, --check only reports', () => {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'business-data-'));
  const out = sync('website', { check: true, root });
  assert.deepEqual(out, ['website/src/lib/business.mjs', 'website/src/content/stores/oldenburg.json', 'website/src/content/stores/osnabrueck.json']);
  assert.ok(!fs.existsSync(path.join(root, 'website')));
  assert.deepEqual(sync('website', { root }), out);
  assert.deepEqual(sync('website', { root, check: true }), []);
  assert.deepEqual(sync('storefront', { root }), ['backend/apps/storefront/src/lib/data/business.generated.ts']);
  assert.deepEqual(sync('backend', { root }), ['backend/apps/backend/src/lib/business.generated.ts']);
  assert.throws(() => sync('nowhere', { root }), /unknown app/);
  fs.rmSync(root, { recursive: true });
});
