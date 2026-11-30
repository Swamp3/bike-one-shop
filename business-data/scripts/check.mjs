// npm run check: the three data files are valid (every rule has a message the owner can act on), version and CHANGELOG agree,
// and dist/ is exactly what the data builds. No dependency.
import fs from 'node:fs';
import path from 'node:path';
import { render, source } from './build.mjs';
import { addDays, DAYS } from './hours.ts';
import { isMain, ROOT } from './lib.mjs';

const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i;
const COMPANY_KEYS = ['legalName', 'street', 'postalCode', 'city', 'email', 'registerCourt', 'registerNumber', 'vatId', 'managingDirector'];
const STORE_KEYS = ['id', 'order', 'name', 'street', 'postalCode', 'city', 'phone', 'phoneTel', 'email', 'lat', 'lng', 'bookingPath', 'bookingUrl', 'hours'];
const SPECIAL_KEYS = ['stores', 'date', 'from', 'to', 'closed', 'opens', 'closes', 'note'];
const MONTHS_AHEAD = 18;

const isString = (v) => typeof v === 'string' && v.trim() !== '';
const isDate = (v) => typeof v === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(v) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
const unknownKeys = (obj, allowed, where) => Object.keys(obj).filter((k) => !allowed.includes(k)).map((k) => `${where}: unknown field "${k}" (allowed: ${allowed.join(', ')})`);
const missing = (obj, keys, where) => keys.filter((k) => !isString(obj[k])).map((k) => `${where}: "${k}" is missing or empty`);

/** [] when the data is valid; otherwise one sentence per problem. `today` is an ISO date (an entry far ahead is a typo in the year). */
export function problemsOf({ company, sites, stores, special }, today) {
  const p = [];
  p.push(...unknownKeys(company, COMPANY_KEYS, 'company.json company'), ...missing(company, COMPANY_KEYS, 'company.json company'));
  if (!EMAIL.test(company.email ?? '')) p.push('company.json company: "email" is not an e-mail address');
  if (!/^\d{5}$/.test(company.postalCode ?? '')) p.push('company.json company: "postalCode" is not five digits');
  if (!/^DE\d{9}$/.test(company.vatId ?? '')) p.push('company.json company: "vatId" is not DE and nine digits');
  for (const site of ['website', 'shop']) for (const env of ['dev', 'prod']) {
    const v = sites?.[site]?.[env];
    if (typeof v !== 'string' || !/^https:\/\/[a-z0-9.-]+$/.test(v)) p.push(`company.json sites.${site}.${env}: "${v}" is not an https origin without a path or a trailing slash`);
  }

  if (!Array.isArray(stores) || stores.length === 0) return [...p, 'stores.json: "stores" is empty'];
  // The legal texts and the order e-mail take the phone of the store at the company's seat; the apps throw at start without one.
  if (!stores.some((s) => s.street === company.street && s.postalCode === company.postalCode)) {
    p.push(`company.json company: no store in stores.json has the company's street and postal code ("${company.street}", ${company.postalCode}); write both exactly as the store at the company's seat`);
  }
  const seen = { id: new Set(), order: new Set(), bookingPath: new Set() };
  for (const s of stores) {
    const where = `stores.json ${s.id ?? '(no id)'}`;
    p.push(...unknownKeys(s, STORE_KEYS, where), ...missing(s, ['id', 'name', 'street', 'postalCode', 'city', 'phone', 'phoneTel', 'email', 'bookingPath', 'bookingUrl'], where));
    for (const k of ['id', 'order', 'bookingPath']) { if (seen[k].has(s[k])) p.push(`${where}: "${k}" ${s[k]} is used twice`); seen[k].add(s[k]); }
    if (!/^[a-z]+$/.test(s.id ?? '')) p.push(`${where}: "id" must be lower-case letters only (ue for ü)`);
    if (!Number.isInteger(s.order)) p.push(`${where}: "order" must be a whole number`);
    if (!/^\d{5}$/.test(s.postalCode ?? '')) p.push(`${where}: "postalCode" is not five digits`);
    if (!EMAIL.test(s.email ?? '')) p.push(`${where}: "email" is not an e-mail address`);
    const digits = (s.phone ?? '').replace(/\s/g, '');
    if (!/^0[1-9]\d{6,}$/.test(digits)) p.push(`${where}: "phone" must be a German number with the area code, such as 0441 984 894 83`);
    else if (s.phoneTel !== `+49${digits.slice(1)}`) p.push(`${where}: "phoneTel" must be +49${digits.slice(1)} (the phone without the 0 and the spaces, behind +49)`);
    if (typeof s.lat !== 'number' || typeof s.lng !== 'number' || !(s.lat > 47.2 && s.lat < 55.1 && s.lng > 5.8 && s.lng < 15.1)) p.push(`${where}: "lat" and "lng" must be numbers inside Germany (lat 47 to 55, lng 6 to 15)`);
    if (!/^\/termin-buchen-[a-z]+\/$/.test(s.bookingPath ?? '')) p.push(`${where}: "bookingPath" must look like /termin-buchen-oldenburg/`);
    if (!/^https:\/\/www\.etermin\.net\//.test(s.bookingUrl ?? '')) p.push(`${where}: "bookingUrl" must start with https://www.etermin.net/`);
    if (!Array.isArray(s.hours) || s.hours.length === 0) { p.push(`${where}: "hours" is empty: a store needs at least one group of days`); continue; }
    const used = new Set();
    s.hours.forEach((g, i) => {
      const at = `${where} hours[${i + 1}]`;
      p.push(...unknownKeys(g, ['days', 'opens', 'closes'], at));
      if (!Array.isArray(g.days) || g.days.length === 0) p.push(`${at}: "days" is empty`);
      for (const d of g.days ?? []) {
        if (!DAYS.includes(d)) p.push(`${at}: "${d}" is not a day (use ${DAYS.join(', ')})`);
        else if (used.has(d)) p.push(`${at}: ${d} is listed twice`);
        used.add(d);
      }
      if (!TIME.test(g.opens ?? '') || !TIME.test(g.closes ?? '')) p.push(`${at}: "opens" and "closes" must be times such as 10:00`);
      else if (g.opens >= g.closes) p.push(`${at}: "opens" ${g.opens} is not before "closes" ${g.closes}`);
    });
  }

  const ids = new Set(stores.map((s) => s.id)), ranges = new Map([...ids].map((id) => [id, []]));
  const last = addDays(today, Math.round(MONTHS_AHEAD * 30.5));
  (Array.isArray(special) ? special : []).forEach((e, i) => {
    const at = `special-hours.json entry ${i + 1}${e.note ? ` (${e.note})` : ''}`;
    p.push(...unknownKeys(e, SPECIAL_KEYS, at));
    if (!Array.isArray(e.stores) || e.stores.length === 0) p.push(`${at}: "stores" must list at least one store, such as ["oldenburg"]`);
    for (const id of e.stores ?? []) if (!ids.has(id)) p.push(`${at}: unknown store "${id}" (known: ${[...ids].join(', ')})`);
    const single = e.date !== undefined, range = e.from !== undefined || e.to !== undefined;
    if (single ? range : e.from === undefined || e.to === undefined) { p.push(`${at}: give either "date" or both "from" and "to"`); return; }
    const from = e.date ?? e.from, to = e.date ?? e.to;
    if (!isDate(from) || !isDate(to)) { p.push(`${at}: dates must be real days written like 2026-12-24`); return; }
    if (to < from) p.push(`${at}: "to" ${to} is before "from" ${from}`);
    if (from > last) p.push(`${at}: ${from} is more than ${MONTHS_AHEAD} months ahead (a typo in the year?)`);
    if (e.closed === true) { if (e.opens !== undefined || e.closes !== undefined) p.push(`${at}: a closed day has no "opens" and "closes"`); }
    else if (e.closed !== undefined) p.push(`${at}: "closed" is either true or left out`);
    else if (!TIME.test(e.opens ?? '') || !TIME.test(e.closes ?? '')) p.push(`${at}: give "closed": true, or "opens" and "closes" such as 10:00`);
    else if (e.opens >= e.closes) p.push(`${at}: "opens" ${e.opens} is not before "closes" ${e.closes}`);
    if (e.note !== undefined && (!isString(e.note) || e.note.length > 60)) p.push(`${at}: "note" must be a short text (at most 60 characters)`);
    for (const id of e.stores ?? []) {
      const taken = ranges.get(id)?.find((r) => from <= r.to && to >= r.from);
      if (taken) p.push(`${at}: overlaps entry ${taken.i} for ${id}`);
      ranges.get(id)?.push({ from, to, i: i + 1 });
    }
  });
  return p;
}

/** Problems of dist/ against what the data builds: a file that is missing, out of date or no longer generated. */
export function distProblems(data, version, dist = path.join(ROOT, 'dist')) {
  const want = render(data, version), p = [];
  for (const [name, text] of Object.entries(want)) {
    const file = path.join(dist, name);
    if (!fs.existsSync(file)) p.push(`dist/${name} is missing: run npm run build`);
    else if (fs.readFileSync(file, 'utf8') !== text) p.push(`dist/${name} is out of date: run npm run build`);
  }
  const have = (dir, rel = '') => (fs.existsSync(dir) ? fs.readdirSync(dir, { withFileTypes: true }).flatMap((f) => (f.isDirectory() ? have(path.join(dir, f.name), `${rel}${f.name}/`) : [`${rel}${f.name}`])) : []);
  for (const f of have(dist)) if (!(f in want)) p.push(`dist/${f} is no generated file: run npm run build`);
  return p;
}

if (isMain(import.meta.url)) {
  const { data, version } = source();
  const problems = [...problemsOf(data, new Date().toISOString().slice(0, 10)), ...distProblems(data, version)];
  if (!fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8').includes(`## ${version} `)) problems.push(`CHANGELOG.md has no entry for ${version}`);
  for (const m of problems) console.error(`  ${m}`);
  console.log(problems.length ? `business-data check: FAILED (${problems.length})` : `business-data check: ok (v${version}, ${data.stores.length} stores, ${data.special.length} special entries)`);
  process.exit(problems.length ? 1 : 0);
}
